from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sqlite3
import uuid
from typing import Any, Dict, List, Optional

import tempfile

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "atomboard.db"


def get_db_path() -> Path:
    custom = os.environ.get("ATOMBOARD_DB_PATH", "").strip()
    if custom:
        return Path(custom)
    # Vercel serverless filesystem (/var/task) is read-only; /tmp is writable.
    if os.environ.get("VERCEL"):
        return Path(tempfile.gettempdir()) / "atomboard.db"
    return DEFAULT_DB_PATH


@contextmanager
def get_connection(db_path: Optional[Path] = None):
    target = db_path or get_db_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _offset_date_iso(days_from_today: int) -> str:
    return (date.today() + timedelta(days=days_from_today)).isoformat()


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def default_members() -> List[Dict[str, Any]]:
    return [
        {
            "id": "member-owner",
            "name": "Workspace Owner",
            "email": "owner@atomboard.local",
            "role": "owner",
        }
    ]


def build_empty_workspace() -> Dict[str, Any]:
    board_id = _new_id("board")
    todo_id = _new_id("list")
    progress_id = _new_id("list")
    done_id = _new_id("list")
    members = default_members()

    return {
        "version": 1,
        "activeBoardId": board_id,
        "activeRole": "owner",
        "currentMemberId": members[0]["id"],
        "members": members,
        "boards": [
            {
                "id": board_id,
                "title": "My Board",
                "description": "",
                "listIds": [todo_id, progress_id, done_id],
            }
        ],
        "lists": {
            todo_id: {
                "id": todo_id,
                "boardId": board_id,
                "title": "To Do",
                "cardIds": [],
            },
            progress_id: {
                "id": progress_id,
                "boardId": board_id,
                "title": "In Progress",
                "cardIds": [],
            },
            done_id: {
                "id": done_id,
                "boardId": board_id,
                "title": "Done",
                "cardIds": [],
            },
        },
        "cards": {},
    }


def _write_workspace_in_conn(conn: sqlite3.Connection, state: Dict[str, Any]) -> None:
    conn.execute("DELETE FROM cards;")
    conn.execute("DELETE FROM lists;")
    conn.execute("DELETE FROM boards;")
    conn.execute("DELETE FROM meta;")

    boards = state.get("boards", [])
    lists = state.get("lists", {})
    cards = state.get("cards", {})

    active_board_id = state.get("activeBoardId", "")
    if boards and not any(b["id"] == active_board_id for b in boards):
        active_board_id = boards[0]["id"]

    conn.execute(
        "INSERT INTO meta (key, value) VALUES ('active_board_id', ?);",
        (active_board_id,),
    )
    members = state.get("members") or default_members()
    active_role = state.get("activeRole", "owner")
    current_member_id = state.get("currentMemberId", members[0]["id"])
    conn.execute(
        "INSERT INTO meta (key, value) VALUES ('members_json', ?);",
        (json.dumps(members),),
    )
    conn.execute(
        "INSERT INTO meta (key, value) VALUES ('active_role', ?);",
        (active_role,),
    )
    conn.execute(
        "INSERT INTO meta (key, value) VALUES ('current_member_id', ?);",
        (current_member_id,),
    )

    for b_idx, board in enumerate(boards):
        conn.execute(
            "INSERT INTO boards (id, title, description, position) VALUES (?, ?, ?, ?);",
            (board["id"], board["title"], board.get("description", ""), b_idx),
        )
        for l_idx, list_id in enumerate(board.get("listIds", [])):
            lst = lists.get(list_id)
            if not lst:
                continue
            conn.execute(
                "INSERT INTO lists (id, board_id, title, position) VALUES (?, ?, ?, ?);",
                (lst["id"], board["id"], lst["title"], l_idx),
            )
            for c_idx, card_id in enumerate(lst.get("cardIds", [])):
                card = cards.get(card_id)
                if not card:
                    continue
                conn.execute(
                    """
                    INSERT INTO cards (
                        id, list_id, title, description, priority,
                        tags_json, due_date, checklist_json, created_at, position
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        card["id"],
                        lst["id"],
                        card["title"],
                        card.get("description", ""),
                        card.get("priority", "Medium"),
                        json.dumps(card.get("tags", [])),
                        card.get("dueDate", ""),
                        json.dumps(card.get("checklist", [])),
                        card.get("createdAt", datetime.now(timezone.utc).isoformat()),
                        c_idx,
                    ),
                )


def init_db(db_path: Optional[Path] = None) -> None:
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS boards (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                position INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS lists (
                id TEXT PRIMARY KEY,
                board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                position INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS cards (
                id TEXT PRIMARY KEY,
                list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                priority TEXT NOT NULL DEFAULT 'Medium',
                tags_json TEXT NOT NULL DEFAULT '[]',
                due_date TEXT NOT NULL DEFAULT '',
                checklist_json TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL,
                position INTEGER NOT NULL
            );
            """
        )

        row = conn.execute("SELECT COUNT(*) AS cnt FROM boards;").fetchone()
        if row["cnt"] == 0:
            _write_workspace_in_conn(conn, build_empty_workspace())


