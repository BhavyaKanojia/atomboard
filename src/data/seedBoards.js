/**
 * Default constants and fresh workspace generator for AtomBoard.
 * New users start with a clean workspace (no pre-filled demo tasks).
 */

export const PRIORITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low']

export const DEFAULT_DOMAIN_TAGS = [
  'Simulation',
  'Control Plane',
  'Firmware',
  'Docs',
  'Bug',
  'Telemetry',
  'Calibration',
]

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function createDefaultMembers() {
  return [
    {
      id: 'member-owner',
      name: 'Workspace Owner',
      email: 'owner@atomboard.local',
      role: 'owner',
    },
  ]
}

export function createFreshWorkspaceState() {
  const boardId = makeId('board')
  const todoId = makeId('list')
  const progressId = makeId('list')
  const doneId = makeId('list')
  const members = createDefaultMembers()

  return {
    version: 1,
    activeBoardId: boardId,
    activeRole: 'owner',
    currentMemberId: members[0].id,
    members,
    boards: [
      {
        id: boardId,
        title: 'My Board',
        description: '',
        listIds: [todoId, progressId, doneId],
      },
    ],
    lists: {
      [todoId]: {
        id: todoId,
        boardId,
        title: 'To Do',
        cardIds: [],
      },
      [progressId]: {
        id: progressId,
        boardId,
        title: 'In Progress',
        cardIds: [],
      },
      [doneId]: {
        id: doneId,
        boardId,
        title: 'Done',
        cardIds: [],
      },
    },
    cards: {},
  }
}
