import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  CheckSquare,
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
  onClose,
  onSave,
  onDelete,
  onMoveToList,
}) {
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
    setTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((t) => t !== tagName)
        : [...prev, tagName]
    )
  }

  function handleAddCustomTag(e) {
    e.preventDefault()
    const clean = customTag.trim()
    if (!clean) return
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean])
    }
    setCustomTag('')
  }

  function handleToggleSubtask(subtaskId) {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === subtaskId ? { ...item, done: !item.done } : item
      )
    )
  }

  function handleAddSubtask(e) {
    e.preventDefault()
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
    setChecklist((prev) => prev.filter((item) => item.id !== subtaskId))
  }

  function handleSave(e) {
    e.preventDefault()
    if (!title.trim()) return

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/20 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        className="glass-modal atom-scrollbar max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl"
      >
        <form onSubmit={handleSave} className="divide-y divide-black/[0.06]">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 p-5">
            <div className="flex-1 space-y-2">
              <label
                htmlFor="card-modal-title"
                className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500"
              >
                Task Title
              </label>
              <input
                id="card-modal-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-base font-semibold text-zinc-900"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card details"
              className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-black/5 hover:text-zinc-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-5 p-5">
            {/* Column, Priority, Due Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  List Column
                </label>
                <select
                  value={targetListId}
                  onChange={(e) => setTargetListId(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm text-zinc-900"
                >
                  {boardLists.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm text-zinc-900"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Due Date
                  </span>
                  {overdue && (
                    <span className="inline-flex items-center gap-0.5 text-rose-600">
                      <AlertTriangle className="h-3 w-3" /> Overdue
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`glass-input w-full rounded-xl px-2.5 py-2 text-sm text-zinc-900 ${
                      overdue ? 'border-rose-500/40 focus:border-rose-500' : ''
                    }`}
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      title="Clear due date"
                      className="rounded-xl border border-black/[0.08] bg-white/70 p-2 text-zinc-500 transition hover:bg-white hover:text-zinc-900"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Engineering Notes &amp; Acceptance Criteria
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add architecture context, test criteria, or hardware bench specs..."
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400"
              />
            </div>

            {/* Domain Tags */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <Tag className="h-3 w-3" /> Domain Tags
              </label>
              <div className="flex flex-wrap gap-1.5">
                {availableTagChoices.map((tagName) => {
                  const selected = tags.includes(tagName)
                  return (
                    <button
                      key={tagName}
                      type="button"
                      onClick={() => toggleTag(tagName)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                        selected
                          ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm'
                          : 'border-black/[0.08] bg-white/60 text-zinc-600 hover:border-black/20 hover:bg-white hover:text-zinc-900'
                      }`}
                    >
                      {tagName}
                    </button>
                  )
                })}
              </div>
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
                  className="glass-input w-48 rounded-xl px-2.5 py-1 text-xs text-zinc-900 placeholder:text-zinc-400"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="rounded-xl border border-black/[0.08] bg-white/75 px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
                >
                  Add Tag
                </button>
              </div>
            </div>

            {/* Interactive Checklist */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  <CheckSquare className="h-3.5 w-3.5" /> Checklist / Subtasks
                </span>
                {total > 0 && (
                  <span className="font-mono text-xs text-zinc-500">
                    {completed}/{total} completed
                  </span>
                )}
              </div>

              {total > 0 && (
                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      completed === total ? 'bg-emerald-600' : 'bg-zinc-800'
                    }`}
                    style={{ width: `${Math.round((completed / total) * 100)}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-white/60 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left text-sm"
                    >
                      {item.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                      <span
                        className={
                          item.done
                            ? 'text-zinc-400 line-through'
                            : 'text-zinc-800'
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(item.id)}
                      aria-label={`Delete subtask ${item.text}`}
                      className="rounded-lg p-1 text-zinc-400 transition hover:bg-black/5 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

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
                  className="glass-input flex-1 rounded-xl px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white/75 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-black/[0.025] px-5 py-4">
            {confirmDelete ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs">
                <span className="font-medium text-rose-700">Delete this card permanently?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(listId, card.id)
                    onClose()
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg px-2 py-1 text-zinc-600 hover:text-zinc-900"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-500/12"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Card</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-black/[0.08] bg-white/75 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
