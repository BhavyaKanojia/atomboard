import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createDefaultMembers, createFreshWorkspaceState } from '../data/seedBoards'
import { reorderListIds, moveCardInLists } from '../utils/reorder'
import { ROLES, getPermissions, normalizeRole } from '../utils/permissions'

export const STORAGE_KEY = 'atomboard_state_v2'
export const WORKSPACE_ID_KEY = 'atomboard_workspace_id'
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '')

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/**
 * Validates and repairs an imported or persisted AtomBoard state object.
 * Throws an Error with a human-readable message if the payload is unusable.
 */
export function validateAtomBoardState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Root JSON must be an object.')
  }
  if (!Array.isArray(raw.boards) || raw.boards.length === 0) {
    throw new Error('JSON must contain a non-empty "boards" array.')
  }
  if (!raw.lists || typeof raw.lists !== 'object' || Array.isArray(raw.lists)) {
    throw new Error('JSON must contain a "lists" dictionary.')
  }
  if (!raw.cards || typeof raw.cards !== 'object' || Array.isArray(raw.cards)) {
    throw new Error('JSON must contain a "cards" dictionary.')
  }

  const sanitizedCards = {}
  for (const [cardId, card] of Object.entries(raw.cards)) {
    if (!card || typeof card !== 'object' || typeof card.title !== 'string') continue
    sanitizedCards[cardId] = {
      id: typeof card.id === 'string' ? card.id : cardId,
      title: card.title.trim() || 'Untitled Task',
      description: typeof card.description === 'string' ? card.description : '',
      priority: ['Critical', 'High', 'Medium', 'Low'].includes(card.priority)
        ? card.priority
        : 'Medium',
      tags: Array.isArray(card.tags)
        ? card.tags.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim())
        : [],
      dueDate: typeof card.dueDate === 'string' ? card.dueDate : '',
      checklist: Array.isArray(card.checklist)
        ? card.checklist
            .filter((item) => item && typeof item.text === 'string')
            .map((item, idx) => ({
              id: typeof item.id === 'string' ? item.id : `${cardId}-chk-${idx}`,
              text: item.text,
              done: Boolean(item.done),
            }))
        : [],
      createdAt: typeof card.createdAt === 'string' ? card.createdAt : new Date().toISOString(),
    }
  }

  const sanitizedLists = {}
  for (const [listId, list] of Object.entries(raw.lists)) {
    if (!list || typeof list !== 'object' || typeof list.title !== 'string') continue
    sanitizedLists[listId] = {
      id: typeof list.id === 'string' ? list.id : listId,
      boardId: typeof list.boardId === 'string' ? list.boardId : '',
      title: list.title.trim() || 'Untitled List',
      cardIds: Array.isArray(list.cardIds)
        ? list.cardIds.filter((cid) => Boolean(sanitizedCards[cid]))
        : [],
    }
  }

  const sanitizedBoards = raw.boards
    .filter((b) => b && typeof b === 'object' && typeof b.id === 'string' && typeof b.title === 'string')
    .map((b) => ({
      id: b.id,
      title: b.title.trim() || 'Untitled Board',
      description: typeof b.description === 'string' ? b.description : '',
      listIds: Array.isArray(b.listIds)
        ? b.listIds.filter((lid) => Boolean(sanitizedLists[lid]))
        : [],
    }))

  if (sanitizedBoards.length === 0) {
    throw new Error('No valid boards found in JSON payload.')
  }

  const activeBoardId = sanitizedBoards.some((b) => b.id === raw.activeBoardId)
    ? raw.activeBoardId
    : sanitizedBoards[0].id

  const rawMembers = Array.isArray(raw.members) ? raw.members : []
  const sanitizedMembers = rawMembers
    .filter((m) => m && typeof m === 'object' && typeof m.name === 'string')
    .map((m, idx) => ({
      id: typeof m.id === 'string' && m.id.trim() ? m.id.trim() : `member-${idx + 1}`,
      name: m.name.trim() || 'Workspace Member',
      email: typeof m.email === 'string' ? m.email.trim() : '',
      role: ROLES.includes(m.role) ? m.role : 'member',
    }))

  if (sanitizedMembers.length === 0) {
    sanitizedMembers.push(...createDefaultMembers())
  } else if (!sanitizedMembers.some((m) => m.role === 'owner')) {
    sanitizedMembers[0] = { ...sanitizedMembers[0], role: 'owner' }
  }

  const currentMemberId = sanitizedMembers.some((m) => m.id === raw.currentMemberId)
    ? raw.currentMemberId
    : sanitizedMembers[0].id

  const activeRole = ROLES.includes(raw.activeRole)
    ? raw.activeRole
    : sanitizedMembers.find((m) => m.id === currentMemberId)?.role || 'owner'

  return {
    version: 1,
    activeBoardId,
    activeRole,
    currentMemberId,
    members: sanitizedMembers,
    boards: sanitizedBoards,
    lists: sanitizedLists,
    cards: sanitizedCards,
  }
}

