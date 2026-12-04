from fastapi.testclient import TestClient
import pytest

from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_atomboard.db"
    monkeypatch.setenv("ATOMBOARD_DB_PATH", str(db_file))
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_initial_seed(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["database"] == "sqlite"

    res = client.get("/api/state")
    assert res.status_code == 200
    state = res.json()
    assert len(state["boards"]) == 2
    assert state["boards"][0]["title"] == "Core Runtime Sprint"
    assert len(state["cards"]) == 9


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
    assert len(reset_res.json()["boards"]) == 2
