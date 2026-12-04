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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        className="atom-scrollbar max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
      >
        <form onSubmit={handleSave} className="divide-y divide-slate-800">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 p-5">
            <div className="flex-1 space-y-2">
              <label
                htmlFor="card-modal-title"
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-400"
              >
                Task Title
              </label>
              <input
                id="card-modal-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-base font-semibold text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-5 p-5">
            {/* Column, Priority, Due Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  List Column
                </label>
                <select
                  value={targetListId}
                  onChange={(e) => setTargetListId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  {boardLists.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Due Date
                  </span>
                  {overdue && (
                    <span className="inline-flex items-center gap-0.5 text-rose-400">
                      <AlertTriangle className="h-3 w-3" /> Overdue
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`w-full rounded-lg border bg-slate-950 px-2.5 py-2 text-sm text-slate-100 focus:outline-none ${
                      overdue
                        ? 'border-rose-500/60 focus:border-rose-400'
                        : 'border-slate-700 focus:border-sky-500'
                    }`}
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      title="Clear due date"
                      className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Engineering Notes &amp; Acceptance Criteria
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add architecture context, test criteria, or hardware bench specs..."
                className="w-full rounded-lg border border-slate-700/80 bg-slate-950 p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {/* Domain Tags */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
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
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                        selected
                          ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600 hover:text-slate-200'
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
                  className="w-48 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  Add Tag
                </button>
              </div>
            </div>

            {/* Interactive Checklist */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  <CheckSquare className="h-3.5 w-3.5" /> Checklist / Subtasks
                </span>
                {total > 0 && (
                  <span className="font-mono text-xs text-slate-400">
                    {completed}/{total} completed
                  </span>
                )}
              </div>

              {total > 0 && (
                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      completed === total ? 'bg-emerald-500' : 'bg-sky-500'
                    }`}
                    style={{ width: `${Math.round((completed / total) * 100)}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left text-sm"
                    >
                      {item.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span
                        className={
                          item.done
                            ? 'text-slate-500 line-through'
                            : 'text-slate-200'
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(item.id)}
                      aria-label={`Delete subtask ${item.text}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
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
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 px-5 py-4">
            {confirmDelete ? (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-1.5 text-xs">
                <span className="text-rose-200">Delete this card permanently?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(listId, card.id)
                    onClose()
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded px-2 py-1 text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Card</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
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
