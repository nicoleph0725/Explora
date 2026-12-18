"""
Journal & Page API Tests

"""

import pytest

# Test creating a new journal
def test_create_journal(auth_client):
    payload = {                                                                                                                                   
            "title": "Trip to Kyoto",                                                                                                                 
            "destination": "Kyoto, Japan",                                                                                                            
            "description": "Memories from Japan",                                                                                                     
        }                                                                                                                                             
                                                                                                                                                      
    response = auth_client.post("/journals/", json=payload)  

    assert response.status_code == 201                                                                                                                                                                                                                                                          
    data = response.json()                                                                                                                        
    assert data["title"] == "Trip to Kyoto"     

    # The backend automatically created 1 default page:                                                                                           
    assert data["page_count"] == 1                                                                                                                
    assert len(data["pages"]) == 1


def test_get_user_journals(auth_client):
    """
    Test retrieving all journals for the logged-in user.
    GET /journals/
    """
    pass


def test_get_journal_by_id(auth_client):
    """
    Test fetching a specific journal by UUID.
    GET /journals/{journal_id}
    """
    pass


def test_update_journal(auth_client):
    """
    Test updating journal metadata (e.g., title, destination).
    PUT /journals/{journal_id}
    """
    pass


def test_delete_journal(auth_client):
    """
    Test deleting a journal.
    DELETE /journals/{journal_id}
    """
    pass


def test_sync_pages(auth_client):
    """
    Test saving/syncing scrapbook pages.
    POST /journals/{journal_id}/pages/sync
    """
    pass


def test_access_journal_unauthorized(client):
    """
    Test that an unauthenticated client cannot access journals (returns 401).
    """
    pass


def test_create_journal_with_no_details_is_untitled_and_blank(auth_client):
    """'Skip' on the new-journal dialog: no name means "Untitled", other fields stay empty."""
    res = auth_client.post("/journals/", json={})
    assert res.status_code == 201
    data = res.json()
    assert data["title"] == "Untitled"
    assert data["destination"] is None
    assert data["description"] is None
    assert data["cover_image_url"] is None


def test_update_journal_details(auth_client):
    journal_id = auth_client.post("/journals/", json={"title": "Trip"}).json()["id"]

    res = auth_client.put(
        f"/journals/{journal_id}",
        json={"title": "  Kyoto  ", "destination": "Japan", "description": "Temples and tea"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["title"] == "Kyoto"  # whitespace trimmed
    assert data["destination"] == "Japan"
    assert data["description"] == "Temples and tea"


def test_clearing_journal_details(auth_client):
    """Blank strings clear a field; a blank name falls back to "Untitled"."""
    journal_id = auth_client.post(
        "/journals/", json={"title": "Trip", "destination": "Japan", "description": "Notes"}
    ).json()["id"]

    data = auth_client.put(f"/journals/{journal_id}", json={"title": " ", "destination": "", "description": ""}).json()
    assert data["title"] == "Untitled"
    assert data["destination"] is None
    assert data["description"] is None


def test_journal_description_length_is_limited(auth_client):
    res = auth_client.post("/journals/", json={"description": "x" * 601})
    assert res.status_code == 422
