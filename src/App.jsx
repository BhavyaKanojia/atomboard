import { useMemo, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useBoardStorage } from './hooks/useBoardStorage'
import TopBar from './components/TopBar'
import BoardCanvas from './components/BoardCanvas'
import CardModal from './components/CardModal'
import SummaryDrawer from './components/SummaryDrawer'
import JsonTransferModal from './components/JsonTransferModal'

export default function App() {
  const {
    state,
    activeBoard,
    syncStatus,
    storageRecovered,
    dismissStorageWarning,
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
    resetDemoData,
    importState,
  } = useBoardStorage()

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
    <div className="atom-glass-canvas relative flex h-screen flex-col overflow-hidden text-zinc-100">
      {/* Subtle architectural dot grid and ambient monochrome light orbs for glass refraction */}
      <div className="atom-dot-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-white/[0.035] blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-[28rem] w-[28rem] rounded-full bg-zinc-300/[0.03] blur-3xl" />

      <TopBar
        boards={state.boards}
        activeBoard={activeBoard}
        syncStatus={syncStatus}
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
        onResetDemoData={() => {
          resetDemoData()
          setSearchQuery('')
          setPriorityFilter('All')
          setSelectedCard(null)
        }}
      />

      {storageRecovered && (
        <div className="relative z-10 border-b border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-zinc-200 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300/90" />
              <span>
                Corrupted localStorage data was detected and safely restored to default demo boards.
              </span>
            </span>
            <button
              type="button"
              onClick={dismissStorageWarning}
              aria-label="Dismiss storage recovery notice"
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeBoard && (
        <BoardCanvas
          board={activeBoard}
          lists={state.lists}
          cards={state.cards}
          searchQuery={searchQuery}
          priorityFilter={priorityFilter}
          onAddList={addList}
          onRenameList={renameList}
          onDeleteList={deleteList}
          onReorderLists={reorderLists}
          onAddCard={addCard}
          onOpenCard={(cardId, listId) => setSelectedCard({ cardId, listId })}
          onMoveCard={moveCard}
        />
      )}

      {modalCard && selectedCard && (
        <CardModal
          card={modalCard}
          listId={selectedCard.listId}
          boardLists={activeBoardLists}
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
        onImport={importState}
      />
    </div>
  )
}
