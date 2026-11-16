"""
Input validation & payload shape tests (signup rules, journal list summaries,
page sync rules).
"""


def signup(client, **overrides):
    payload = {"email": "new@example.com", "full_name": "New User", "password": "longenough1"}
    return client.post("/auth/signup", json={**payload, **overrides})


def test_signup_rejects_invalid_email(client):
    assert signup(client, email="not-an-email").status_code == 422


def test_signup_rejects_short_password(client):
    assert signup(client, password="short").status_code == 422


def test_login_is_case_insensitive_for_email(client):
    signup(client, email="Mixed.Case@Example.com")
    res = client.post("/auth/token", data={"username": "mixed.case@example.com", "password": "longenough1"})
    assert res.status_code == 200


def test_journal_list_is_a_summary(auth_client):
    auth_client.post("/journals/", json={"title": "Kyoto"})
    journals = auth_client.get("/journals/").json()

    assert len(journals) == 1
    assert journals[0]["page_count"] == 1
    assert "pages" not in journals[0]


def test_sync_pages_rejects_inline_base64_media(auth_client):
    journal_id = auth_client.post("/journals/", json={"title": "Kyoto"}).json()["id"]
    page = {"pageNumber": 1, "elements": [{"id": "e1", "type": "polaroid", "imageUrl": "data:image/png;base64,AAAA"}]}

    res = auth_client.put(f"/journals/{journal_id}/pages", json={"pages": [page]})

    assert res.status_code == 422


def test_sync_pages_ignores_client_page_ids(auth_client):
    journal_id = auth_client.post("/journals/", json={"title": "Kyoto"}).json()["id"]
    pages = [{"id": "11111111-1111-1111-1111-111111111111", "pageNumber": 1, "elements": []}]

    # Saving the same client id twice must not collide on the primary key
    assert auth_client.put(f"/journals/{journal_id}/pages", json={"pages": pages}).status_code == 200
    assert auth_client.put(f"/journals/{journal_id}/pages", json={"pages": pages}).status_code == 200


def test_invalid_journal_id_is_rejected(auth_client):
    assert auth_client.get("/journals/not-a-uuid").status_code == 422
