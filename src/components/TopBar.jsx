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
  onResetDemoData,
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
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Brand & Board Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 shadow-inner">
              <Atom className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-100">
                  AtomBoard
                </span>
                <span className="hidden rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:inline-block">
                  R&amp;D
                </span>
                {syncStatus === 'sqlite' && (
                  <span
                    title="Synced with FastAPI + SQLite backend"
                    className="hidden rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300 md:inline-block"
                  >
                    SQLite
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden h-6 w-px bg-slate-800 sm:block" />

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
                className="w-52 rounded-lg border border-sky-500 bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-100 outline-none"
              />
              <button
                type="submit"
                title="Save board name"
                className="rounded-lg bg-sky-600 p-1.5 text-white hover:bg-sky-500"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenamingBoard(false)}
                title="Cancel rename"
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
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
                  className="appearance-none rounded-lg border border-slate-700/80 bg-slate-900 py-1.5 pl-3 pr-8 text-sm font-medium text-slate-100 transition hover:border-slate-600 focus:border-sky-500 focus:outline-none"
                >
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>

              <button
                type="button"
                onClick={startRename}
                title="Rename active board"
                className="rounded-lg border border-slate-800 bg-slate-900/70 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" />
              </button>

              {boards.length > 1 && (
                confirmDeleteBoard ? (
                  <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/50 px-2 py-1 text-xs">
                    <span className="text-rose-200">Delete board?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBoard(activeBoard.id)
                        setConfirmDeleteBoard(false)
                      }}
                      className="rounded bg-rose-600 px-1.5 py-0.5 font-medium text-white hover:bg-rose-500"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBoard(false)}
                      className="rounded px-1.5 py-0.5 text-slate-300 hover:text-white"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteBoard(true)}
                    title="Delete active board"
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setIsCreatingBoard((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-sky-300"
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
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, description, or tag..."
              aria-label="Search cards"
              className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-sm text-slate-200 focus:border-sky-500 focus:outline-none"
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
              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm shadow-sky-500/20 transition hover:from-sky-400 hover:to-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            <span>Summarize Board</span>
          </button>

          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Export / Import</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-950/50 px-2.5 py-1 text-xs">
              <span className="text-amber-200">Reset demo?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData()
                  setConfirmReset(false)
                }}
                className="rounded bg-amber-500 px-1.5 py-0.5 font-semibold text-slate-950 hover:bg-amber-400"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-1.5 py-0.5 text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              title="Reset workspace back to seeded demo boards"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline New Board Bar */}
      {isCreatingBoard && (
        <div className="border-t border-slate-800/80 bg-slate-900/90 px-4 py-3 sm:px-6">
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
              className="min-w-[240px] flex-1 max-w-md rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={withStarterLists}
                onChange={(e) => setWithStarterLists(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-sky-500 focus:ring-sky-500"
              />
              <span>Pre-add default sprint columns (empty board when unchecked)</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Create Board
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingBoard(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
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
