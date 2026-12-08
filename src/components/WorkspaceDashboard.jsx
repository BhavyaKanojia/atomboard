import { useState } from 'react'
import {
  Check,
  CheckCircle2,
  Database,
  FolderKanban,
  LayoutGrid,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { ROLE_CAPABILITIES, ROLE_META, ROLES } from '../utils/permissions'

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
  activeRole = 'owner',
  activeMember,
  members = [],
  permissions,
  initialTab = 'boards',
  onSelectBoard,
  onOpenCreateBoard,
  onDeleteBoard,
  onOpenSummary,
  onSelectActiveMember,
  onAddMember,
  onUpdateMemberRole,
  onRemoveMember,
}) {
  const [sidebarTab, setSidebarTab] = useState(initialTab)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [newMemberRole, setNewMemberRole] = useState('member')

  const canManageBoards = permissions ? permissions.canManageBoards : true
  const canManageMembers = permissions ? permissions.canManageMembers : true
  const ownerCount = members.filter((m) => m.role === 'owner').length

  const totalListsCount = Object.keys(lists || {}).length
  const totalCardsCount = Object.keys(cards || {}).length

  function handleAddMemberSubmit(e) {
    e.preventDefault()
    if (!canManageMembers || !newMemberName.trim()) return
    onAddMember({
      name: newMemberName,
      email: newMemberEmail,
      role: newMemberRole,
    })
    setNewMemberName('')
    setNewMemberEmail('')
    setNewMemberRole('member')
  }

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
            onClick={() => setSidebarTab('members')}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
              sidebarTab === 'members'
                ? 'bg-[#FDF3EE] font-semibold text-[#D95D39]'
                : 'font-medium text-[#5A6570] hover:bg-[#F4F2EE] hover:text-[#182026]'
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="h-4 w-4 shrink-0" />
              <span>Members &amp; Roles</span>
            </span>
            <span className="rounded-full bg-[#F4F2EE] px-2 py-0.5 text-[11px] font-semibold text-[#5A6570]">
              {members.length}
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
          {/* Mobile Tab Switcher */}
          <div className="flex gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setSidebarTab('boards')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                sidebarTab === 'boards'
                  ? 'bg-[#FDF3EE] text-[#D95D39]'
                  : 'border border-[#E5E0D8] bg-white text-[#5A6570]'
              }`}
            >
              Boards ({boards.length})
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('members')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                sidebarTab === 'members'
                  ? 'bg-[#FDF3EE] text-[#D95D39]'
                  : 'border border-[#E5E0D8] bg-white text-[#5A6570]'
              }`}
            >
              Members &amp; Roles ({members.length})
            </button>
          </div>

          {sidebarTab === 'boards' ? (
            <>
              {/* Header row */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B3B36] text-white shadow-sm">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-lg font-bold tracking-tight text-[#182026]">
                        AtomBoard Workspace
                      </h1>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${(ROLE_META[activeRole] || ROLE_META.owner).badgeClass}`}
                      >
                        <Shield className="h-3 w-3" />
                        {(ROLE_META[activeRole] || ROLE_META.owner).label}
                      </span>
                    </div>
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
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="h-4 w-4 text-[#5A6570]" />
                    <h2 className="text-base font-bold tracking-tight text-[#182026]">
                      Your Boards
                    </h2>
                  </div>
                  {!canManageBoards && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#5A6570]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Board creation &amp; deletion require Owner role</span>
                    </span>
                  )}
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
                        <div className="pointer-events-none relative z-10 flex items-start justify-between gap-2">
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

                          {canManageBoards && boards.length > 1 && (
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

                  {/* Muted stone Create New Board tile (Owner only) */}
                  {canManageBoards && (
                    <button
                      type="button"
                      onClick={onOpenCreateBoard}
                      className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-[#F4F2EE] p-3.5 text-sm font-medium text-[#5A6570] transition hover:border-[#D95D39]/40 hover:bg-[#ECE8E1] hover:text-[#182026]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create new board</span>
                    </button>
                  )}
                </div>
              </section>
            </>
          ) : (
            /* Members & Role-Based Access Management */
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-[#182026]">
                    Members &amp; Role-Based Access
                  </h1>
                  <p className="mt-0.5 text-xs text-[#5A6570]">
                    Manage workspace collaborators and test permissions across Owner, Member, and Viewer roles.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C5DEC9] bg-[#E3EFE6] px-2.5 py-1 text-xs font-semibold text-[#1F4E37]">
                  <Database className="h-3.5 w-3.5" />
                  <span>{syncStatus === 'sqlite' ? 'SQLite + Local' : 'Browser Local'}</span>
                </div>
              </div>

              {!canManageMembers && (
                <div className="flex items-center gap-2 rounded-lg border border-[#CBDCE5] bg-[#E6EEF3] px-4 py-2.5 text-xs font-medium text-[#264653]">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>
                    You are currently viewing as <strong>{(ROLE_META[activeRole] || ROLE_META.owner).label}</strong>. Switch to an Owner role to add members or change role assignments.
                  </span>
                </div>
              )}

              {/* Add Member Form (Owner only) */}
              {canManageMembers && (
                <form
                  onSubmit={handleAddMemberSubmit}
                  className="rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] p-4 shadow-xs"
                >
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5A6570]">
                    <UserPlus className="h-4 w-4 text-[#D95D39]" />
                    <span>Add Workspace Member</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <input
                      type="text"
                      required
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Full name (e.g., Priya Nair)"
                      className="atom-input rounded-md px-3 py-1.5 text-sm placeholder:text-[#5A6570]"
                    />
                    <input
                      type="email"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="atom-input rounded-md px-3 py-1.5 text-sm placeholder:text-[#5A6570]"
                    />
                    <select
                      aria-label="New member role"
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                      className="atom-input rounded-md px-3 py-1.5 text-sm text-[#182026]"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D95D39] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Member</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Members Table */}
              <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] shadow-xs">
                <div className="border-b border-[#E5E0D8] bg-[#F4F2EE] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#5A6570]">
                  Workspace Members ({members.length})
                </div>
                <div className="divide-y divide-[#E5E0D8]">
                  {members.map((member) => {
                    const isCurrent = activeMember?.id === member.id
                    const meta = ROLE_META[member.role] || ROLE_META.member
                    const isLastOwner = member.role === 'owner' && ownerCount <= 1

                    return (
                      <div
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B3B36] text-xs font-bold text-white">
                            {member.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-[#182026]">
                                {member.name}
                              </span>
                              {isCurrent && (
                                <span className="rounded-full bg-[#FDF3EE] px-2 py-0.5 text-[10px] font-semibold text-[#D95D39]">
                                  Active Session
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-[#5A6570]">
                              {member.email || 'No email specified'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isCurrent && onSelectActiveMember && (
                            <button
                              type="button"
                              onClick={() => onSelectActiveMember(member.id)}
                              className="rounded-md border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#5A6570] transition hover:border-[#D95D39]/40 hover:text-[#182026]"
                            >
                              Act as
                            </button>
                          )}

                          {canManageMembers ? (
                            <select
                              aria-label={`Role for ${member.name}`}
                              value={member.role}
                              disabled={isLastOwner}
                              title={
                                isLastOwner
                                  ? 'At least one Owner is required'
                                  : 'Change member role'
                              }
                              onChange={(e) => onUpdateMemberRole(member.id, e.target.value)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-semibold disabled:opacity-70 ${meta.badgeClass}`}
                            >
                              {ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_META[r].label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          )}

                          {canManageMembers && !isLastOwner && members.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveMember(member.id)}
                              title={`Remove ${member.name}`}
                              className="rounded-md p-1.5 text-[#5A6570] transition hover:bg-[#FCE8E3] hover:text-[#9E351B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Permission Matrix */}
              <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] shadow-xs">
                <div className="border-b border-[#E5E0D8] bg-[#F4F2EE] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#5A6570]">
                  Permission Matrix
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E0D8] text-[#5A6570]">
                        <th className="px-4 py-2.5 font-semibold">Capability</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Owner</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Member</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Viewer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0D8]">
                      {ROLE_CAPABILITIES.map((row) => (
                        <tr key={row.label} className="hover:bg-[#FAF8F5]">
                          <td className="px-4 py-2.5 font-medium text-[#182026]">
                            {row.label}
                          </td>
                          {ROLES.map((roleKey) => (
                            <td key={roleKey} className="px-4 py-2.5 text-center">
                              {row[roleKey] ? (
                                <Check className="mx-auto h-4 w-4 text-[#1F4E37]" />
                              ) : (
                                <X className="mx-auto h-4 w-4 text-[#5A6570]/40" />
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
