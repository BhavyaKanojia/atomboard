import { useCallback, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { Layers, Plus, X } from 'lucide-react'
import ListColumn, { ListOverlay } from './ListColumn'
import { CardOverlay } from './CardItem'
import { findListIdByCardId } from '../utils/reorder'

export default function BoardCanvas({
  board,
  lists,
  cards,
  searchQuery,
  priorityFilter,
  onAddList,
  onRenameList,
  onDeleteList,
  onReorderLists,
  onAddCard,
  onOpenCard,
  onMoveCard,
}) {
  const [activeDrag, setActiveDrag] = useState(null)
  const [isAddingList, setIsAddingList] = useState(false)
  const [newListTitle, setNewListTitle] = useState('')
  const lastOverIdRef = useRef(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const isFiltered = normalizedQuery !== '' || priorityFilter !== 'All'

  const matchesFilter = useCallback(
    (card) => {
      if (!card) return false
      if (priorityFilter !== 'All' && card.priority !== priorityFilter) {
        return false
      }
      if (!normalizedQuery) return true
      const inTitle = card.title.toLowerCase().includes(normalizedQuery)
      const inDesc = (card.description || '').toLowerCase().includes(normalizedQuery)
      const inTags = (card.tags || []).some((t) =>
        t.toLowerCase().includes(normalizedQuery)
      )
      return inTitle || inDesc || inTags
    },
    [normalizedQuery, priorityFilter]
  )

  // Custom collision detection for multi-column Kanban + horizontal list sorting
  const collisionDetectionStrategy = useCallback(
    (args) => {
      if (activeDrag?.type === 'list') {
        const listContainers = args.droppableContainers.filter(
          (container) => container.data.current?.type === 'list'
        )
        return closestCorners({
          ...args,
          droppableContainers: listContainers,
        })
      }

      const pointerHits = pointerWithin(args)
      if (pointerHits.length > 0) {
        // Prefer card hit over parent list hit so inserting at exact position works cleanly
        const cardHit = pointerHits.find((hit) => {
          const container = args.droppableContainers.find((c) => c.id === hit.id)
          return container?.data.current?.type === 'card'
        })
        if (cardHit) {
          lastOverIdRef.current = cardHit.id
          return [cardHit]
        }

        lastOverIdRef.current = pointerHits[0].id
        return [pointerHits[0]]
      }

      const cornerHits = closestCorners(args)
      if (cornerHits.length > 0) {
        lastOverIdRef.current = cornerHits[0].id
      }
      return cornerHits
    },
    [activeDrag?.type]
  )

  function handleDragStart(event) {
    const { active } = event
    const type = active.data.current?.type
    if (type === 'list') {
      setActiveDrag({ type: 'list', id: active.id })
    } else if (type === 'card') {
      setActiveDrag({
        type: 'card',
        id: active.id,
        listId: findListIdByCardId(lists, board.listIds, active.id),
      })
    }
  }

  function handleDragOver(event) {
    const { active, over } = event
    if (!over) return

    const activeType = active.data.current?.type
    if (activeType !== 'card') return

    const sourceListId = findListIdByCardId(lists, board.listIds, active.id)
    if (!sourceListId) return

    const overType = over.data.current?.type
    const targetListId =
      overType === 'list'
        ? over.id
        : findListIdByCardId(lists, board.listIds, over.id)

    if (!targetListId || sourceListId === targetListId) return

    const isBelowOverItem =
      overType === 'card' &&
      active.rect.current.translated &&
      active.rect.current.translated.top > over.rect.top + over.rect.height / 2

    onMoveCard({
      activeCardId: active.id,
      sourceListId,
      targetListId,
      overCardId: overType === 'card' ? over.id : null,
      insertAfter: Boolean(isBelowOverItem),
    })
  }

  function handleDragEnd(event) {
    const { active, over } = event
    setActiveDrag(null)
    lastOverIdRef.current = null

    if (!over) return

    const activeType = active.data.current?.type
    if (activeType === 'list') {
      const overType = over.data.current?.type
      const targetListId =
        overType === 'list'
          ? over.id
          : findListIdByCardId(lists, board.listIds, over.id)
      if (targetListId && active.id !== targetListId) {
        onReorderLists(board.id, active.id, targetListId)
      }
      return
    }

    if (activeType === 'card') {
      const sourceListId = findListIdByCardId(lists, board.listIds, active.id)
      if (!sourceListId) return

      const overType = over.data.current?.type
      const targetListId =
        overType === 'list'
          ? over.id
          : findListIdByCardId(lists, board.listIds, over.id)

      if (!targetListId) return

      if (sourceListId === targetListId && overType === 'card' && active.id !== over.id) {
        onMoveCard({
          activeCardId: active.id,
          sourceListId,
          targetListId,
          overCardId: over.id,
        })
      }
    }
  }

  function handleAddListSubmit(e) {
    e.preventDefault()
    if (!newListTitle.trim()) return
    onAddList(board.id, newListTitle)
    setNewListTitle('')
    setIsAddingList(false)
  }

  const boardLists = board.listIds.map((id) => lists[id]).filter(Boolean)

  const overlayCard =
    activeDrag?.type === 'card' ? cards[activeDrag.id] : null
  const overlayCardListId =
    activeDrag?.type === 'card'
      ? findListIdByCardId(lists, board.listIds, activeDrag.id)
      : null
  const overlayList =
    activeDrag?.type === 'list' ? lists[activeDrag.id] : null

  return (
    <main className="relative z-10 flex flex-1 flex-col overflow-hidden">
      {/* Subtle board sub-header */}
      <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-4 px-4 pt-4 pb-2 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900">
              {board.title}
            </h1>
            <span className="rounded-md border border-black/[0.07] bg-white/70 px-2 py-0.5 font-mono text-[11px] text-zinc-500 backdrop-blur-sm">
              {boardLists.length} list{boardLists.length === 1 ? '' : 's'}
            </span>
          </div>
          {board.description && (
            <p className="mt-0.5 truncate text-xs text-zinc-500">
              {board.description}
            </p>
          )}
        </div>
      </div>

      {/* Horizontal scrolling board canvas */}
      <div className="atom-scrollbar flex-1 overflow-x-auto overflow-y-hidden px-4 pt-2 pb-6 sm:px-6">
        {boardLists.length === 0 && !isAddingList ? (
          <div className="flex h-full min-h-[360px] items-center justify-center">
            <div className="glass-panel max-w-md rounded-2xl p-8 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-black/[0.07] bg-white/80 text-zinc-700 shadow-sm">
                <Layers className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-zinc-900">
                This board is empty
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Create your first list column (e.g., Backlog, In Progress, QA, Done) to start organizing engineering tasks.
              </p>
              <button
                type="button"
                onClick={() => setIsAddingList(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
              >
                <Plus className="h-4 w-4" />
                <span>Add First List</span>
              </button>
            </div>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetectionStrategy}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveDrag(null)}
          >
            <div className="flex h-full items-start gap-4">
              <SortableContext
                items={board.listIds}
                strategy={horizontalListSortingStrategy}
              >
                {boardLists.map((list) => {
                  const listCards = list.cardIds
                    .map((cid) => cards[cid])
                    .filter(Boolean)
                  const visibleCards = isFiltered
                    ? listCards.filter(matchesFilter)
                    : listCards

                  return (
                    <ListColumn
                      key={list.id}
                      list={list}
                      visibleCards={visibleCards}
                      totalCardsCount={listCards.length}
                      isFiltered={isFiltered}
                      onRenameList={onRenameList}
                      onDeleteList={(listId) => onDeleteList(board.id, listId)}
                      onAddCard={onAddCard}
                      onOpenCard={onOpenCard}
                    />
                  )
                })}
              </SortableContext>

              {/* Add new list column */}
              <div className="w-[300px] shrink-0">
                {isAddingList ? (
                  <form
                    onSubmit={handleAddListSubmit}
                    className="glass-panel space-y-2.5 rounded-2xl p-3"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setIsAddingList(false)
                      }}
                      placeholder="List title (e.g., Verification / QA)..."
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                      >
                        Add List
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingList(false)}
                        aria-label="Cancel adding list"
                        className="rounded-xl p-1.5 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddingList(true)}
                    className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-black/[0.12] bg-white/40 px-4 py-3.5 text-sm font-medium text-zinc-600 backdrop-blur-md transition hover:border-black/25 hover:bg-white/65 hover:text-zinc-900"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add another list</span>
                  </button>
                )}
              </div>
            </div>

            <DragOverlay dropAnimation={{ duration: 160, easing: 'ease-out' }}>
              {overlayCard && (
                <CardOverlay
                  card={overlayCard}
                  listTitle={lists[overlayCardListId]?.title || ''}
                />
              )}
              {overlayList && (
                <ListOverlay
                  list={overlayList}
                  cards={overlayList.cardIds
                    .map((cid) => cards[cid])
                    .filter(Boolean)}
                />
              )}
            </DragOverlay>
          </DndContext>
        )}
      </div>
    </main>
  )
}
