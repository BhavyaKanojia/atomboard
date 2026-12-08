import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, CheckCircle2, CheckSquare, Clock, GripHorizontal } from 'lucide-react'
import { getChecklistStats, isCardOverdue, isDoneListTitle } from '../utils/boardAnalytics'

const PRIORITY_STYLES = {
  Critical: 'border-[#F4C8BC] bg-[#FCE8E3] text-[#9E351B]',
  High: 'border-[#EFE0B9] bg-[#FBF0D9] text-[#7A5112]',
  Medium: 'border-[#CBDCE5] bg-[#E6EEF3] text-[#264653]',
  Low: 'border-[#C5DEC9] bg-[#E3EFE6] text-[#1F4E37]',
}

const TAG_PALETTE = [
  'border-[#C5DEC9] bg-[#E3EFE6] text-[#1F4E37]', // Sage green
  'border-[#EFE0B9] bg-[#FBF0D9] text-[#7A5112]', // Amber ochre
  'border-[#DFCCE8] bg-[#EFE7F5] text-[#55326B]', // Plum
  'border-[#CBDCE5] bg-[#E6EEF3] text-[#264653]', // Slate blue
  'border-[#F4C8BC] bg-[#FCE8E3] text-[#9E351B]', // Terracotta red
]

function getTagClass(tag) {
  const lower = tag.toLowerCase()
  if (lower.includes('bug')) return TAG_PALETTE[4]
  if (lower.includes('calibrat') || lower.includes('design')) return TAG_PALETTE[1]
  if (lower.includes('firmware') || lower.includes('front')) return TAG_PALETTE[0]
  if (lower.includes('telemetr') || lower.includes('ai')) return TAG_PALETTE[2]
  if (lower.includes('sim') || lower.includes('control')) return TAG_PALETTE[3]

  let hash = 0
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) >>> 0
  }
  return TAG_PALETTE[hash % TAG_PALETTE.length]
}

function CardContent({ card, listTitle, canEditCards = true }) {
  const overdue = isCardOverdue(card, listTitle)
  const doneColumn = isDoneListTitle(listTitle)
  const { total, completed } = getChecklistStats(card.checklist)
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0
  const priorityClass = PRIORITY_STYLES[card.priority] || PRIORITY_STYLES.Medium

  return (
    <div className="space-y-2">
      {/* Top row: refined category & priority pills + subtle drag cue */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          <span
            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${priorityClass}`}
          >
            {card.priority}
          </span>
          {card.tags &&
            card.tags.map((tag) => (
              <span
                key={tag}
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${getTagClass(tag)}`}
              >
                {tag}
              </span>
            ))}
        </div>
        {canEditCards && (
          <GripHorizontal className="h-4 w-4 shrink-0 text-[#5A6570]/60 opacity-0 transition group-hover:opacity-100" />
        )}
      </div>

      {/* Title */}
      <h4 className="text-sm font-semibold leading-snug text-[#182026]">
        {card.title}
      </h4>

      {/* Footer: due date & checklist progress */}
      {(card.dueDate || total > 0) && (
        <div className="space-y-1.5 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6570]">
            {card.dueDate ? (
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                  overdue
                    ? 'bg-[#FCE8E3] font-semibold text-[#9E351B]'
                    : doneColumn
                      ? 'bg-[#E3EFE6] font-medium text-[#1F4E37]'
                      : 'bg-[#F4F2EE] text-[#5A6570]'
                }`}
              >
                {overdue ? (
                  <AlertTriangle className="h-3 w-3 text-[#9E351B]" />
                ) : doneColumn ? (
                  <CheckCircle2 className="h-3 w-3 text-[#1F4E37]" />
                ) : (
                  <Clock className="h-3 w-3 text-[#5A6570]" />
                )}
                <span>{card.dueDate}</span>
                {overdue && <span className="ml-0.5 uppercase">Overdue</span>}
              </span>
            ) : (
              <span />
            )}

            {total > 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                  completed === total ? 'text-[#1F4E37]' : 'text-[#5A6570]'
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
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
              <div
                className={`h-full transition-all duration-300 ${
                  completed === total ? 'bg-[#2D6A4F]' : 'bg-[#D95D39]'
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

export function CardOverlay({ card, listTitle, canEditCards = true }) {
  return (
    <div className="kanban-card-shadow w-[256px] rotate-2 cursor-grabbing rounded-lg border border-[#D95D39]/40 bg-[#FFFFFF] p-3">
      <CardContent card={card} listTitle={listTitle} canEditCards={canEditCards} />
    </div>
  )
}

export default function CardItem({ card, listId, listTitle, canEditCards = true, onOpenCard }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: !canEditCards,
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
      className={`group cursor-pointer select-none rounded-lg p-3 transition ${
        isDragging
          ? 'border border-dashed border-[#D95D39]/50 bg-[#FFFFFF]/60 opacity-45'
          : 'kanban-card-shadow border border-transparent bg-[#FFFFFF] hover:border-[#D95D39]/25 hover:bg-[#FAF9F6]'
      }`}
    >
      <CardContent card={card} listTitle={listTitle} canEditCards={canEditCards} />
    </div>
  )
}
