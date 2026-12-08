import { useMemo, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useBoardStorage } from './hooks/useBoardStorage'
import TopBar from './components/TopBar'
import WorkspaceDashboard from './components/WorkspaceDashboard'
import BoardCanvas from './components/BoardCanvas'
import CardModal from './components/CardModal'
import SummaryDrawer from './components/SummaryDrawer'
import JsonTransferModal from './components/JsonTransferModal'

export default function App() {
  const {
    state,
    activeBoard,
    activeRole,
    activeMember,
    members,
    permissions,
    syncStatus,
    storageRecovered,
    dismissStorageWarning,
    setActiveRole,
    selectActiveMember,
    addMember,
    updateMemberRole,
    removeMember,
    selectBoard,
    createBoard,
    renameBoard,
    deleteBoard,
    addList,
    renameList,
    deleteList,
    reorderLists,
    addCard,
    updateCard,
    deleteCard,
    moveCard,
    resetWorkspace,
    importState,
  } = useBoardStorage()

  const [activeView, setActiveView] = useState('board')
  const [dashboardTab, setDashboardTab] = useState('boards')
  const [isCreatingBoard, setIsCreatingBoard] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [selectedCard, setSelectedCard] = useState(null)
  const [isSummaryOpen, setIsSummaryOpen] = useState(false)
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false)

  const { totalCardsCount, visibleCardsCount } = useMemo(() => {
    if (!activeBoard) return { totalCardsCount: 0, visibleCardsCount: 0 }
    const query = searchQuery.trim().toLowerCase()
    let total = 0
    let visible = 0

    for (const listId of activeBoard.listIds) {
      const list = state.lists[listId]
      if (!list) continue
      for (const cardId of list.cardIds) {
        const card = state.cards[cardId]
        if (!card) continue
        total += 1
        const matchesPriority =
          priorityFilter === 'All' || card.priority === priorityFilter
        const matchesQuery =
          !query ||
          card.title.toLowerCase().includes(query) ||
          (card.description || '').toLowerCase().includes(query) ||
          (card.tags || []).some((t) => t.toLowerCase().includes(query))
        if (matchesPriority && matchesQuery) {
          visible += 1
        }
      }
    }

    return { totalCardsCount: total, visibleCardsCount: visible }
  }, [activeBoard, state.lists, state.cards, searchQuery, priorityFilter])

  const activeBoardLists = useMemo(() => {
    if (!activeBoard) return []
    return activeBoard.listIds.map((id) => state.lists[id]).filter(Boolean)
  }, [activeBoard, state.lists])

  const modalCard =
    selectedCard && state.cards[selectedCard.cardId]
      ? state.cards[selectedCard.cardId]
      : null

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#FAF8F5] text-[#182026]">
      <TopBar
        boards={state.boards}
        activeBoard={activeBoard}
        activeRole={activeRole}
        permissions={permissions}
        onChangeRole={setActiveRole}
        syncStatus={syncStatus}
        activeView={activeView}
        onChangeView={(view) => {
          if (view === 'dashboard') setDashboardTab('boards')
          setActiveView(view)
        }}
        isCreatingBoard={isCreatingBoard}
        onSetIsCreatingBoard={setIsCreatingBoard}
        onSelectBoard={(boardId) => {
          selectBoard(boardId)
          setSelectedCard(null)
        }}
        onCreateBoard={createBoard}
        onRenameBoard={renameBoard}
        onDeleteBoard={deleteBoard}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        totalCardsCount={totalCardsCount}
        visibleCardsCount={visibleCardsCount}
        onOpenSummary={() => setIsSummaryOpen(true)}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onResetWorkspace={() => {
          resetWorkspace()
          setSearchQuery('')
          setPriorityFilter('All')
          setSelectedCard(null)
        }}
      />

      {storageRecovered && (
        <div className="border-b border-[#EFE0B9] bg-[#FBF0D9] px-4 py-2 text-xs text-[#7A5112] sm:px-6">
          <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#B84A2A]" />
              <span>
                Corrupted localStorage data was detected and safely reset to a clean workspace.
              </span>
            </span>
            <button
              type="button"
              onClick={dismissStorageWarning}
              aria-label="Dismiss storage recovery notice"
              className="rounded p-1 text-[#7A5112] transition hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeView === 'dashboard' ? (
        <WorkspaceDashboard
          key={dashboardTab}
          boards={state.boards}
          activeBoard={activeBoard}
          lists={state.lists}
          cards={state.cards}
          syncStatus={syncStatus}
          activeRole={activeRole}
          activeMember={activeMember}
          members={members}
          permissions={permissions}
          initialTab={dashboardTab}
          onSelectBoard={(boardId) => {
            selectBoard(boardId)
            setSelectedCard(null)
            setActiveView('board')
          }}
          onOpenCreateBoard={() => setIsCreatingBoard(true)}
          onDeleteBoard={deleteBoard}
          onOpenSummary={() => setIsSummaryOpen(true)}
          onSelectActiveMember={selectActiveMember}
          onAddMember={addMember}
          onUpdateMemberRole={updateMemberRole}
          onRemoveMember={removeMember}
        />
      ) : (
        activeBoard && (
          <BoardCanvas
            board={activeBoard}
            lists={state.lists}
            cards={state.cards}
            searchQuery={searchQuery}
            priorityFilter={priorityFilter}
            permissions={permissions}
            activeRole={activeRole}
            membersCount={members.length}
            onAddList={addList}
            onRenameList={renameList}
            onDeleteList={deleteList}
            onReorderLists={reorderLists}
            onAddCard={addCard}
            onOpenCard={(cardId, listId) => setSelectedCard({ cardId, listId })}
            onMoveCard={moveCard}
            onOpenSummary={() => setIsSummaryOpen(true)}
            onOpenJsonModal={() => setIsJsonModalOpen(true)}
            onOpenDashboard={() => {
              setDashboardTab('boards')
              setActiveView('dashboard')
            }}
            onOpenMembers={() => {
              setDashboardTab('members')
              setActiveView('dashboard')
            }}
          />
        )
      )}

      {modalCard && selectedCard && (
        <CardModal
          card={modalCard}
          listId={selectedCard.listId}
          boardLists={activeBoardLists}
          permissions={permissions}
          onClose={() => setSelectedCard(null)}
          onSave={updateCard}
          onDelete={deleteCard}
          onMoveToList={(cardId, sourceListId, targetListId) =>
            moveCard({
              activeCardId: cardId,
              sourceListId,
              targetListId,
            })
          }
        />
      )}

      <SummaryDrawer
        isOpen={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        board={activeBoard}
        lists={state.lists}
        cards={state.cards}
      />

      <JsonTransferModal
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        state={state}
        permissions={permissions}
        onImport={importState}
      />
    </div>
  )
}
