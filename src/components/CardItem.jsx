import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, Calendar, CheckCircle2, CheckSquare, GripHorizontal } from 'lucide-react'
import { getChecklistStats, isCardOverdue, isDoneListTitle } from '../utils/boardAnalytics'

const PRIORITY_STYLES = {
  Critical: {
    badge: 'border-rose-400/25 bg-rose-400/[0.08] text-rose-200/90',
    dot: 'bg-rose-400',
  },
  High: {
    badge: 'border-amber-300/20 bg-amber-300/[0.07] text-amber-200/90',
    dot: 'bg-amber-300',
  },
  Medium: {
    badge: 'border-white/15 bg-white/[0.06] text-zinc-200',
    dot: 'bg-zinc-200',
  },
  Low: {
    badge: 'border-white/[0.08] bg-white/[0.03] text-zinc-400',
    dot: 'bg-zinc-500',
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
        <GripHorizontal className="h-4 w-4 text-zinc-500 opacity-0 transition group-hover:opacity-100" />
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium leading-snug text-zinc-100">
        {card.title}
      </h4>

      {/* Domain tags */}
      {card.tags && card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {card.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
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
                    ? 'border border-rose-400/25 bg-rose-400/10 font-medium text-rose-200'
                    : doneColumn
                      ? 'border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200/90'
                      : 'text-zinc-400'
                }`}
              >
                {overdue ? (
                  <AlertTriangle className="h-3 w-3 text-rose-300" />
                ) : doneColumn ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Calendar className="h-3 w-3 text-zinc-500" />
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
                  completed === total ? 'text-emerald-300' : 'text-zinc-400'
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
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`h-full transition-all duration-300 ${
                  completed === total ? 'bg-emerald-300/80' : 'bg-white/75'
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
    <div className="glass-modal w-[296px] rotate-2 cursor-grabbing rounded-xl border-white/25 p-3.5">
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
          ? 'border border-dashed border-white/25 bg-white/[0.03] opacity-40'
          : 'glass-card'
      }`}
    >
      <CardContent card={card} listTitle={listTitle} />
    </div>
  )
}
