import { useState } from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react'
import CardItem from './CardItem'

function ColumnHeader({
  list,
  totalCount,
  visibleCount,
  isFiltered,
  canEditLists,
  dragAttributes,
  dragListeners,
  onRenameList,
  onDeleteList,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [titleInput, setTitleInput] = useState(list.title)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleRenameSubmit(e) {
    e.preventDefault()
    if (titleInput.trim()) {
      onRenameList(list.id, titleInput)
    } else {
      setTitleInput(list.title)
    }
    setIsEditing(false)
  }

  function handleDeleteClick() {
    if (totalCount === 0) {
      onDeleteList(list.id)
      return
    }
    setConfirmDelete(true)
  }

  return (
    <div className="px-1.5 pt-1 pb-2">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {canEditLists && (
            <button
              type="button"
              {...dragAttributes}
              {...dragListeners}
              aria-label={`Drag list ${list.title}`}
              className="cursor-grab rounded p-1 text-[#5A6570] transition hover:bg-[#E5E0D8]/70 hover:text-[#182026] active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}

          {isEditing && canEditLists ? (
            <form onSubmit={handleRenameSubmit} className="flex-1">
              <input
                type="text"
                autoFocus
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setTitleInput(list.title)
                    setIsEditing(false)
                  }
                }}
                aria-label="Edit list title"
                className="atom-input w-full rounded px-2 py-0.5 text-sm font-semibold"
              />
            </form>
          ) : canEditLists ? (
            <button
              type="button"
              onDoubleClick={() => {
                setTitleInput(list.title)
                setIsEditing(true)
              }}
              title="Double-click to rename"
              className="truncate text-left text-sm font-semibold tracking-tight text-[#182026] transition hover:text-[#B84A2A]"
            >
              {list.title}
            </button>
          ) : (
            <span className="truncate pl-1.5 text-left text-sm font-semibold tracking-tight text-[#182026]">
              {list.title}
            </span>
          )}

          <span className="shrink-0 rounded-full bg-[#E5E0D8] px-2 py-0.5 text-[11px] font-semibold text-[#5A6570]">
            {isFiltered ? `${visibleCount}/${totalCount}` : totalCount}
          </span>
        </div>

        {canEditLists && (
          <div className="flex items-center gap-0.5">
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setTitleInput(list.title)
                  setIsEditing(true)
                }}
                title="Rename list"
                className="rounded p-1 text-[#5A6570] transition hover:bg-[#E5E0D8]/70 hover:text-[#182026]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleDeleteClick}
              title="Delete list"
              className="rounded p-1 text-[#5A6570] transition hover:bg-[#FCE8E3] hover:text-[#9E351B]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#F4C8BC] bg-[#FCE8E3] px-2.5 py-1.5 text-xs">
          <span className="font-medium text-[#9E351B]">
            Remove list &amp; {totalCount} card{totalCount === 1 ? '' : 's'}?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDeleteList(list.id)}
              className="rounded bg-[#D95D39] px-2 py-0.5 font-semibold text-white hover:bg-[#B84A2A]"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded px-1.5 py-0.5 text-[#5A6570] hover:text-[#182026]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function ListOverlay({ list, cards }) {
  return (
    <div className="flex max-h-[75vh] w-[272px] shrink-0 rotate-1 flex-col rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-2 shadow-xl">
      <div className="flex items-center justify-between px-1.5 pt-1 pb-2">
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-[#5A6570]" />
          <span className="text-sm font-semibold text-[#182026]">{list.title}</span>
          <span className="rounded-full bg-[#E5E0D8] px-2 py-0.5 text-[11px] font-semibold text-[#5A6570]">
            {cards.length}
          </span>
        </div>
      </div>
      <div className="space-y-2 overflow-hidden px-0.5 py-1 opacity-90">
        {cards.slice(0, 3).map((card) => (
          <div
            key={card.id}
            className="kanban-card-shadow rounded-lg bg-[#FFFFFF] p-2.5 text-xs font-semibold text-[#182026]"
          >
            {card.title}
          </div>
        ))}
        {cards.length > 3 && (
          <div className="text-center text-[11px] font-medium text-[#5A6570]">
            +{cards.length - 3} more cards
          </div>
        )}
      </div>
    </div>
  )
}

export default function ListColumn({
  list,
  visibleCards,
  totalCardsCount,
  isFiltered,
  canEditLists = true,
  canEditCards = true,
  onRenameList,
  onDeleteList,
  onAddCard,
  onOpenCard,
}) {
  const [isAddingCard, setIsAddingCard] = useState(false)
  const [newCardTitle, setNewCardTitle] = useState('')
  const [newCardPriority, setNewCardPriority] = useState('Medium')

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: list.id,
    disabled: !canEditLists,
    data: {
      type: 'list',
      listId: list.id,
    },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  function handleAddCardSubmit(e) {
    e.preventDefault()
    if (!canEditCards || !newCardTitle.trim()) return
    onAddCard(list.id, {
      title: newCardTitle,
      priority: newCardPriority,
    })
    setNewCardTitle('')
    setNewCardPriority('Medium')
    setIsAddingCard(false)
  }

  return (
    <section
      ref={setNodeRef}
      style={style}
      className={`flex max-h-full w-[272px] shrink-0 flex-col rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-2 shadow-sm transition ${
        isDragging ? 'border-dashed border-[#D95D39]/50 opacity-45' : ''
      }`}
    >
      <ColumnHeader
        list={list}
        totalCount={totalCardsCount}
        visibleCount={visibleCards.length}
        isFiltered={isFiltered}
        canEditLists={canEditLists}
        dragAttributes={attributes}
        dragListeners={listeners}
        onRenameList={onRenameList}
        onDeleteList={onDeleteList}
      />

      {/* Cards container */}
      <div className="atom-scrollbar flex-1 space-y-2 overflow-y-auto px-0.5 py-0.5">
        <SortableContext
          items={visibleCards.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {visibleCards.length > 0 ? (
            visibleCards.map((card) => (
              <CardItem
                key={card.id}
                card={card}
                listId={list.id}
                listTitle={list.title}
                canEditCards={canEditCards}
                onOpenCard={onOpenCard}
              />
            ))
          ) : (
            <div className="flex min-h-[68px] items-center justify-center rounded-lg border border-dashed border-[#D5CFC5] bg-[#ECE9E2]/60 px-3 text-center text-xs text-[#5A6570]">
              {isFiltered && totalCardsCount > 0
                ? 'No matching cards in this list'
                : canEditCards
                  ? 'Drop cards here'
                  : 'No cards'}
            </div>
          )}
        </SortableContext>
      </div>

      {/* Add Card footer */}
      {canEditCards && (
        <div className="pt-2">
          {isAddingCard ? (
            <form onSubmit={handleAddCardSubmit} className="space-y-2">
              <textarea
                autoFocus
                rows={2}
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleAddCardSubmit(e)
                  }
                  if (e.key === 'Escape') {
                    setIsAddingCard(false)
                  }
                }}
                placeholder="Enter a title for this card..."
                className="atom-input w-full resize-none rounded-lg p-2 text-sm placeholder:text-[#5A6570]"
              />
              <div className="flex items-center justify-between gap-2">
                <select
                  value={newCardPriority}
                  onChange={(e) => setNewCardPriority(e.target.value)}
                  aria-label="New card priority"
                  className="atom-input rounded-md px-2 py-1 text-xs text-[#182026]"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    className="rounded-md bg-[#D95D39] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
                  >
                    Add Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingCard(false)}
                    aria-label="Cancel adding card"
                    className="rounded-md p-1 text-[#5A6570] transition hover:bg-[#E5E0D8]/70 hover:text-[#182026]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingCard(true)}
              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#5A6570] transition hover:bg-[#E5E0D8]/70 hover:text-[#182026]"
            >
              <Plus className="h-4 w-4" />
              <span>Add a card</span>
            </button>
          )}
        </div>
      )}
    </section>
  )
}