def get_workspace_state(db_path: Optional[Path] = None) -> Dict[str, Any]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        meta_row = conn.execute(
            "SELECT value FROM meta WHERE key = 'active_board_id';"
        ).fetchone()
        board_rows = conn.execute(
            "SELECT id, title, description FROM boards ORDER BY position ASC;"
        ).fetchall()
        list_rows = conn.execute(
            "SELECT id, board_id, title FROM lists ORDER BY position ASC;"
        ).fetchall()
        card_rows = conn.execute(
            """
            SELECT id, list_id, title, description, priority,
                   tags_json, due_date, checklist_json, created_at
            FROM cards
            ORDER BY position ASC;
            """
        ).fetchall()

        lists_map: Dict[str, Dict[str, Any]] = {}
        lists_by_board: Dict[str, List[str]] = {}
        for lr in list_rows:
            lists_map[lr["id"]] = {
                "id": lr["id"],
                "boardId": lr["board_id"],
                "title": lr["title"],
                "cardIds": [],
            }
            lists_by_board.setdefault(lr["board_id"], []).append(lr["id"])

        cards_map: Dict[str, Dict[str, Any]] = {}
        for cr in card_rows:
            cards_map[cr["id"]] = {
                "id": cr["id"],
                "title": cr["title"],
                "description": cr["description"],
                "priority": cr["priority"],
                "tags": json.loads(cr["tags_json"] or "[]"),
                "dueDate": cr["due_date"],
                "checklist": json.loads(cr["checklist_json"] or "[]"),
                "createdAt": cr["created_at"],
            }
            if cr["list_id"] in lists_map:
                lists_map[cr["list_id"]]["cardIds"].append(cr["id"])

        boards = [
            {
                "id": br["id"],
                "title": br["title"],
                "description": br["description"],
                "listIds": lists_by_board.get(br["id"], []),
            }
            for br in board_rows
        ]

        meta_rows = {
            r["key"]: r["value"]
            for r in conn.execute("SELECT key, value FROM meta;").fetchall()
        }
        active_board_id = meta_rows.get("active_board_id", "")
        if boards and not any(b["id"] == active_board_id for b in boards):
            active_board_id = boards[0]["id"]

        try:
            members = json.loads(meta_rows.get("members_json", ""))
            if not isinstance(members, list) or len(members) == 0:
                members = default_members()
        except Exception:
            members = default_members()

        active_role = meta_rows.get("active_role", "owner")
        if active_role not in ("owner", "member", "viewer"):
            active_role = "owner"
        current_member_id = meta_rows.get("current_member_id", members[0]["id"])

        return {
            "version": 1,
            "activeBoardId": active_board_id,
            "activeRole": active_role,
            "currentMemberId": current_member_id,
            "members": members,
            "boards": boards,
            "lists": lists_map,
            "cards": cards_map,
        }


def replace_workspace_state(state: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        _write_workspace_in_conn(conn, state)
    return get_workspace_state(db_path)


def reset_workspace_state(db_path: Optional[Path] = None) -> Dict[str, Any]:
    return replace_workspace_state(build_empty_workspace(), db_path)


def get_user_workspace_state(
    workspace_id: str, db_path: Optional[Path] = None
) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT state_json FROM workspaces WHERE id = ?;", (workspace_id,)
        ).fetchone()
        if not row:
            return None
        return json.loads(row["state_json"])


