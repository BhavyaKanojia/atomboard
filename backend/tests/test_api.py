from fastapi.testclient import TestClient
import pytest

from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_atomboard.db"
    monkeypatch.setenv("ATOMBOARD_DB_PATH", str(db_file))
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_empty_initial_workspace(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["database"] == "sqlite"

    res = client.get("/api/state")
    assert res.status_code == 200
    state = res.json()
    assert len(state["boards"]) == 1
    assert state["boards"][0]["title"] == "My Board"
    assert len(state["cards"]) == 0


def test_per_user_workspace_isolation_and_persistence(client):
    # Brand-new workspaceId does not exist yet
    missing = client.get("/api/state?workspaceId=ws-user-a")
    assert missing.status_code == 404

    # User A saves their own workspace
    payload_a = {
        "version": 1,
        "activeBoardId": "board-a",
        "boards": [
            {
                "id": "board-a",
                "title": "User A Board",
                "description": "",
                "listIds": ["list-a"],
            }
        ],
        "lists": {
            "list-a": {
                "id": "list-a",
                "boardId": "board-a",
                "title": "To Do",
                "cardIds": ["card-a"],
            }
        },
        "cards": {
            "card-a": {
                "id": "card-a",
                "title": "User A Task",
                "description": "",
                "priority": "High",
                "tags": [],
                "dueDate": "",
                "checklist": [],
                "createdAt": "2026-12-04T00:00:00.000Z",
            }
        },
    }
    put_res = client.put("/api/state?workspaceId=ws-user-a", json=payload_a)
    assert put_res.status_code == 200

    # User A reloads and gets their saved data
    reload_a = client.get("/api/state?workspaceId=ws-user-a")
    assert reload_a.status_code == 200
    assert reload_a.json()["boards"][0]["title"] == "User A Board"
    assert "card-a" in reload_a.json()["cards"]

    # User B is still brand new (404, no leak from User A)
    user_b = client.get("/api/state?workspaceId=ws-user-b")
    assert user_b.status_code == 404


def test_board_list_card_crud_and_move(client):
    # Create board
    res = client.post(
        "/api/boards",
        json={"title": "Propulsion HIL", "withStarterLists": True},
    )
    assert res.status_code == 201
    state = res.json()
    new_board_id = state["activeBoardId"]
    new_board = next(b for b in state["boards"] if b["id"] == new_board_id)
    assert new_board["title"] == "Propulsion HIL"
    assert len(new_board["listIds"]) == 4

    backlog_id, in_progress_id = new_board["listIds"][0], new_board["listIds"][1]

    # Create card
    card_res = client.post(
        f"/api/lists/{backlog_id}/cards",
        json={
            "title": "Calibrate pressure transducer",
            "priority": "Critical",
            "tags": ["Calibration", "Firmware"],
            "checklist": [{"id": "chk-1", "text": "Zero offset", "done": False}],
        },
    )
    assert card_res.status_code == 201
    state = card_res.json()
    created_card_id = state["lists"][backlog_id]["cardIds"][0]

    # Move card across lists
    move_res = client.post(
        "/api/cards/move",
        json={
            "activeCardId": created_card_id,
            "sourceListId": backlog_id,
            "targetListId": in_progress_id,
        },
    )
    assert move_res.status_code == 200
    moved_state = move_res.json()
    assert created_card_id not in moved_state["lists"][backlog_id]["cardIds"]
    assert created_card_id in moved_state["lists"][in_progress_id]["cardIds"]

    # Delete non-empty list cleanly removes associated cards
    del_list_res = client.delete(f"/api/lists/{in_progress_id}")
    assert del_list_res.status_code == 200
    after_del = del_list_res.json()
    assert created_card_id not in after_del["cards"]


def test_summarize_fallback_and_reset(client):
    state = client.get("/api/state").json()
    sum_res = client.post(
        "/api/summarize",
        json={"boardId": state["activeBoardId"]},
    )
    assert sum_res.status_code == 200
    body = sum_res.json()
    assert body["source"] == "local"
    assert body["fallback"] is True
    assert len(body["executivePulse"]) > 0
    assert len(body["bottlenecksAndRisks"]) > 0
    assert len(body["recommendedNextActions"]) > 0

    reset_res = client.post("/api/reset")
    assert reset_res.status_code == 200
    assert len(reset_res.json()["boards"]) == 1
    assert len(reset_res.json()["cards"]) == 0


def test_role_based_access_enforcement(client):
    state = client.get("/api/state").json()
    board_id = state["activeBoardId"]
    list_id = state["boards"][0]["listIds"][0]

    # Viewer cannot create boards, lists, cards, or sync state
    viewer_headers = {"X-User-Role": "viewer"}
    assert client.post("/api/boards", json={"title": "Blocked"}, headers=viewer_headers).status_code == 403
    assert client.post(f"/api/boards/{board_id}/lists", json={"title": "Blocked"}, headers=viewer_headers).status_code == 403
    assert client.post(f"/api/lists/{list_id}/cards", json={"title": "Blocked"}, headers=viewer_headers).status_code == 403
    assert client.put("/api/state?workspaceId=ws-viewer", json=state, headers=viewer_headers).status_code == 403
    # Viewer CAN read state & generate summary
    assert client.get("/api/state", headers=viewer_headers).status_code == 200
    assert client.post("/api/summarize", json={"boardId": board_id}, headers=viewer_headers).status_code == 200

    # Member CAN create/update cards and lists, but CANNOT create/delete boards, reset, or manage members
    member_headers = {"X-User-Role": "member"}
    card_res = client.post(
        f"/api/lists/{list_id}/cards",
        json={"title": "Member task"},
        headers=member_headers,
    )
    assert card_res.status_code == 201
    assert client.post("/api/boards", json={"title": "Member board"}, headers=member_headers).status_code == 403
    assert client.post("/api/reset", headers=member_headers).status_code == 403
    assert client.post("/api/members", json={"name": "New Member", "role": "viewer"}, headers=member_headers).status_code == 403

    # Owner CAN add/update/remove members, while last owner is protected
    owner_headers = {"X-User-Role": "owner"}
    add_res = client.post(
        "/api/members",
        json={"name": "Priya Nair", "email": "priya@atomboard.local", "role": "viewer"},
        headers=owner_headers,
    )
    assert add_res.status_code == 201
    members = add_res.json()["members"]
    assert len(members) == 2
    priya = next(m for m in members if m["name"] == "Priya Nair")

    promote_res = client.patch(
        f"/api/members/{priya['id']}",
        json={"role": "member"},
        headers=owner_headers,
    )
    assert promote_res.status_code == 200
    assert next(m for m in promote_res.json()["members"] if m["id"] == priya["id"])["role"] == "member"

    # Last owner cannot be demoted or removed
    assert client.patch("/api/members/member-owner", json={"role": "viewer"}, headers=owner_headers).status_code == 400
    assert client.delete("/api/members/member-owner", headers=owner_headers).status_code == 400

    # Non-last member can be removed
    del_res = client.delete(f"/api/members/{priya['id']}", headers=owner_headers)
    assert del_res.status_code == 200
    assert len(del_res.json()["members"]) == 1