function getOrCreateWorkspaceId() {
  try {
    const existing = localStorage.getItem(WORKSPACE_ID_KEY)
    if (existing && existing.trim()) return existing.trim()
    const created = createId('ws')
    localStorage.setItem(WORKSPACE_ID_KEY, created)
    return created
  } catch {
    return createId('ws')
  }
}

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      return { initial: createFreshWorkspaceState(), recovered: false }
    }
    const parsed = JSON.parse(saved)
    return { initial: validateAtomBoardState(parsed), recovered: false }
  } catch {
    return { initial: createFreshWorkspaceState(), recovered: true }
  }
}

export function useBoardStorage() {
  const [workspaceId] = useState(() => getOrCreateWorkspaceId())
  const [{ initial, recovered }] = useState(() => loadInitialState())
  const [state, setState] = useState(initial)
  const [storageRecovered, setStorageRecovered] = useState(recovered)
  const [syncStatus, setSyncStatus] = useState('checking')
  const skipNextSyncRef = useRef(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [state])

  // Probe FastAPI + SQLite backend once on mount; isolate each browser by workspaceId
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1200)

    async function probeAndHydrate() {
      try {
        const healthRes = await fetch(`${API_BASE_URL}/api/health`, {
          signal: controller.signal,
        })
        if (!healthRes.ok) {
          if (!cancelled) setSyncStatus('local')
          return
        }
        const health = await healthRes.json()
        if (health?.status !== 'ok' || health?.database !== 'sqlite') {
          if (!cancelled) setSyncStatus('local')
          return
        }

        const stateRes = await fetch(
          `${API_BASE_URL}/api/state?workspaceId=${encodeURIComponent(workspaceId)}`,
          { signal: controller.signal }
        )

        if (stateRes.status === 404) {
          // Brand-new workspaceId on backend: keep local state and sync it to SQLite
          if (!cancelled) {
            skipNextSyncRef.current = false
            setSyncStatus('sqlite')
          }
          return
        }

        if (!stateRes.ok) {
          if (!cancelled) setSyncStatus('local')
          return
        }
        const remoteState = validateAtomBoardState(await stateRes.json())
        if (!cancelled) {
          skipNextSyncRef.current = true
          setState(remoteState)
          setSyncStatus('sqlite')
        }
      } catch {
        if (!cancelled) setSyncStatus('local')
      } finally {
        clearTimeout(timer)
      }
    }

    probeAndHydrate()
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [workspaceId])

  // Debounced sync to SQLite when backend is connected (never write as viewer)
  useEffect(() => {
    if (syncStatus !== 'sqlite') return
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false
      return
    }
    const roleForWrite = normalizeRole(state.activeRole)
    if (roleForWrite === 'viewer') return

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/state?workspaceId=${encodeURIComponent(workspaceId)}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'X-User-Role': roleForWrite,
            },
            body: JSON.stringify(state),
          }
        )
        if (!res.ok) {
          setSyncStatus('local')
        }
      } catch {
        setSyncStatus('local')
      }
    }, 250)

    return () => clearTimeout(timer)
  }, [state, syncStatus, workspaceId])

  const activeBoard =
    state.boards.find((b) => b.id === state.activeBoardId) || state.boards[0]

  const members = state.members || createDefaultMembers()
  const activeRole = normalizeRole(state.activeRole)
  const permissions = useMemo(() => getPermissions(activeRole), [activeRole])
  const activeMember = useMemo(
    () =>
      members.find((m) => m.id === state.currentMemberId) ||
      members.find((m) => m.role === activeRole) ||
      members[0],
    [members, state.currentMemberId, activeRole]
  )

  const setActiveRole = useCallback((nextRole) => {
    const cleanRole = normalizeRole(nextRole)
    setState((prev) => {
      const list = prev.members || createDefaultMembers()
      const matchingMember = list.find((m) => m.role === cleanRole)
      return {
        ...prev,
        activeRole: cleanRole,
        currentMemberId: matchingMember ? matchingMember.id : prev.currentMemberId,
      }
    })
  }, [])

  const selectActiveMember = useCallback((memberId) => {
    setState((prev) => {
      const list = prev.members || createDefaultMembers()
      const target = list.find((m) => m.id === memberId)
      if (!target) return prev
      return {
        ...prev,
        currentMemberId: target.id,
        activeRole: normalizeRole(target.role),
      }
    })
  }, [])

  const addMember = useCallback(({ name, email = '', role = 'member' }) => {
    const cleanName = name.trim()
    if (!cleanName) return null
    const cleanRole = normalizeRole(role)
    const memberId = createId('member')
    let created = false

    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageMembers) return prev
      const existing = prev.members || createDefaultMembers()
      created = true
      return {
        ...prev,
        members: [
          ...existing,
          {
            id: memberId,
            name: cleanName,
            email: email.trim(),
            role: cleanRole,
          },
        ],
      }
    })

    return created ? memberId : null
  }, [])

  const updateMemberRole = useCallback((memberId, nextRole) => {
    const cleanRole = normalizeRole(nextRole)
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageMembers) return prev
      const existing = prev.members || createDefaultMembers()
      const target = existing.find((m) => m.id === memberId)
      if (!target) return prev

      const ownerCount = existing.filter((m) => m.role === 'owner').length
      if (target.role === 'owner' && cleanRole !== 'owner' && ownerCount <= 1) {
        return prev
      }

      const nextMembers = existing.map((m) =>
        m.id === memberId ? { ...m, role: cleanRole } : m
      )

      return {
        ...prev,
        members: nextMembers,
        activeRole: prev.currentMemberId === memberId ? cleanRole : prev.activeRole,
      }
    })
  }, [])

  const removeMember = useCallback((memberId) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageMembers) return prev
      const existing = prev.members || createDefaultMembers()
      if (existing.length <= 1) return prev
      const target = existing.find((m) => m.id === memberId)
      if (!target) return prev

      const ownerCount = existing.filter((m) => m.role === 'owner').length
      if (target.role === 'owner' && ownerCount <= 1) return prev

      const nextMembers = existing.filter((m) => m.id !== memberId)
      const fallback = nextMembers.find((m) => m.role === 'owner') || nextMembers[0]
      const removedActive = prev.currentMemberId === memberId

      return {
        ...prev,
        members: nextMembers,
        currentMemberId: removedActive ? fallback.id : prev.currentMemberId,
        activeRole: removedActive ? fallback.role : prev.activeRole,
      }
    })
  }, [])

  const selectBoard = useCallback((boardId) => {
    setState((prev) => ({
      ...prev,
      activeBoardId: boardId,
    }))
  }, [])

  const createBoard = useCallback((title, { withStarterLists = false, description = '' } = {}) => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return null
    const boardId = createId('board')
    let created = false

    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageBoards) return prev
      created = true
      const nextLists = { ...prev.lists }
      let listIds = []

      if (withStarterLists) {
        const starterNames = ['Backlog', 'In Progress', 'Verification / QA', 'Done']
        listIds = starterNames.map((name) => {
          const lid = createId('list')
          nextLists[lid] = {
            id: lid,
            boardId,
            title: name,
            cardIds: [],
          }
          return lid
        })
      }

      const newBoard = {
        id: boardId,
        title: cleanTitle,
        description: description.trim(),
        listIds,
      }

      return {
        ...prev,
        activeBoardId: boardId,
        boards: [...prev.boards, newBoard],
        lists: nextLists,
      }
    })

    return created ? boardId : null
  }, [])

  const renameBoard = useCallback((boardId, nextTitle) => {
    const cleanTitle = nextTitle.trim()
    if (!cleanTitle) return
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageBoards) return prev
      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId ? { ...b, title: cleanTitle } : b
        ),
      }
    })
  }, [])

  const deleteBoard = useCallback((boardId) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canManageBoards) return prev
      if (prev.boards.length <= 1) return prev
      const boardToDelete = prev.boards.find((b) => b.id === boardId)
      if (!boardToDelete) return prev

      const nextLists = { ...prev.lists }
      const nextCards = { ...prev.cards }

      for (const listId of boardToDelete.listIds) {
        const list = nextLists[listId]
        if (list) {
          for (const cardId of list.cardIds) {
            delete nextCards[cardId]
          }
          delete nextLists[listId]
        }
      }

      const nextBoards = prev.boards.filter((b) => b.id !== boardId)
      const nextActiveBoardId =
        prev.activeBoardId === boardId ? nextBoards[0].id : prev.activeBoardId

      return {
        ...prev,
        activeBoardId: nextActiveBoardId,
        boards: nextBoards,
        lists: nextLists,
        cards: nextCards,
      }
    })
  }, [])

  const addList = useCallback((boardId, title) => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return null
    const listId = createId('list')
    let created = false

    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditLists) return prev
      const board = prev.boards.find((b) => b.id === boardId)
      if (!board) return prev
      created = true

      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId ? { ...b, listIds: [...b.listIds, listId] } : b
        ),
        lists: {
          ...prev.lists,
          [listId]: {
            id: listId,
            boardId,
            title: cleanTitle,
            cardIds: [],
          },
        },
      }
    })

    return created ? listId : null
  }, [])

  const renameList = useCallback((listId, nextTitle) => {
    const cleanTitle = nextTitle.trim()
    if (!cleanTitle) return
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditLists) return prev
      const list = prev.lists[listId]
      if (!list) return prev
      return {
        ...prev,
        lists: {
          ...prev.lists,
          [listId]: { ...list, title: cleanTitle },
        },
      }
    })
  }, [])

  const deleteList = useCallback((boardId, listId) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditLists) return prev
      const list = prev.lists[listId]
      if (!list) return prev

      const nextLists = { ...prev.lists }
      const nextCards = { ...prev.cards }

      for (const cardId of list.cardIds) {
        delete nextCards[cardId]
      }
      delete nextLists[listId]

      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId
            ? { ...b, listIds: b.listIds.filter((id) => id !== listId) }
            : b
        ),
        lists: nextLists,
        cards: nextCards,
      }
    })
  }, [])

  const reorderLists = useCallback((boardId, activeListId, overListId) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditLists) return prev
      return {
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId
            ? { ...b, listIds: reorderListIds(b.listIds, activeListId, overListId) }
            : b
        ),
      }
    })
  }, [])

  const addCard = useCallback((listId, cardInput) => {
    const title = typeof cardInput === 'string' ? cardInput.trim() : cardInput?.title?.trim()
    if (!title) return null

    const cardId = createId('card')
    const newCard = {
      id: cardId,
      title,
      description: cardInput?.description?.trim() || '',
      priority: cardInput?.priority || 'Medium',
      tags: Array.isArray(cardInput?.tags) ? cardInput.tags : [],
      dueDate: cardInput?.dueDate || '',
      checklist: Array.isArray(cardInput?.checklist) ? cardInput.checklist : [],
      createdAt: new Date().toISOString(),
    }
    let created = false

    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditCards) return prev
      const list = prev.lists[listId]
      if (!list) return prev
      created = true
      return {
        ...prev,
        lists: {
          ...prev.lists,
          [listId]: {
            ...list,
            cardIds: [...list.cardIds, cardId],
          },
        },
        cards: {
          ...prev.cards,
          [cardId]: newCard,
        },
      }
    })

    return created ? cardId : null
  }, [])

  const updateCard = useCallback((cardId, updates) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditCards) return prev
      const existing = prev.cards[cardId]
      if (!existing) return prev
      return {
        ...prev,
        cards: {
          ...prev.cards,
          [cardId]: {
            ...existing,
            ...updates,
          },
        },
      }
    })
  }, [])

  const deleteCard = useCallback((listId, cardId) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditCards) return prev
      const list = prev.lists[listId]
      const nextCards = { ...prev.cards }
      delete nextCards[cardId]

      return {
        ...prev,
        lists: list
          ? {
              ...prev.lists,
              [listId]: {
                ...list,
                cardIds: list.cardIds.filter((id) => id !== cardId),
              },
            }
          : prev.lists,
        cards: nextCards,
      }
    })
  }, [])

  const moveCard = useCallback((moveArgs) => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canEditCards) return prev
      const nextLists = moveCardInLists(prev.lists, moveArgs)
      if (nextLists === prev.lists) return prev
      return {
        ...prev,
        lists: nextLists,
      }
    })
  }, [])

  const resetWorkspace = useCallback(() => {
    setState((prev) => {
      if (!getPermissions(prev.activeRole).canClearWorkspace) return prev
      return createFreshWorkspaceState()
    })
    setStorageRecovered(false)
  }, [])

  const importState = useCallback((rawJson) => {
    if (!permissions.canImport) {
      throw new Error('Owner access is required to import workspace JSON.')
    }
    const validated = validateAtomBoardState(rawJson)
    setState(validated)
    setStorageRecovered(false)
    return validated
  }, [permissions.canImport])

  return {
    state,
    activeBoard,
    activeRole,
    activeMember,
    members,
    permissions,
    syncStatus,
    storageRecovered,
    dismissStorageWarning: () => setStorageRecovered(false),
    setActiveRole,
    selectActiveMember,
    addMember,
    updateMemberRole,
    removeMember,
    selectBoard,
    createBoard,
    renameBoard,
    deleteBoard,
    addList,
    renameList,
    deleteList,
    reorderLists,
    addCard,
    updateCard,
    deleteCard,
    moveCard,
    resetWorkspace,
    importState,
  }
}