def save_user_workspace_state(
    workspace_id: str, state: Dict[str, Any], db_path: Optional[Path] = None
) -> Dict[str, Any]:
    init_db(db_path)
    now = datetime.now(timezone.utc).isoformat()
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO workspaces (id, state_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                state_json = excluded.state_json,
                updated_at = excluded.updated_at;
            """,
            (workspace_id, json.dumps(state), now),
        )
    return state


def reset_user_workspace_state(
    workspace_id: str, db_path: Optional[Path] = None
) -> Dict[str, Any]:
    return save_user_workspace_state(workspace_id, build_empty_workspace(), db_path)


def set_active_board(board_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM boards WHERE id = ?;", (board_id,)).fetchone()
        if not exists:
            return None
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('active_board_id', ?);",
            (board_id,),
        )
    return get_workspace_state(db_path)


def create_board(
    title: str,
    description: str = "",
    with_starter_lists: bool = False,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    init_db(db_path)
    board_id = _new_id("board")
    with get_connection(db_path) as conn:
        pos_row = conn.execute("SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM boards;").fetchone()
        conn.execute(
            "INSERT INTO boards (id, title, description, position) VALUES (?, ?, ?, ?);",
            (board_id, title.strip(), description.strip(), pos_row["next_pos"]),
        )
        if with_starter_lists:
            for idx, name in enumerate(["Backlog", "In Progress", "Verification / QA", "Done"]):
                conn.execute(
                    "INSERT INTO lists (id, board_id, title, position) VALUES (?, ?, ?, ?);",
                    (_new_id("list"), board_id, name, idx),
                )
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('active_board_id', ?);",
            (board_id,),
        )
    return get_workspace_state(db_path)


def update_board(
    board_id: str,
    title: Optional[str] = None,
    description: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT id, title, description FROM boards WHERE id = ?;", (board_id,)).fetchone()
        if not row:
            return None
        next_title = title.strip() if title is not None and title.strip() else row["title"]
        next_desc = description.strip() if description is not None else row["description"]
        conn.execute(
            "UPDATE boards SET title = ?, description = ? WHERE id = ?;",
            (next_title, next_desc, board_id),
        )
    return get_workspace_state(db_path)


def delete_board(board_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        total = conn.execute("SELECT COUNT(*) AS cnt FROM boards;").fetchone()["cnt"]
        if total <= 1:
            return None
        cur = conn.execute("DELETE FROM boards WHERE id = ?;", (board_id,))
        if cur.rowcount == 0:
            return None
        first = conn.execute("SELECT id FROM boards ORDER BY position ASC LIMIT 1;").fetchone()
        if first:
            conn.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES ('active_board_id', ?);",
                (first["id"],),
            )
    return get_workspace_state(db_path)


def create_list(board_id: str, title: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM boards WHERE id = ?;", (board_id,)).fetchone()
        if not exists:
            return None
        pos_row = conn.execute(
            "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM lists WHERE board_id = ?;",
            (board_id,),
        ).fetchone()
        conn.execute(
            "INSERT INTO lists (id, board_id, title, position) VALUES (?, ?, ?, ?);",
            (_new_id("list"), board_id, title.strip(), pos_row["next_pos"]),
        )
    return get_workspace_state(db_path)


def update_list(list_id: str, title: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        cur = conn.execute("UPDATE lists SET title = ? WHERE id = ?;", (title.strip(), list_id))
        if cur.rowcount == 0:
            return None
    return get_workspace_state(db_path)


def delete_list(list_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM lists WHERE id = ?;", (list_id,))
        if cur.rowcount == 0:
            return None
    return get_workspace_state(db_path)


def reorder_lists(board_id: str, list_ids: List[str], db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM boards WHERE id = ?;", (board_id,)).fetchone()
        if not exists:
            return None
        for idx, list_id in enumerate(list_ids):
            conn.execute(
                "UPDATE lists SET position = ? WHERE id = ? AND board_id = ?;",
                (idx, list_id, board_id),
            )
    return get_workspace_state(db_path)


def create_card(list_id: str, payload: Dict[str, Any], db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM lists WHERE id = ?;", (list_id,)).fetchone()
        if not exists:
            return None
        pos_row = conn.execute(
            "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM cards WHERE list_id = ?;",
            (list_id,),
        ).fetchone()
        conn.execute(
            """
            INSERT INTO cards (
                id, list_id, title, description, priority,
                tags_json, due_date, checklist_json, created_at, position
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                _new_id("card"),
                list_id,
                payload["title"].strip(),
                payload.get("description", "").strip(),
                payload.get("priority", "Medium"),
                json.dumps(payload.get("tags", [])),
                payload.get("dueDate", ""),
                json.dumps(payload.get("checklist", [])),
                datetime.now(timezone.utc).isoformat(),
                pos_row["next_pos"],
            ),
        )
    return get_workspace_state(db_path)


