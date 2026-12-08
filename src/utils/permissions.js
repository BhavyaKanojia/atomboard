/**
 * Role-Based Access Control (RBAC) definitions for AtomBoard.
 * Roles: 'owner' | 'member' | 'viewer'
 */

export const ROLES = ['owner', 'member', 'viewer']

export const ROLE_META = {
  owner: {
    label: 'Owner',
    shortDesc: 'Full workspace, board, member & card control',
    badgeClass: 'border-[#F4C8BC] bg-[#FDF3EE] text-[#B84A2A]',
    dotClass: 'bg-[#D95D39]',
  },
  member: {
    label: 'Member',
    shortDesc: 'Create, edit & move lists and cards',
    badgeClass: 'border-[#C5DEC9] bg-[#E3EFE6] text-[#1F4E37]',
    dotClass: 'bg-[#2D6A4F]',
  },
  viewer: {
    label: 'Viewer',
    shortDesc: 'Read-only access to boards, cards & AI summary',
    badgeClass: 'border-[#CBDCE5] bg-[#E6EEF3] text-[#264653]',
    dotClass: 'bg-[#264653]',
  },
}

export const ROLE_CAPABILITIES = [
  { label: 'View boards, lists, cards & AI Summary', owner: true, member: true, viewer: true },
  { label: 'Export workspace JSON', owner: true, member: true, viewer: true },
  { label: 'Create, edit, move & delete cards', owner: true, member: true, viewer: false },
  { label: 'Create, rename, reorder & delete lists', owner: true, member: true, viewer: false },
  { label: 'Create, rename & delete boards', owner: true, member: false, viewer: false },
  { label: 'Import workspace JSON & clear workspace', owner: true, member: false, viewer: false },
  { label: 'Add, edit & remove workspace members', owner: true, member: false, viewer: false },
]

export function normalizeRole(role) {
  return ROLES.includes(role) ? role : 'owner'
}

export function getPermissions(role) {
  const normalized = normalizeRole(role)
  const isOwner = normalized === 'owner'
  const isMemberOrOwner = normalized === 'owner' || normalized === 'member'

  return {
    role: normalized,
    isOwner,
    isMember: normalized === 'member',
    isViewer: normalized === 'viewer',
    isReadOnly: !isMemberOrOwner,
    canView: true,
    canExport: true,
    canEditCards: isMemberOrOwner,
    canEditLists: isMemberOrOwner,
    canManageBoards: isOwner,
    canManageMembers: isOwner,
    canImport: isOwner,
    canClearWorkspace: isOwner,
  }
}
