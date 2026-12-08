from contextlib import asynccontextmanager
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .analytics import build_board_snapshot, summarize_with_groq_or_fallback

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_ROOT_DIR = _BACKEND_DIR.parent
load_dotenv(_ROOT_DIR / ".env")
load_dotenv(_BACKEND_DIR / ".env")
from .database import (
    add_member,
    create_board,
    create_card,
    create_list,
    delete_board,
    delete_card,
    delete_list,
    get_user_workspace_state,
    get_workspace_state,
    init_db,
    move_card,
    remove_member,
    reorder_lists,
    replace_workspace_state,
    reset_user_workspace_state,
    reset_workspace_state,
    save_user_workspace_state,
    set_active_board,
    update_board,
    update_card,
    update_list,
    update_member_role,
)
from .models import (
    ActiveBoardPatch,
    BoardCreate,
    BoardUpdate,
    CardCreate,
    CardMoveRequest,
    CardUpdate,
    ListCreate,
    ListUpdate,
    MemberCreate,
    MemberRoleUpdate,
    ReorderListsRequest,
    SummarizeRequest,
    WorkspaceState,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="AtomBoard API",
    version="1.0.0",
    description="FastAPI + SQLite REST backend for AtomBoard with Groq AI standup summary.",
    lifespan=lifespan,
)

cors_origins = os.environ.get("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in cors_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


VALID_ROLES = {"owner", "member", "viewer"}


def require_roles(*allowed_roles: str):
    def dependency(x_user_role: str | None = Header(default=None, alias="X-User-Role")) -> str:
        role = (x_user_role or "owner").strip().lower()
        if role not in VALID_ROLES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid X-User-Role '{role}'. Must be owner, member, or viewer.",
            )
        if role not in allowed_roles:
            allowed_text = ", ".join(allowed_roles)
            raise HTTPException(
                status_code=403,
                detail=f"Forbidden for role '{role}'. Required role: {allowed_text}.",
            )
        return role

    return dependency


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "database": "sqlite",
        "groqConfigured": bool(os.environ.get("GROQ_API_KEY", "").strip()),
    }


@app.get("/api/state", response_model=WorkspaceState)
def read_state(workspaceId: str | None = Query(default=None)):
    if workspaceId:
        user_state = get_user_workspace_state(workspaceId)
        if not user_state:
            raise HTTPException(status_code=404, detail="Workspace not found")
        return user_state
    return get_workspace_state()


@app.put("/api/state", response_model=WorkspaceState)
def sync_state(
    payload: WorkspaceState,
    workspaceId: str | None = Query(default=None),
    _: str = Depends(require_roles("owner", "member")),
):
    if workspaceId:
        return save_user_workspace_state(workspaceId, payload.model_dump())
    return replace_workspace_state(payload.model_dump())


@app.post("/api/reset", response_model=WorkspaceState)
def reset_state(
    workspaceId: str | None = Query(default=None),
    _: str = Depends(require_roles("owner")),
):
    if workspaceId:
        return reset_user_workspace_state(workspaceId)
    return reset_workspace_state()


@app.patch("/api/active-board", response_model=WorkspaceState)
def patch_active_board(
    payload: ActiveBoardPatch,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = set_active_board(payload.activeBoardId)
    if not updated:
        raise HTTPException(status_code=404, detail="Board not found")
    return updated


@app.post("/api/boards", response_model=WorkspaceState, status_code=201)
def api_create_board(
    payload: BoardCreate,
    _: str = Depends(require_roles("owner")),
):
    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="Board title is required")
    return create_board(
        title=payload.title,
        description=payload.description,
        with_starter_lists=payload.withStarterLists,
    )


@app.patch("/api/boards/{board_id}", response_model=WorkspaceState)
def api_update_board(
    board_id: str,
    payload: BoardUpdate,
    _: str = Depends(require_roles("owner")),
):
    updated = update_board(board_id, title=payload.title, description=payload.description)
    if not updated:
        raise HTTPException(status_code=404, detail="Board not found")
    return updated