def update_card(card_id: str, updates: Dict[str, Any], db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM cards WHERE id = ?;", (card_id,)).fetchone()
        if not row:
            return None

        title = updates["title"].strip() if updates.get("title") is not None else row["title"]
        description = (
            updates["description"].strip()
            if updates.get("description") is not None
            else row["description"]
        )
        priority = updates["priority"] if updates.get("priority") is not None else row["priority"]
        tags_json = (
            json.dumps(updates["tags"])
            if updates.get("tags") is not None
            else row["tags_json"]
        )
        due_date = updates["dueDate"] if updates.get("dueDate") is not None else row["due_date"]
        checklist_json = (
            json.dumps(updates["checklist"])
            if updates.get("checklist") is not None
            else row["checklist_json"]
        )

        conn.execute(
            """
            UPDATE cards
            SET title = ?, description = ?, priority = ?, tags_json = ?, due_date = ?, checklist_json = ?
            WHERE id = ?;
            """,
            (title, description, priority, tags_json, due_date, checklist_json, card_id),
        )
    return get_workspace_state(db_path)


def delete_card(card_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM cards WHERE id = ?;", (card_id,))
        if cur.rowcount == 0:
            return None
    return get_workspace_state(db_path)


def move_card(
    active_card_id: str,
    source_list_id: str,
    target_list_id: str,
    over_card_id: Optional[str] = None,
    insert_after: bool = False,
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with get_connection(db_path) as conn:
        card_row = conn.execute("SELECT id, list_id FROM cards WHERE id = ?;", (active_card_id,)).fetchone()
        target_exists = conn.execute("SELECT 1 FROM lists WHERE id = ?;", (target_list_id,)).fetchone()
        if not card_row or not target_exists:
            return None

        src_cards = [
            r["id"]
            for r in conn.execute(
                "SELECT id FROM cards WHERE list_id = ? ORDER BY position ASC;", (source_list_id,)
            ).fetchall()
        ]
        if active_card_id in src_cards:
            src_cards.remove(active_card_id)

        if source_list_id == target_list_id:
            target_cards = src_cards
        else:
            target_cards = [
                r["id"]
                for r in conn.execute(
                    "SELECT id FROM cards WHERE list_id = ? ORDER BY position ASC;", (target_list_id,)
                ).fetchall()
                if r["id"] != active_card_id
            ]

        insert_idx = len(target_cards)
        if over_card_id and over_card_id in target_cards:
            over_idx = target_cards.index(over_card_id)
            insert_idx = over_idx + 1 if insert_after else over_idx

        target_cards.insert(insert_idx, active_card_id)

        if source_list_id != target_list_id:
            for pos, cid in enumerate(src_cards):
                conn.execute("UPDATE cards SET position = ? WHERE id = ?;", (pos, cid))

        for pos, cid in enumerate(target_cards):
            conn.execute(
                "UPDATE cards SET list_id = ?, position = ? WHERE id = ?;",
                (target_list_id, pos, cid),
            )

    return get_workspace_state(db_path)



def add_member(
    name: str,
    email: str = "",
    role: str = "member",
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    state = get_workspace_state(db_path)
    members = list(state.get("members") or default_members())
    members.append(
        {
            "id": _new_id("member"),
            "name": name.strip(),
            "email": email.strip(),
            "role": role,
        }
    )
    with get_connection(db_path) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('members_json', ?);",
            (json.dumps(members),),
        )
    return get_workspace_state(db_path)


def update_member_role(
    member_id: str,
    role: str,
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    state = get_workspace_state(db_path)
    members = list(state.get("members") or default_members())
    target = next((m for m in members if m["id"] == member_id), None)
    if not target:
        return None
    owner_count = sum(1 for m in members if m["role"] == "owner")
    if target["role"] == "owner" and role != "owner" and owner_count <= 1:
        raise ValueError("Cannot demote the last remaining owner")

    for m in members:
        if m["id"] == member_id:
            m["role"] = role

    with get_connection(db_path) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('members_json', ?);",
            (json.dumps(members),),
        )
        if state.get("currentMemberId") == member_id:
            conn.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES ('active_role', ?);",
                (role,),
            )
    return get_workspace_state(db_path)


def remove_member(
    member_id: str,
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    state = get_workspace_state(db_path)
    members = list(state.get("members") or default_members())
    target = next((m for m in members if m["id"] == member_id), None)
    if not target:
        return None
    owner_count = sum(1 for m in members if m["role"] == "owner")
    if target["role"] == "owner" and owner_count <= 1:
        raise ValueError("Cannot remove the last remaining owner")

    members = [m for m in members if m["id"] != member_id]
    with get_connection(db_path) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('members_json', ?);",
            (json.dumps(members),),
        )
        if state.get("currentMemberId") == member_id and members:
            fallback = next((m for m in members if m["role"] == "owner"), members[0])
            conn.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES ('current_member_id', ?);",
                (fallback["id"],),
            )
            conn.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES ('active_role', ?);",
                (fallback["role"],),
            )
    return get_workspace_state(db_path)
