import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, Calendar, CheckCircle2, CheckSquare, GripHorizontal } from 'lucide-react'
import { getChecklistStats, isCardOverdue, isDoneListTitle } from '../utils/boardAnalytics'

const PRIORITY_STYLES = {
  Critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  High: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Medium: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  Low: 'border-slate-600/50 bg-slate-800 text-slate-300',
}

function CardContent({ card, listTitle }) {
  const overdue = isCardOverdue(card, listTitle)
  const doneColumn = isDoneListTitle(listTitle)
  const { total, completed } = getChecklistStats(card.checklist)
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0
  const priorityClass = PRIORITY_STYLES[card.priority] || PRIORITY_STYLES.Medium

  return (
    <div className="space-y-2.5">
      {/* Top row: priority & subtle drag cue */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${priorityClass}`}
        >
          {card.priority}
        </span>
        <GripHorizontal className="h-4 w-4 text-slate-600 opacity-0 transition group-hover:opacity-100" />
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium leading-snug text-slate-100">
        {card.title}
      </h4>

      {/* Domain tags */}
      {card.tags && card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {card.tags.map((tag) => (
            <span
              key={tag}
              className="rounded border border-slate-700/80 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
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
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] ${
                  overdue
                    ? 'border border-rose-500/40 bg-rose-500/15 font-semibold text-rose-300'
                    : doneColumn
                      ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'text-slate-400'
                }`}
              >
                {overdue ? (
                  <AlertTriangle className="h-3 w-3 text-rose-400" />
                ) : doneColumn ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Calendar className="h-3 w-3 text-slate-500" />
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
                  completed === total ? 'text-emerald-400' : 'text-slate-400'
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
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  completed === total ? 'bg-emerald-500' : 'bg-sky-500'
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
    <div className="w-[296px] rotate-2 cursor-grabbing rounded-xl border border-sky-400/70 bg-slate-900 p-3.5 shadow-2xl shadow-slate-950/90 ring-2 ring-sky-500/20">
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
      className={`group cursor-pointer select-none rounded-xl border p-3.5 transition ${
        isDragging
          ? 'border-dashed border-sky-500/60 bg-slate-900/40 opacity-40'
          : 'border-slate-800 bg-slate-900/95 shadow-sm hover:border-sky-500/50 hover:bg-slate-900'
      }`}
    >
      <CardContent card={card} listTitle={listTitle} />
    </div>
  )
}
