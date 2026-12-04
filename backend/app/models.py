from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

PriorityLevel = Literal["Critical", "High", "Medium", "Low"]


class ChecklistItem(BaseModel):
    id: str
    text: str
    done: bool = False


class Card(BaseModel):
    id: str
    title: str
    description: str = ""
    priority: PriorityLevel = "Medium"
    tags: List[str] = Field(default_factory=list)
    dueDate: str = ""
    checklist: List[ChecklistItem] = Field(default_factory=list)
    createdAt: str = ""


class ListColumn(BaseModel):
    id: str
    boardId: str = ""
    title: str
    cardIds: List[str] = Field(default_factory=list)


class Board(BaseModel):
    id: str
    title: str
    description: str = ""
    listIds: List[str] = Field(default_factory=list)


class WorkspaceState(BaseModel):
    version: int = 1
    activeBoardId: str
    boards: List[Board]
    lists: Dict[str, ListColumn]
    cards: Dict[str, Card]


class ActiveBoardPatch(BaseModel):
    activeBoardId: str


class BoardCreate(BaseModel):
    title: str
    description: str = ""
    withStarterLists: bool = False


class BoardUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class ListCreate(BaseModel):
    title: str


class ListUpdate(BaseModel):
    title: str


class ReorderListsRequest(BaseModel):
    listIds: List[str]


class CardCreate(BaseModel):
    title: str
    description: str = ""
    priority: PriorityLevel = "Medium"
    tags: List[str] = Field(default_factory=list)
    dueDate: str = ""
    checklist: List[ChecklistItem] = Field(default_factory=list)


class CardUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[PriorityLevel] = None
    tags: Optional[List[str]] = None
    dueDate: Optional[str] = None
    checklist: Optional[List[ChecklistItem]] = None


class CardMoveRequest(BaseModel):
    activeCardId: str
    sourceListId: str
    targetListId: str
    overCardId: Optional[str] = None
    insertAfter: bool = False


class SummarizeRequest(BaseModel):
    snapshot: Optional[dict] = None
    boardId: Optional[str] = None
