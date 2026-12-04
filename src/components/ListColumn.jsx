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
    <div className="border-b border-white/[0.07] px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            {...dragAttributes}
            {...dragListeners}
            aria-label={`Drag list ${list.title}`}
            className="cursor-grab rounded-lg p-1 text-zinc-500 transition hover:bg-white/[0.07] hover:text-zinc-200 active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {isEditing ? (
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
                className="glass-input w-full rounded-lg px-2 py-0.5 text-sm font-semibold text-zinc-100"
              />
            </form>
          ) : (
            <button
              type="button"
              onDoubleClick={() => {
                setTitleInput(list.title)
                setIsEditing(true)
              }}
              title="Double-click to rename"
              className="truncate text-left text-sm font-semibold tracking-tight text-zinc-100 transition hover:text-white"
            >
              {list.title}
            </button>
          )}

          <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-400">
            {isFiltered ? `${visibleCount}/${totalCount}` : totalCount}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setTitleInput(list.title)
                setIsEditing(true)
              }}
              title="Rename list"
              className="rounded-lg p-1 text-zinc-500 transition hover:bg-white/[0.07] hover:text-zinc-200"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleDeleteClick}
            title="Delete list"
            className="rounded-lg p-1 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5 text-xs">
          <span className="text-rose-200">
            Remove list &amp; {totalCount} card{totalCount === 1 ? '' : 's'}?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDeleteList(list.id)}
              className="rounded-lg bg-rose-500/85 px-2 py-0.5 font-semibold text-white hover:bg-rose-500"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg px-1.5 py-0.5 text-zinc-300 hover:text-white"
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
    <div className="glass-modal flex max-h-[75vh] w-[320px] shrink-0 rotate-1 flex-col rounded-2xl border-white/25">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-zinc-300" />
          <span className="text-sm font-semibold text-zinc-100">{list.title}</span>
          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-zinc-400">
            {cards.length}
          </span>
        </div>
      </div>
      <div className="space-y-2.5 overflow-hidden p-3 opacity-85">
        {cards.slice(0, 3).map((card) => (
          <div
            key={card.id}
            className="glass-card rounded-xl p-3 text-xs font-medium text-zinc-200"
          >
            {card.title}
          </div>
        ))}
        {cards.length > 3 && (
          <div className="text-center font-mono text-[11px] text-zinc-400">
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
    if (!newCardTitle.trim()) return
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
      className={`glass-panel flex max-h-full w-[320px] shrink-0 flex-col rounded-2xl transition ${
        isDragging ? 'border-dashed border-white/30 opacity-40' : ''
      }`}
    >
      <ColumnHeader
        list={list}
        totalCount={totalCardsCount}
        visibleCount={visibleCards.length}
        isFiltered={isFiltered}
        dragAttributes={attributes}
        dragListeners={listeners}
        onRenameList={onRenameList}
        onDeleteList={onDeleteList}
      />

      {/* Cards container */}
      <div className="atom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-2.5">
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
                onOpenCard={onOpenCard}
              />
            ))
          ) : (
            <div className="flex min-h-[76px] items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-black/20 px-3 text-center text-xs text-zinc-500">
              {isFiltered && totalCardsCount > 0
                ? 'No matching cards in this list'
                : 'Drop cards here'}
            </div>
          )}
        </SortableContext>
      </div>

      {/* Add Card footer */}
      <div className="border-t border-white/[0.06] p-2.5">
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
              placeholder="Enter engineering task title..."
              className="glass-input w-full resize-none rounded-xl p-2 text-sm text-zinc-100 placeholder:text-zinc-500"
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={newCardPriority}
                onChange={(e) => setNewCardPriority(e.target.value)}
                aria-label="New card priority"
                className="glass-input rounded-xl px-2 py-1 text-xs text-zinc-200"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="rounded-xl bg-white/90 px-3 py-1 text-xs font-semibold text-zinc-950 transition hover:bg-white"
                >
                  Add Card
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCard(false)}
                  aria-label="Cancel adding card"
                  className="rounded-xl p-1 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-200"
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
            className="flex w-full items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <Plus className="h-4 w-4" />
            <span>Add card</span>
          </button>
        )}
      </div>
    </section>
  )
}
