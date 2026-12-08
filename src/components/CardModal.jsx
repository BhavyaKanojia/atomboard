import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  CheckSquare,
  Lock,
  Plus,
  Square,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { DEFAULT_DOMAIN_TAGS, PRIORITY_OPTIONS } from '../data/seedBoards'
import { getChecklistStats, isCardOverdue } from '../utils/boardAnalytics'

export default function CardModal({
  card,
  listId,
  boardLists,
  permissions,
  onClose,
  onSave,
  onDelete,
  onMoveToList,
}) {
  const canEdit = permissions ? permissions.canEditCards : true
  const [title, setTitle] = useState(card.title)
  const [description, setDescription] = useState(card.description || '')
  const [priority, setPriority] = useState(card.priority || 'Medium')
  const [tags, setTags] = useState(card.tags || [])
  const [customTag, setCustomTag] = useState('')
  const [dueDate, setDueDate] = useState(card.dueDate || '')
  const [checklist, setChecklist] = useState(card.checklist || [])
  const [newSubtask, setNewSubtask] = useState('')
  const [targetListId, setTargetListId] = useState(listId)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const currentList = boardLists.find((l) => l.id === targetListId)
  const overdue = isCardOverdue({ dueDate }, currentList?.title || '')
  const { total, completed } = getChecklistStats(checklist)

  function toggleTag(tagName) {
    if (!canEdit) return
    setTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((t) => t !== tagName)
        : [...prev, tagName]
    )
  }

  function handleAddCustomTag(e) {
    e.preventDefault()
    if (!canEdit) return
    const clean = customTag.trim()
    if (!clean) return
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean])
    }
    setCustomTag('')
  }

  function handleToggleSubtask(subtaskId) {
    if (!canEdit) return
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === subtaskId ? { ...item, done: !item.done } : item
      )
    )
  }

  function handleAddSubtask(e) {
    e.preventDefault()
    if (!canEdit) return
    const clean = newSubtask.trim()
    if (!clean) return
    setChecklist((prev) => [
      ...prev,
      {
        id: `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        text: clean,
        done: false,
      },
    ])
    setNewSubtask('')
  }

  function handleRemoveSubtask(subtaskId) {
    if (!canEdit) return
    setChecklist((prev) => prev.filter((item) => item.id !== subtaskId))
  }

  function handleSave(e) {
    e.preventDefault()
    if (!canEdit || !title.trim()) return

    onSave(card.id, {
      title: title.trim(),
      description: description.trim(),
      priority,
      tags,
      dueDate,
      checklist,
    })

    if (targetListId && targetListId !== listId) {
      onMoveToList(card.id, listId, targetListId)
    }

    onClose()
  }

  const availableTagChoices = Array.from(
    new Set([...DEFAULT_DOMAIN_TAGS, ...tags])
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182026]/45 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        className="atom-scrollbar max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] shadow-2xl"
      >
        <form onSubmit={handleSave} className="divide-y divide-[#E5E0D8]">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 bg-[#FAF8F5] p-5">
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="card-modal-title"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]"
                >
                  Task Title
                </label>
                {!canEdit && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#CBDCE5] bg-[#E6EEF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#264653]">
                    <Lock className="h-3 w-3" /> Read-only (Viewer)
                  </span>
                )}
              </div>
              <input
                id="card-modal-title"
                type="text"
                required
                readOnly={!canEdit}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="atom-input w-full rounded-lg px-3 py-2 text-base font-bold text-[#182026] read-only:bg-[#F4F2EE]"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card details"
              className="rounded-lg p-1.5 text-[#5A6570] transition hover:bg-[#E5E0D8]/60 hover:text-[#182026]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-5 p-5">
            {/* Column, Priority, Due Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  List Column
                </label>
                <select
                  disabled={!canEdit}
                  value={targetListId}
                  onChange={(e) => setTargetListId(e.target.value)}
                  className="atom-input w-full rounded-lg px-3 py-2 text-sm text-[#182026] disabled:bg-[#F4F2EE] disabled:opacity-80"
                >
                  {boardLists.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Priority
                </label>
                <select
                  disabled={!canEdit}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="atom-input w-full rounded-lg px-3 py-2 text-sm text-[#182026] disabled:bg-[#F4F2EE] disabled:opacity-80"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Due Date
                  </span>
                  {overdue && (
                    <span className="inline-flex items-center gap-0.5 text-[#9E351B]">
                      <AlertTriangle className="h-3 w-3" /> Overdue
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    disabled={!canEdit}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`atom-input w-full rounded-lg px-2.5 py-2 text-sm text-[#182026] disabled:bg-[#F4F2EE] disabled:opacity-80 ${
                      overdue ? 'border-[#F4C8BC] bg-[#FCE8E3]/40' : ''
                    }`}
                  />
                  {canEdit && dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      title="Clear due date"
                      className="rounded-lg border border-[#E5E0D8] bg-[#F4F2EE] p-2 text-[#5A6570] transition hover:bg-[#EAE6DF] hover:text-[#182026]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                Engineering Notes &amp; Acceptance Criteria
              </label>
              <textarea
                rows={4}
                readOnly={!canEdit}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  canEdit
                    ? 'Add architecture context, test criteria, or hardware bench specs...'
                    : 'No description provided.'
                }
                className="atom-input w-full rounded-lg p-3 text-sm leading-relaxed text-[#182026] placeholder:text-[#5A6570]/70 read-only:bg-[#F4F2EE]"
              />
            </div>

            {/* Domain Tags */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                <Tag className="h-3 w-3" /> Domain Tags
              </label>
              <div className="flex flex-wrap gap-1.5">
                {availableTagChoices.map((tagName) => {
                  const selected = tags.includes(tagName)
                  return (
                    <button
                      key={tagName}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleTag(tagName)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition disabled:cursor-default ${
                        selected
                          ? 'border-[#D95D39] bg-[#FDF3EE] text-[#B84A2A]'
                          : 'border-[#E5E0D8] bg-[#F4F2EE] text-[#5A6570] hover:border-[#D5CFC5] hover:text-[#182026]'
                      }`}
                    >
                      {tagName}
                    </button>
                  )
                })}
              </div>
              {canEdit && (
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleAddCustomTag(e)
                      }
                    }}
                    placeholder="Add custom tag..."
                    className="atom-input w-48 rounded-md px-2.5 py-1 text-xs placeholder:text-[#5A6570]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="rounded-md border border-[#E5E0D8] bg-[#F4F2EE] px-2.5 py-1 text-xs font-semibold text-[#182026] transition hover:bg-[#EAE6DF]"
                  >
                    Add Tag
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Checklist */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  <CheckSquare className="h-3.5 w-3.5" /> Checklist / Subtasks
                </span>
                {total > 0 && (
                  <span className="text-xs font-medium text-[#5A6570]">
                    {completed}/{total} completed
                  </span>
                )}
              </div>

              {total > 0 && (
                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      completed === total ? 'bg-[#2D6A4F]' : 'bg-[#D95D39]'
                    }`}
                    style={{ width: `${Math.round((completed / total) * 100)}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  >
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleToggleSubtask(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left text-sm disabled:cursor-default"
                    >
                      {item.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[#5A6570]" />
                      )}
                      <span
                        className={
                          item.done
                            ? 'text-[#5A6570] line-through'
                            : 'text-[#182026]'
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSubtask(item.id)}
                        aria-label={`Delete subtask ${item.text}`}
                        className="rounded p-1 text-[#5A6570] transition hover:bg-[#FCE8E3] hover:text-[#9E351B]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {canEdit && (
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleAddSubtask(e)
                      }
                    }}
                    placeholder="Add a subtask..."
                    className="atom-input flex-1 rounded-md px-3 py-1.5 text-sm placeholder:text-[#5A6570]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E0D8] bg-[#F4F2EE] px-3 py-1.5 text-xs font-semibold text-[#182026] transition hover:bg-[#EAE6DF]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4F2EE] px-5 py-3.5">
            {canEdit ? (
              confirmDelete ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#F4C8BC] bg-[#FCE8E3] px-3 py-1.5 text-xs">
                  <span className="font-medium text-[#9E351B]">Delete this card permanently?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(listId, card.id)
                      onClose()
                    }}
                    className="rounded bg-[#D95D39] px-2.5 py-1 font-semibold text-white hover:bg-[#B84A2A]"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded px-2 py-1 text-[#5A6570] hover:text-[#182026]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#F4C8BC] bg-[#FCE8E3] px-3 py-2 text-xs font-semibold text-[#9E351B] transition hover:bg-[#F7D7CE]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Card</span>
                </button>
              )
            ) : (
              <span className="text-xs font-medium text-[#5A6570]">
                Switch to Member or Owner to edit this card.
              </span>
            )}

            <div className="flex items-center gap-2">
              {canEdit ? (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#5A6570] transition hover:bg-[#FAF8F5] hover:text-[#182026]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-[#D95D39] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#B84A2A]"
                  >
                    Save Changes
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md bg-[#D95D39] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#B84A2A]"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
