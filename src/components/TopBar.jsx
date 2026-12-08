import { useState } from 'react'
import {
  Atom,
  ChevronDown,
  Download,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  X,
  Check,
} from 'lucide-react'
import { PRIORITY_OPTIONS } from '../data/seedBoards'
import { ROLE_META, ROLES } from '../utils/permissions'

export default function TopBar({
  boards,
  activeBoard,
  activeRole = 'owner',
  permissions,
  onChangeRole,
  syncStatus,
  activeView = 'board',
  onChangeView,
  isCreatingBoard: controlledCreating,
  onSetIsCreatingBoard,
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
  const [localCreatingBoard, setLocalCreatingBoard] = useState(false)
  const isCreatingBoard =
    typeof controlledCreating === 'boolean' ? controlledCreating : localCreatingBoard
  const setIsCreatingBoard = onSetIsCreatingBoard || setLocalCreatingBoard

  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [withStarterLists, setWithStarterLists] = useState(true)

  const [isRenamingBoard, setIsRenamingBoard] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false)

  const canManageBoards = permissions ? permissions.canManageBoards : true
  const canClearWorkspace = permissions ? permissions.canClearWorkspace : true
  const roleMeta = ROLE_META[activeRole] || ROLE_META.owner

  const hasActiveFilters = searchQuery.trim() !== '' || priorityFilter !== 'All'

  function handleCreateSubmit(e) {
    e.preventDefault()
    if (!canManageBoards || !newBoardTitle.trim()) return
    onCreateBoard(newBoardTitle, { withStarterLists })
    setNewBoardTitle('')
    setWithStarterLists(true)
    setIsCreatingBoard(false)
    if (onChangeView) onChangeView('board')
  }

  function startRename() {
    if (!canManageBoards) return
    setRenameValue(activeBoard.title)
    setIsRenamingBoard(true)
  }

  function submitRename(e) {
    e.preventDefault()
    if (canManageBoards && renameValue.trim()) {
      onRenameBoard(activeBoard.id, renameValue)
    }
    setIsRenamingBoard(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E0D8] bg-[#FFFFFF]">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2">
        {/* Left: Workspace toggle, Brand, Board switcher, Terracotta Create CTA */}
        <div className="flex flex-wrap items-center gap-2">
          {onChangeView && (
            <button
              type="button"
              onClick={() => onChangeView(activeView === 'dashboard' ? 'board' : 'dashboard')}
              title={activeView === 'dashboard' ? 'Back to active board' : 'View all boards & members'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                activeView === 'dashboard'
                  ? 'bg-[#FDF3EE] text-[#D95D39]'
                  : 'text-[#5A6570] hover:bg-[#F4F2EE] hover:text-[#182026]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Boards</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeView && onChangeView('dashboard')}
            className="flex items-center gap-2 pr-1 text-left focus:outline-none"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#D95D39] text-white shadow-xs">
              <Atom className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#182026]">
              AtomBoard
            </span>
          </button>

          {syncStatus === 'sqlite' && (
            <span
              title="Synced with FastAPI + SQLite backend"
              className="hidden items-center gap-1 rounded-full border border-[#C5DEC9] bg-[#E3EFE6] px-2 py-0.5 text-[11px] font-semibold text-[#1F4E37] md:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2D6A4F]" />
              SQLite
            </span>
          )}

          <div className="hidden h-5 w-px bg-[#E5E0D8] sm:block" />

          {/* Board Switcher or Inline Rename */}
          {activeBoard && (
            isRenamingBoard && canManageBoards ? (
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
                  className="atom-input w-48 rounded-md px-2.5 py-1 text-sm font-medium"
                />
                <button
                  type="submit"
                  title="Save board name"
                  className="rounded-md bg-[#D95D39] p-1.5 text-white transition hover:bg-[#B84A2A]"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsRenamingBoard(false)}
                  title="Cancel rename"
                  className="rounded-md border border-[#E5E0D8] bg-[#F4F2EE] p-1.5 text-[#5A6570] transition hover:text-[#182026]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1">
                <div className="relative">
                  <select
                    aria-label="Active board"
                    value={activeBoard.id}
                    onChange={(e) => {
                      onSelectBoard(e.target.value)
                      if (onChangeView) onChangeView('board')
                    }}
                    className="atom-input appearance-none rounded-md bg-[#F4F2EE] py-1 pl-2.5 pr-7 text-sm font-medium text-[#182026] hover:bg-[#ECE8E1]"
                  >
                    {boards.map((board) => (
                      <option key={board.id} value={board.id}>
                        {board.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6570]" />
                </div>

                {canManageBoards && (
                  <button
                    type="button"
                    onClick={startRename}
                    title="Rename active board"
                    className="rounded-md p-1.5 text-[#5A6570] transition hover:bg-[#F4F2EE] hover:text-[#182026]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}

                {canManageBoards && boards.length > 1 && (
                  confirmDeleteBoard ? (
                    <div className="flex items-center gap-1 rounded-md border border-[#F4C8BC] bg-[#FCE8E3] px-2 py-1 text-xs">
                      <span className="font-medium text-[#9E351B]">Delete board?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteBoard(activeBoard.id)
                          setConfirmDeleteBoard(false)
                        }}
                        className="rounded bg-[#D95D39] px-1.5 py-0.5 font-semibold text-white hover:bg-[#B84A2A]"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBoard(false)}
                        className="rounded px-1.5 py-0.5 text-[#5A6570] hover:text-[#182026]"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBoard(true)}
                      title="Delete active board"
                      className="rounded-md p-1.5 text-[#5A6570] transition hover:bg-[#FCE8E3] hover:text-[#9E351B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )
                )}
              </div>
            )
          )}

          {/* Primary Terracotta Create CTA (Owner only) */}
          {canManageBoards && (
            <button
              type="button"
              onClick={() => setIsCreatingBoard((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md bg-[#D95D39] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#B84A2A]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
          )}
        </div>

        {/* Center/Right: Search, Priority Filter, AI Summary, Export/Import, Clear, Role Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] sm:w-52 lg:w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6570]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search cards or tags..."
              aria-label="Search cards"
              className="atom-input w-full rounded-md bg-[#F4F2EE] py-1 pl-8 pr-7 text-sm placeholder:text-[#5A6570] focus:bg-[#FFFFFF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5A6570] hover:text-[#182026]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            className="atom-input rounded-md bg-[#F4F2EE] px-2.5 py-1 text-sm text-[#182026] hover:bg-[#ECE8E1]"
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
              className="inline-flex items-center gap-1 rounded-md border border-[#F4C8BC] bg-[#FDF3EE] px-2 py-1 text-xs font-semibold text-[#B84A2A] transition hover:bg-[#F7E4DC]"
            >
              <span>
                {visibleCardsCount}/{totalCardsCount}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FDF3EE] px-2.5 py-1.5 text-xs font-semibold text-[#B84A2A] transition hover:border-[#D95D39]/40 hover:bg-[#F7E4DC]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D95D39]" />
            <span className="hidden sm:inline">AI Summary</span>
          </button>

          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#182026] transition hover:bg-[#F4F2EE]"
          >
            <Download className="h-3.5 w-3.5 text-[#5A6570]" />
            <span className="hidden md:inline">Export / Import</span>
          </button>

          {canClearWorkspace && (
            confirmReset ? (
              <div className="flex items-center gap-1 rounded-md border border-[#F4C8BC] bg-[#FCE8E3] px-2 py-1 text-xs">
                <span className="font-medium text-[#9E351B]">Clear workspace?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetWorkspace()
                    setConfirmReset(false)
                  }}
                  className="rounded bg-[#D95D39] px-1.5 py-0.5 font-semibold text-white hover:bg-[#B84A2A]"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded px-1.5 py-0.5 text-[#5A6570] hover:text-[#182026]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                title="Clear workspace and start with a fresh empty board"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#5A6570] transition hover:bg-[#F4F2EE] hover:text-[#182026]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Clear Workspace</span>
              </button>
            )
          )}

          {/* Active Role Badge & Switcher */}
          {onChangeRole && (
            <div className="relative inline-flex items-center">
              <Shield className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-current opacity-80" />
              <select
                aria-label="Active workspace role"
                title={roleMeta.shortDesc}
                value={activeRole}
                onChange={(e) => {
                  setIsCreatingBoard(false)
                  setIsRenamingBoard(false)
                  setConfirmReset(false)
                  setConfirmDeleteBoard(false)
                  onChangeRole(e.target.value)
                }}
                className={`appearance-none rounded-full border py-1 pl-7 pr-6 text-xs font-semibold transition focus:outline-none ${roleMeta.badgeClass}`}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-75" />
            </div>
          )}
        </div>
      </div>

      {/* Inline New Board Bar */}
      {isCreatingBoard && canManageBoards && (
        <div className="border-t border-[#E5E0D8] bg-[#FAF8F5] px-4 py-3 sm:px-6">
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
              className="atom-input min-w-[240px] max-w-md flex-1 rounded-md px-3 py-1.5 text-sm placeholder:text-[#5A6570]"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#5A6570]">
              <input
                type="checkbox"
                checked={withStarterLists}
                onChange={(e) => setWithStarterLists(e.target.checked)}
                className="h-4 w-4 rounded border-[#E5E0D8] accent-[#D95D39]"
              />
              <span>Pre-add default columns (To Do, In Progress, Done)</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-md bg-[#D95D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
              >
                Create Board
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingBoard(false)}
                className="rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#5A6570] transition hover:bg-[#F4F2EE] hover:text-[#182026]"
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