@app.delete("/api/boards/{board_id}", response_model=WorkspaceState)
def api_delete_board(
    board_id: str,
    _: str = Depends(require_roles("owner")),
):
    updated = delete_board(board_id)
    if not updated:
        raise HTTPException(
            status_code=400, detail="Cannot delete missing board or the last remaining board"
        )
    return updated


@app.post("/api/boards/{board_id}/lists", response_model=WorkspaceState, status_code=201)
def api_create_list(
    board_id: str,
    payload: ListCreate,
    _: str = Depends(require_roles("owner", "member")),
):
    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="List title is required")
    updated = create_list(board_id, payload.title)
    if not updated:
        raise HTTPException(status_code=404, detail="Board not found")
    return updated


@app.patch("/api/lists/{list_id}", response_model=WorkspaceState)
def api_update_list(
    list_id: str,
    payload: ListUpdate,
    _: str = Depends(require_roles("owner", "member")),
):
    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="List title is required")
    updated = update_list(list_id, payload.title)
    if not updated:
        raise HTTPException(status_code=404, detail="List not found")
    return updated


@app.delete("/api/lists/{list_id}", response_model=WorkspaceState)
def api_delete_list(
    list_id: str,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = delete_list(list_id)
    if not updated:
        raise HTTPException(status_code=404, detail="List not found")
    return updated


@app.put("/api/boards/{board_id}/lists/reorder", response_model=WorkspaceState)
def api_reorder_lists(
    board_id: str,
    payload: ReorderListsRequest,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = reorder_lists(board_id, payload.listIds)
    if not updated:
        raise HTTPException(status_code=404, detail="Board not found")
    return updated


@app.post("/api/lists/{list_id}/cards", response_model=WorkspaceState, status_code=201)
def api_create_card(
    list_id: str,
    payload: CardCreate,
    _: str = Depends(require_roles("owner", "member")),
):
    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="Card title is required")
    updated = create_card(list_id, payload.model_dump())
    if not updated:
        raise HTTPException(status_code=404, detail="List not found")
    return updated


@app.patch("/api/cards/{card_id}", response_model=WorkspaceState)
def api_update_card(
    card_id: str,
    payload: CardUpdate,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = update_card(card_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Card not found")
    return updated


@app.delete("/api/cards/{card_id}", response_model=WorkspaceState)
def api_delete_card(
    card_id: str,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = delete_card(card_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Card not found")
    return updated


@app.post("/api/cards/move", response_model=WorkspaceState)
def api_move_card(
    payload: CardMoveRequest,
    _: str = Depends(require_roles("owner", "member")),
):
    updated = move_card(
        active_card_id=payload.activeCardId,
        source_list_id=payload.sourceListId,
        target_list_id=payload.targetListId,
        over_card_id=payload.overCardId,
        insert_after=payload.insertAfter,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Card or target list not found")
    return updated


@app.post("/api/members", response_model=WorkspaceState, status_code=201)
def api_add_member(
    payload: MemberCreate,
    _: str = Depends(require_roles("owner")),
):
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="Member name is required")
    return add_member(name=payload.name, email=payload.email, role=payload.role)


@app.patch("/api/members/{member_id}", response_model=WorkspaceState)
def api_update_member_role(
    member_id: str,
    payload: MemberRoleUpdate,
    _: str = Depends(require_roles("owner")),
):
    try:
        updated = update_member_role(member_id, payload.role)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
    if not updated:
        raise HTTPException(status_code=404, detail="Member not found")
    return updated


@app.delete("/api/members/{member_id}", response_model=WorkspaceState)
def api_delete_member(
    member_id: str,
    _: str = Depends(require_roles("owner")),
):
    try:
        updated = remove_member(member_id)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
    if not updated:
        raise HTTPException(status_code=404, detail="Member not found")
    return updated


@app.post("/api/summarize")
def api_summarize(payload: SummarizeRequest):
    snapshot = payload.snapshot
    if not snapshot:
        state = get_workspace_state()
        target_board_id = payload.boardId or state["activeBoardId"]
        snapshot = build_board_snapshot(state, target_board_id)

    if not snapshot or not isinstance(snapshot.get("columns"), list):
        raise HTTPException(status_code=400, detail="Missing board snapshot payload")

    return summarize_with_groq_or_fallback(snapshot)
