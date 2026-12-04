import { useState } from 'react'
import {
  Atom,
  ChevronDown,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
  Check,
} from 'lucide-react'
import { PRIORITY_OPTIONS } from '../data/seedBoards'

export default function TopBar({
  boards,
  activeBoard,
  syncStatus,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onDeleteBoard,
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  totalCardsCount,
  visibleCardsCount,
  onOpenSummary,
  onOpenJsonModal,
  onResetWorkspace,
}) {
  const [isCreatingBoard, setIsCreatingBoard] = useState(false)
  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [withStarterLists, setWithStarterLists] = useState(false)

  const [isRenamingBoard, setIsRenamingBoard] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false)

  const hasActiveFilters = searchQuery.trim() !== '' || priorityFilter !== 'All'

  function handleCreateSubmit(e) {
    e.preventDefault()
    if (!newBoardTitle.trim()) return
    onCreateBoard(newBoardTitle, { withStarterLists })
    setNewBoardTitle('')
    setWithStarterLists(false)
    setIsCreatingBoard(false)
  }

  function startRename() {
    setRenameValue(activeBoard.title)
    setIsRenamingBoard(true)
  }

  function submitRename(e) {
    e.preventDefault()
    if (renameValue.trim()) {
      onRenameBoard(activeBoard.id, renameValue)
    }
    setIsRenamingBoard(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/70 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Brand & Board Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white/85 text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_6px_rgba(0,0,0,0.04)]">
              <Atom className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight text-zinc-900">
                  AtomBoard
                </span>
                <span className="hidden rounded-md border border-black/[0.07] bg-black/[0.03] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500 sm:inline-block">
                  R&amp;D
                </span>
                {syncStatus === 'sqlite' && (
                  <span
                    title="Synced with FastAPI + SQLite backend"
                    className="hidden items-center gap-1 rounded-md border border-black/[0.07] bg-black/[0.03] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 md:inline-flex"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    SQLite
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden h-5 w-px bg-black/[0.08] sm:block" />

          {/* Board Switcher or Inline Rename */}
          {isRenamingBoard ? (
            <form onSubmit={submitRename} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsRenamingBoard(false)
                }}
                aria-label="Rename board"
                className="glass-input w-52 rounded-xl px-2.5 py-1.5 text-sm font-medium text-zinc-900"
              />
              <button
                type="submit"
                title="Save board name"
                className="rounded-xl bg-zinc-900 p-1.5 text-white shadow-sm transition hover:bg-zinc-800"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenamingBoard(false)}
                title="Cancel rename"
                className="rounded-xl border border-black/[0.08] bg-white/75 p-1.5 text-zinc-500 transition hover:bg-white hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="relative">
                <select
                  aria-label="Active board"
                  value={activeBoard.id}
                  onChange={(e) => onSelectBoard(e.target.value)}
                  className="glass-input appearance-none rounded-xl py-1.5 pl-3 pr-8 text-sm font-medium text-zinc-900 hover:border-black/20"
                >
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              </div>

              <button
                type="button"
                onClick={startRename}
                title="Rename active board"
                className="rounded-xl border border-black/[0.07] bg-white/65 p-1.5 text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:border-black/15 hover:bg-white hover:text-zinc-900"
              >
                <Pencil className="h-4 w-4" />
              </button>

              {boards.length > 1 && (
                confirmDeleteBoard ? (
                  <div className="flex items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2 py-1 text-xs backdrop-blur-md">
                    <span className="text-rose-700 font-medium">Delete board?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBoard(activeBoard.id)
                        setConfirmDeleteBoard(false)
                      }}
                      className="rounded-lg bg-rose-600 px-1.5 py-0.5 font-medium text-white hover:bg-rose-500"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBoard(false)}
                      className="rounded-lg px-1.5 py-0.5 text-zinc-600 hover:text-zinc-900"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteBoard(true)}
                    title="Delete active board"
                    className="rounded-xl border border-black/[0.07] bg-white/65 p-1.5 text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:border-rose-500/25 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setIsCreatingBoard((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white/75 px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] transition hover:border-black/15 hover:bg-white hover:text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Board</span>
              </button>
            </div>
          )}
        </div>

        {/* Center: Search & Priority Filter */}
        <div className="flex flex-1 flex-wrap items-center gap-2 lg:max-w-xl lg:justify-center">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, description, or tag..."
              aria-label="Search cards"
              className="glass-input w-full rounded-xl py-1.5 pl-9 pr-8 text-sm text-zinc-900 placeholder:text-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            className="glass-input rounded-xl px-2.5 py-1.5 text-sm text-zinc-800 hover:border-black/20"
          >
            <option value="All">All Priorities</option>
            {PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('')
                onPriorityFilterChange('All')
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-black/10 bg-zinc-900/[0.06] px-2.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-900/10"
            >
              <span>
                {visibleCardsCount}/{totalCardsCount}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Right: AI Summary, Export/Import, Reset */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white shadow-[0_2px_10px_rgba(24,24,27,0.18)] transition hover:bg-zinc-800"
          >
            <Sparkles className="h-4 w-4" />
            <span>Summarize Board</span>
          </button>

          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] transition hover:border-black/15 hover:bg-white hover:text-zinc-950"
          >
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            <span>Export / Import</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-xs backdrop-blur-md">
              <span className="font-medium text-rose-700">Clear workspace?</span>
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace()
                  setConfirmReset(false)
                }}
                className="rounded-lg bg-zinc-900 px-1.5 py-0.5 font-semibold text-white hover:bg-zinc-800"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg px-1.5 py-0.5 text-zinc-600 hover:text-zinc-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              title="Clear workspace and start with a fresh empty board"
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.07] bg-white/65 px-2.5 py-1.5 text-xs font-medium text-zinc-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:border-black/15 hover:bg-white hover:text-zinc-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Workspace</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline New Board Bar */}
      {isCreatingBoard && (
        <div className="border-t border-black/[0.06] bg-white/60 px-4 py-3 backdrop-blur-xl sm:px-6">
          <form
            onSubmit={handleCreateSubmit}
            className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-3"
          >
            <input
              type="text"
              autoFocus
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              placeholder="New board title (e.g., Propulsion Telemetry v2)..."
              className="glass-input min-w-[240px] max-w-md flex-1 rounded-xl px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
              <input
                type="checkbox"
                checked={withStarterLists}
                onChange={(e) => setWithStarterLists(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 bg-white accent-zinc-900"
              />
              <span>Pre-add default sprint columns (empty board when unchecked)</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                Create Board
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingBoard(false)}
                className="rounded-xl border border-black/[0.08] bg-white/75 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-white hover:text-zinc-900"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </header>
  )
}
