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
import { Layers, LayoutGrid, Lock, Plus, Share2, Sparkles, Users, X } from 'lucide-react'
import ListColumn, { ListOverlay } from './ListColumn'
import { CardOverlay } from './CardItem'
import { findListIdByCardId } from '../utils/reorder'
import { ROLE_META } from '../utils/permissions'

export default function BoardCanvas({
  board,
  lists,
  cards,
  searchQuery,
  priorityFilter,
  permissions,
  activeRole = 'owner',
  membersCount = 1,
  onAddList,
  onRenameList,
  onDeleteList,
  onReorderLists,
  onAddCard,
  onOpenCard,
  onMoveCard,
  onOpenSummary,
  onOpenJsonModal,
  onOpenDashboard,
  onOpenMembers,
}) {
  const canEditLists = permissions ? permissions.canEditLists : true
  const canEditCards = permissions ? permissions.canEditCards : true
  const roleMeta = ROLE_META[activeRole] || ROLE_META.owner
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
        const cardHits = pointerHits.filter((hit) => {
          const container = args.droppableContainers.find((c) => c.id === hit.id)
          return container?.data.current?.type === 'card'
        })
        const otherCardHit = cardHits.find((hit) => hit.id !== args.active.id)
        const cardHit = otherCardHit || cardHits[0]
        if (cardHit) {
          lastOverIdRef.current = cardHit.id
          return [cardHit]
        }

        const listHit = pointerHits[0]
        const listCardContainers = args.droppableContainers.filter(
          (container) =>
            container.data.current?.type === 'card' &&
            container.data.current?.listId === listHit.id
        )
        if (listCardContainers.length > 0) {
          const closestCardInList = closestCorners({
            ...args,
            droppableContainers: listCardContainers,
          })
          if (closestCardInList.length > 0) {
            lastOverIdRef.current = closestCardInList[0].id
            return closestCardInList
          }
        }

        lastOverIdRef.current = listHit.id
        return [listHit]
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
      if (!canEditLists) return
      setActiveDrag({ type: 'list', id: active.id })
    } else if (type === 'card') {
      if (!canEditCards) return
      setActiveDrag({
        type: 'card',
        id: active.id,
        listId: findListIdByCardId(lists, board.listIds, active.id),
      })
    }
  }

  function handleDragOver(event) {
    if (!canEditCards) return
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
      if (!canEditLists) return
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
      if (!canEditCards) return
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
    if (!canEditLists || !newListTitle.trim()) return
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
    <main className="board-canvas-gradient flex flex-1 flex-col overflow-hidden">
      {/* Translucent Board Sub-header Bar (52px) */}
      <div className="board-subheader-glass flex h-[52px] shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
            {board.title}
          </h1>
          <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white/90">
            {boardLists.length} list{boardLists.length === 1 ? '' : 's'}
          </span>
          <span
            className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white sm:inline-flex"
            title={roleMeta.shortDesc}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${roleMeta.dotClass}`} />
            <span>{roleMeta.label}</span>
            {!canEditCards && (
              <span className="inline-flex items-center gap-0.5 border-l border-white/25 pl-1.5 text-[11px] font-medium text-white/85">
                <Lock className="h-3 w-3" /> Read-only
              </span>
            )}
          </span>
          {board.description && (
            <p className="hidden truncate border-l border-white/20 pl-3 text-xs text-white/80 lg:block">
              {board.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenMembers && (
            <button
              type="button"
              onClick={onOpenMembers}
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/15 sm:inline-flex"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Members ({membersCount})</span>
            </button>
          )}

          {onOpenDashboard && (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/15 md:inline-flex"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>All Boards</span>
            </button>
          )}

          {onOpenSummary && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#D95D39]/90 px-3 py-1.5 text-xs font-semibold text-white shadow-xs backdrop-blur-sm transition hover:bg-[#D95D39]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Summary</span>
            </button>
          )}

          {onOpenJsonModal && (
            <button
              type="button"
              onClick={onOpenJsonModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#182026] shadow-xs transition hover:bg-white"
            >
              <Share2 className="h-3.5 w-3.5 text-[#5A6570]" />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal scrolling board canvas */}
      <div className="kanban-scroll flex-1 overflow-x-auto overflow-y-hidden p-4">
        {boardLists.length === 0 && !isAddingList ? (
          <div className="flex h-full min-h-[360px] items-center justify-center">
            <div className="max-w-md rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] p-8 text-center shadow-lg">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FDF3EE] text-[#D95D39]">
                <Layers className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-[#182026]">
                This board is empty
              </h2>
              <p className="mt-1 text-sm text-[#5A6570]">
                {canEditLists
                  ? 'Create your first list column (e.g., To Do, In Progress, Review, Done) to start organizing tasks.'
                  : 'This board has no lists yet. Viewers have read-only access.'}
              </p>
              {canEditLists && (
                <button
                  type="button"
                  onClick={() => setIsAddingList(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#D95D39] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#B84A2A]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add First List</span>
                </button>
              )}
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
            <div className="flex h-full items-start gap-3">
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
                      canEditLists={canEditLists}
                      canEditCards={canEditCards}
                      onRenameList={onRenameList}
                      onDeleteList={(listId) => onDeleteList(board.id, listId)}
                      onAddCard={onAddCard}
                      onOpenCard={onOpenCard}
                    />
                  )
                })}
              </SortableContext>

              {/* Add new list column (272px fixed width matching lists) */}
              {canEditLists && (
                <div className="w-[272px] shrink-0">
                  {isAddingList ? (
                    <form
                      onSubmit={handleAddListSubmit}
                      className="space-y-2.5 rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-2.5 shadow-sm"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={newListTitle}
                        onChange={(e) => setNewListTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setIsAddingList(false)
                        }}
                        placeholder="Enter list title..."
                        className="atom-input w-full rounded-md px-3 py-2 text-sm placeholder:text-[#5A6570]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="rounded-md bg-[#D95D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
                        >
                          Add List
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddingList(false)}
                          aria-label="Cancel adding list"
                          className="rounded-md p-1.5 text-[#5A6570] transition hover:bg-[#E5E0D8]/70 hover:text-[#182026]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsAddingList(true)}
                      className="flex w-full items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add another list</span>
                    </button>
                  )}
                </div>
              )}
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
