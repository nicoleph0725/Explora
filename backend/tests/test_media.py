"""
Media upload API tests.

Supabase Storage is replaced with an in-memory fake, so these tests check the
upload flow (signed URL -> register -> thumbnail -> delete) without network access.
"""
import pytest

import storage


class FakeStorage:
    def __init__(self):
        self.objects = {}  # path -> ObjectInfo
        self.deleted = []

    def put(self, path, size=1000, content_type="image/jpeg"):
        self.objects[path] = storage.ObjectInfo(size=size, content_type=content_type)

    def create_signed_upload_url(self, path):
        return f"https://storage.test/upload/{path}?token=t"

    def get_object_info(self, path):
        return self.objects.get(path)

    def delete_objects(self, paths):
        self.deleted.extend(p for p in paths if p)


@pytest.fixture
def fake_storage(monkeypatch):
    fake = FakeStorage()
    monkeypatch.setattr(storage, "is_configured", lambda: True)
    monkeypatch.setattr(storage, "create_signed_upload_url", fake.create_signed_upload_url)
    monkeypatch.setattr(storage, "get_object_info", fake.get_object_info)
    monkeypatch.setattr(storage, "delete_objects", fake.delete_objects)
    return fake


def request_upload(client, kind="image", mime_type="image/jpeg", file_size=1000):
    return client.post("/media/upload-url", json={"kind": kind, "mime_type": mime_type, "file_size": file_size})


def test_upload_url_paths_are_scoped_by_kind_and_user(auth_client, fake_storage, test_user):
    image = request_upload(auth_client).json()
    video = request_upload(auth_client, kind="video", mime_type="video/mp4").json()
    thumb = request_upload(auth_client, kind="thumbnail", mime_type="image/png").json()

    assert image["storage_path"].startswith(f"pictures/{test_user.id}/")
    assert image["storage_path"].endswith(".jpg")
    assert video["storage_path"].startswith(f"videos/{test_user.id}/")
    assert thumb["storage_path"].startswith(f"pictures/{test_user.id}/thumbnails/")
    assert image["upload_url"].startswith("https://storage.test/upload/")


def test_upload_url_rejects_bad_type_and_size(auth_client, fake_storage):
    assert request_upload(auth_client, mime_type="application/pdf").status_code == 400
    assert request_upload(auth_client, kind="video", mime_type="image/jpeg").status_code == 400
    assert request_upload(auth_client, file_size=500 * 1024 * 1024).status_code == 400


def test_register_image(auth_client, fake_storage):
    path = request_upload(auth_client).json()["storage_path"]
    fake_storage.put(path, size=2048)

    res = auth_client.post("/media", json={"kind": "image", "storage_path": path, "width": 800, "height": 600})

    assert res.status_code == 201
    data = res.json()
    assert data["file_type"] == "image"
    assert data["file_size"] == 2048  # taken from storage, not trusted from the client
    assert data["file_url"].endswith(path)


def test_register_requires_uploaded_file(auth_client, fake_storage):
    path = request_upload(auth_client).json()["storage_path"]
    res = auth_client.post("/media", json={"kind": "image", "storage_path": path})
    assert res.status_code == 400


def test_register_rejects_other_users_path(auth_client, fake_storage):
    path = "pictures/00000000-0000-0000-0000-000000000000/stolen.jpg"
    fake_storage.put(path)
    res = auth_client.post("/media", json={"kind": "image", "storage_path": path})
    assert res.status_code == 400


def test_register_deletes_oversized_upload(auth_client, fake_storage):
    path = request_upload(auth_client).json()["storage_path"]
    fake_storage.put(path, size=100 * 1024 * 1024)

    res = auth_client.post("/media", json={"kind": "image", "storage_path": path})

    assert res.status_code == 400
    assert path in fake_storage.deleted


def test_video_thumbnail_can_be_replaced(auth_client, fake_storage):
    video_path = request_upload(auth_client, kind="video", mime_type="video/mp4").json()["storage_path"]
    fake_storage.put(video_path, content_type="video/mp4")
    first_thumb = request_upload(auth_client, kind="thumbnail").json()["storage_path"]
    fake_storage.put(first_thumb)

    video = auth_client.post(
        "/media", json={"kind": "video", "storage_path": video_path, "thumbnail_path": first_thumb}
    ).json()
    assert video["thumbnail_url"].endswith(first_thumb)

    second_thumb = request_upload(auth_client, kind="thumbnail").json()["storage_path"]
    fake_storage.put(second_thumb)
    res = auth_client.put(f"/media/{video['id']}/thumbnail", json={"thumbnail_path": second_thumb})

    assert res.status_code == 200
    assert res.json()["thumbnail_url"].endswith(second_thumb)
    assert first_thumb in fake_storage.deleted


def test_delete_journal_removes_its_media(auth_client, fake_storage):
    journal_id = auth_client.post("/journals/", json={"title": "Lisbon"}).json()["id"]
    path = request_upload(auth_client).json()["storage_path"]
    fake_storage.put(path)
    auth_client.post("/media", json={"kind": "image", "storage_path": path, "journal_id": journal_id})

    assert auth_client.delete(f"/journals/{journal_id}").status_code == 204
    assert auth_client.get("/media").json() == []
    assert path in fake_storage.deleted


def test_media_endpoints_require_storage_config(auth_client, monkeypatch):
    monkeypatch.setattr(storage, "is_configured", lambda: False)
    assert request_upload(auth_client).status_code == 503


def test_delete_account_removes_everything(auth_client, fake_storage, test_user):
    journal_id = auth_client.post("/journals/", json={"title": "Lisbon"}).json()["id"]
    assert auth_client.put(f"/journals/{journal_id}/pages", json={"pages": [{"page_number": 1, "elements": []}]}).status_code == 200
    journal_path = request_upload(auth_client).json()["storage_path"]
    loose_path = request_upload(auth_client).json()["storage_path"]
    fake_storage.put(journal_path)
    fake_storage.put(loose_path)
    auth_client.post("/media", json={"kind": "image", "storage_path": journal_path, "journal_id": journal_id})
    auth_client.post("/media", json={"kind": "image", "storage_path": loose_path})

    assert auth_client.delete("/auth/users/me").status_code == 204
    assert {journal_path, loose_path} <= set(fake_storage.deleted)
    # The token no longer maps to a user
    assert auth_client.get("/auth/users/me/").status_code == 401
    login = auth_client.post("/auth/token", data={"username": test_user.email, "password": "testpassword123"})
    assert login.status_code == 401
