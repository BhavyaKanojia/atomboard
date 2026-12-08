import { useState } from 'react'
import {
  CheckCircle2,
  Database,
  FolderKanban,
  LayoutGrid,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

const BOARD_TILE_THEMES = [
  'from-[#1B3B36] to-[#264653]',
  'from-[#2D5A4C] to-[#1B3B36]',
  'from-[#C4502E] to-[#96381D]',
  'from-[#334E58] to-[#1E323D]',
]

export default function WorkspaceDashboard({
  boards,
  activeBoard,
  lists,
  cards,
  syncStatus,
  onSelectBoard,
  onOpenCreateBoard,
  onDeleteBoard,
  onOpenSummary,
}) {
  const [sidebarTab, setSidebarTab] = useState('boards')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const totalListsCount = Object.keys(lists || {}).length
  const totalCardsCount = Object.keys(cards || {}).length

  return (
    <div className="flex flex-1 overflow-hidden bg-[#FAF8F5]">
      {/* Left Sidebar (256px width) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E0D8] bg-[#FFFFFF] px-3 py-4 md:flex">
        <nav className="flex flex-col gap-1" aria-label="Workspace navigation">
          <button
            type="button"
            onClick={() => setSidebarTab('boards')}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
              sidebarTab === 'boards'
                ? 'bg-[#FDF3EE] font-semibold text-[#D95D39]'
                : 'font-medium text-[#5A6570] hover:bg-[#F4F2EE] hover:text-[#182026]'
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span>Boards</span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarTab('overview')}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
              sidebarTab === 'overview'
                ? 'bg-[#FDF3EE] font-semibold text-[#D95D39]'
                : 'font-medium text-[#5A6570] hover:bg-[#F4F2EE] hover:text-[#182026]'
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0" />
              <span>Members &amp; Workspace</span>
            </span>
          </button>
        </nav>

        <div className="my-3 border-t border-[#E5E0D8]" />

        {/* Quick Board Directory */}
        <div className="flex items-center justify-between px-3 py-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6570]">
            Workspace Boards
          </span>
          <span className="rounded-full bg-[#F4F2EE] px-2 py-0.5 text-[11px] font-semibold text-[#5A6570]">
            {boards.length}
          </span>
        </div>

        <div className="atom-scrollbar mt-1 flex-1 space-y-1 overflow-y-auto pr-1">
          {boards.map((board, index) => {
            const isActive = activeBoard?.id === board.id
            const tileTheme = BOARD_TILE_THEMES[index % BOARD_TILE_THEMES.length]
            return (
              <button
                key={board.id}
                type="button"
                onClick={() => onSelectBoard(board.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                  isActive
                    ? 'bg-[#FDF3EE] font-semibold text-[#B84A2A]'
                    : 'font-medium text-[#182026] hover:bg-[#F4F2EE]'
                }`}
              >
                <span
                  className={`h-4 w-4 shrink-0 rounded bg-gradient-to-br ${tileTheme}`}
                />
                <span className="truncate">{board.title}</span>
              </button>
            )
          })}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="atom-scrollbar flex-1 overflow-y-auto px-6 py-8 sm:px-10">
        <div className="mx-auto max-w-5xl space-y-8">
          {sidebarTab === 'boards' ? (
            <>
              {/* Header row */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B3B36] text-white shadow-sm">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-[#182026]">
                      AtomBoard Workspace
                    </h1>
                    <p className="text-xs text-[#5A6570]">
                      {boards.length} board{boards.length === 1 ? '' : 's'} · {totalListsCount} list{totalListsCount === 1 ? '' : 's'} · {totalCardsCount} card{totalCardsCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                {activeBoard && (
                  <button
                    type="button"
                    onClick={onOpenSummary}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#182026] shadow-xs transition hover:border-[#D95D39]/40 hover:bg-[#FDF3EE] hover:text-[#B84A2A]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#D95D39]" />
                    <span>AI Summary ({activeBoard.title})</span>
                  </button>
                )}
              </div>

              {/* Your Boards Grid */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-[#5A6570]" />
                  <h2 className="text-base font-bold tracking-tight text-[#182026]">
                    Your Boards
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {boards.map((board, index) => {
                    const tileTheme = BOARD_TILE_THEMES[index % BOARD_TILE_THEMES.length]
                    const isActive = activeBoard?.id === board.id
                    const boardCardsCount = board.listIds.reduce((sum, lid) => {
                      const list = lists[lid]
                      return sum + (list ? list.cardIds.length : 0)
                    }, 0)

                    return (
                      <div
                        key={board.id}
                        className={`group relative flex h-24 flex-col justify-between overflow-hidden rounded-lg bg-gradient-to-br p-3.5 shadow-sm transition hover:brightness-95 ${tileTheme}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBoard(board.id)}
                          className="absolute inset-0 text-left focus:outline-none focus:ring-2 focus:ring-[#D95D39]"
                          aria-label={`Open board ${board.title}`}
                        />
                        <div className="relative z-10 flex items-start justify-between gap-2 pointer-events-none">
                          <span className="line-clamp-2 text-sm font-bold leading-snug text-white">
                            {board.title}
                          </span>
                          {isActive && (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-[#F7E4DC]"
                              title="Active board"
                            />
                          )}
                        </div>

                        <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-white/80">
                          <span className="pointer-events-none">
                            {board.listIds.length} list{board.listIds.length === 1 ? '' : 's'} · {boardCardsCount} card{boardCardsCount === 1 ? '' : 's'}
                          </span>

                          {boards.length > 1 && (
                            confirmDeleteId === board.id ? (
                              <span className="flex items-center gap-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px]">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onDeleteBoard(board.id)
                                    setConfirmDeleteId(null)
                                  }}
                                  className="font-semibold text-[#FCE8E3] hover:underline"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setConfirmDeleteId(null)
                                  }}
                                  className="text-white/80 hover:text-white"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setConfirmDeleteId(board.id)
                                }}
                                title={`Delete ${board.title}`}
                                className="rounded p-1 text-white/70 opacity-0 transition hover:bg-white/20 hover:text-white group-hover:opacity-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )
                  })}

                  {/* Muted stone Create New Board tile */}
                  <button
                    type="button"
                    onClick={onOpenCreateBoard}
                    className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-[#F4F2EE] p-3.5 text-sm font-medium text-[#5A6570] transition hover:border-[#D95D39]/40 hover:bg-[#ECE8E1] hover:text-[#182026]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create new board</span>
                  </button>
                </div>
              </section>
            </>
          ) : (
            /* Workspace & Storage Overview (Members tab) */
            <section className="space-y-5">
              <div className="border-b border-[#E5E0D8] pb-4">
                <h1 className="text-lg font-bold tracking-tight text-[#182026]">
                  Workspace &amp; Storage Overview
                </h1>
                <p className="mt-0.5 text-xs text-[#5A6570]">
                  Active workspace summary and persistence status.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-[#E5E0D8] bg-[#FFFFFF] p-4 shadow-xs">
                  <div className="text-xs font-medium text-[#5A6570]">Total Boards</div>
                  <div className="mt-1 text-2xl font-bold text-[#182026]">{boards.length}</div>
                </div>
                <div className="rounded-lg border border-[#E5E0D8] bg-[#FFFFFF] p-4 shadow-xs">
                  <div className="text-xs font-medium text-[#5A6570]">Total Lists</div>
                  <div className="mt-1 text-2xl font-bold text-[#182026]">{totalListsCount}</div>
                </div>
                <div className="rounded-lg border border-[#E5E0D8] bg-[#FFFFFF] p-4 shadow-xs">
                  <div className="text-xs font-medium text-[#5A6570]">Persistence Mode</div>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#C5DEC9] bg-[#E3EFE6] px-2.5 py-0.5 text-xs font-semibold text-[#1F4E37]">
                    <Database className="h-3.5 w-3.5" />
                    <span>{syncStatus === 'sqlite' ? 'SQLite + Local' : 'Browser Local'}</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
