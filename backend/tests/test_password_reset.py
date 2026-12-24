"""Password reset: forgot-password emails a single-use link, reset-password uses it."""
import re
from datetime import timedelta

import pytest

import emails
from auth.accounts import RESET_PURPOSE, create_access_token, create_reset_token


@pytest.fixture
def outbox(monkeypatch):
    """Captures emails instead of sending them."""
    sent = []
    monkeypatch.setattr(emails, "send_email", lambda to, subject, body: sent.append({"to": to, "body": body}))
    return sent


def token_from(email_body):
    return re.search(r"#reset-password\?token=(\S+)", email_body).group(1)


def test_forgot_password_emails_a_link(client, test_user, outbox):
    r = client.post("/auth/forgot-password", json={"email": "TestUser@Example.com"})
    assert r.status_code == 200
    assert len(outbox) == 1
    assert outbox[0]["to"] == test_user.email
    assert "http://localhost:5173/#reset-password?token=" in outbox[0]["body"]


def test_forgot_password_unknown_email(client, test_user, outbox):
    r = client.post("/auth/forgot-password", json={"email": "nobody@example.com"})
    assert r.status_code == 404
    assert r.json()["detail"] == "There's no account with this email."
    assert outbox == []


def test_reset_password_sets_new_password_and_logs_in(client, test_user, outbox):
    client.post("/auth/forgot-password", json={"email": test_user.email})
    token = token_from(outbox[0]["body"])

    r = client.post("/auth/reset-password", json={"token": token, "password": "brand-new-pass"})
    assert r.status_code == 200
    assert "access_token" in r.json()

    old = client.post("/auth/token", data={"username": test_user.email, "password": "testpassword123"})
    new = client.post("/auth/token", data={"username": test_user.email, "password": "brand-new-pass"})
    assert old.status_code == 401
    assert new.status_code == 200


def test_reset_link_works_only_once(client, test_user):
    token = create_reset_token(test_user)
    assert client.post("/auth/reset-password", json={"token": token, "password": "first-new-pass"}).status_code == 200
    again = client.post("/auth/reset-password", json={"token": token, "password": "second-new-pass"})
    assert again.status_code == 400


def test_expired_or_bad_reset_token_rejected(client, test_user):
    expired = create_access_token(
        data={"sub": test_user.email, "purpose": RESET_PURPOSE, "pwd": "x"},
        expires_delta=timedelta(minutes=-1),
    )
    for token in (expired, "not-a-token"):
        r = client.post("/auth/reset-password", json={"token": token, "password": "brand-new-pass"})
        assert r.status_code == 400


def test_login_token_cannot_reset_password(client, test_user):
    login_token = create_access_token(data={"sub": test_user.email})
    r = client.post("/auth/reset-password", json={"token": login_token, "password": "brand-new-pass"})
    assert r.status_code == 400


def test_reset_token_cannot_be_used_to_log_in(client, test_user):
    token = create_reset_token(test_user)
    r = client.get("/auth/users/me/", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 401


def test_reset_password_enforces_min_length(client, test_user):
    token = create_reset_token(test_user)
    assert client.post("/auth/reset-password", json={"token": token, "password": "short"}).status_code == 422


def test_forgot_password_is_rate_limited(client, test_user, outbox):
    for _ in range(3):
        assert client.post("/auth/forgot-password", json={"email": test_user.email}).status_code == 200
    assert client.post("/auth/forgot-password", json={"email": test_user.email}).status_code == 429


def test_check_reset_token(client, test_user):
    token = create_reset_token(test_user)
    assert client.post("/auth/reset-password/check", json={"token": token}).status_code == 200
    client.post("/auth/reset-password", json={"token": token, "password": "brand-new-pass"})
    # Used links are reported as invalid as soon as the page opens
    assert client.post("/auth/reset-password/check", json={"token": token}).status_code == 400
    assert client.post("/auth/reset-password/check", json={"token": "junk"}).status_code == 400
