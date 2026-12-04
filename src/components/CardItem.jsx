import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, Calendar, CheckCircle2, CheckSquare, GripHorizontal } from 'lucide-react'
import { getChecklistStats, isCardOverdue, isDoneListTitle } from '../utils/boardAnalytics'

const PRIORITY_STYLES = {
  Critical: {
    badge: 'border-rose-500/20 bg-rose-500/[0.08] text-rose-700',
    dot: 'bg-rose-500',
  },
  High: {
    badge: 'border-amber-500/25 bg-amber-500/[0.08] text-amber-800',
    dot: 'bg-amber-500',
  },
  Medium: {
    badge: 'border-black/[0.08] bg-black/[0.04] text-zinc-700',
    dot: 'bg-zinc-600',
  },
  Low: {
    badge: 'border-black/[0.06] bg-black/[0.025] text-zinc-500',
    dot: 'bg-zinc-400',
  },
}

function CardContent({ card, listTitle }) {
  const overdue = isCardOverdue(card, listTitle)
  const doneColumn = isDoneListTitle(listTitle)
  const { total, completed } = getChecklistStats(card.checklist)
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0
  const priorityStyle = PRIORITY_STYLES[card.priority] || PRIORITY_STYLES.Medium

  return (
    <div className="space-y-2.5">
      {/* Top row: minimal priority pill & subtle drag cue */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide ${priorityStyle.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`} />
          {card.priority}
        </span>
        <GripHorizontal className="h-4 w-4 text-zinc-400 opacity-0 transition group-hover:opacity-100" />
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium leading-snug text-zinc-900">
        {card.title}
      </h4>

      {/* Domain tags */}
      {card.tags && card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {card.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-black/[0.06] bg-black/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer: due date & checklist progress */}
      {(card.dueDate || total > 0) && (
        <div className="space-y-1.5 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {card.dueDate ? (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
                  overdue
                    ? 'border border-rose-500/20 bg-rose-500/[0.08] font-medium text-rose-700'
                    : doneColumn
                      ? 'border border-emerald-600/20 bg-emerald-500/[0.08] text-emerald-700'
                      : 'text-zinc-500'
                }`}
              >
                {overdue ? (
                  <AlertTriangle className="h-3 w-3 text-rose-600" />
                ) : doneColumn ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Calendar className="h-3 w-3 text-zinc-400" />
                )}
                <span>{card.dueDate}</span>
                {overdue && <span className="ml-0.5 uppercase">Overdue</span>}
              </span>
            ) : (
              <span />
            )}

            {total > 0 && (
              <span
                className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                  completed === total ? 'text-emerald-600' : 'text-zinc-500'
                }`}
              >
                <CheckSquare className="h-3 w-3" />
                <span>
                  {completed}/{total}
                </span>
              </span>
            )}
          </div>

          {total > 0 && (
            <div className="h-1 w-full overflow-hidden rounded-full bg-black/[0.07]">
              <div
                className={`h-full transition-all duration-300 ${
                  completed === total ? 'bg-emerald-600' : 'bg-zinc-800'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function CardOverlay({ card, listTitle }) {
  return (
    <div className="glass-modal w-[296px] rotate-2 cursor-grabbing rounded-xl p-3.5">
      <CardContent card={card} listTitle={listTitle} />
    </div>
  )
}

export default function CardItem({ card, listId, listTitle, onOpenCard }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: 'card',
      listId,
      card,
    },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpenCard(card.id, listId)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpenCard(card.id, listId)
        }
      }}
      className={`group cursor-pointer select-none rounded-xl p-3.5 transition ${
        isDragging
          ? 'border border-dashed border-black/20 bg-white/40 opacity-45'
          : 'glass-card'
      }`}
    >
      <CardContent card={card} listTitle={listTitle} />
    </div>
  )
}
