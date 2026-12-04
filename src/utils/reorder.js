import { arrayMove } from '@dnd-kit/sortable'

/**
 * Pure helper functions for reordering lists horizontally and moving cards
 * within or across columns (including empty lists and filtered views).
 */

export function reorderListIds(listIds, activeListId, overListId) {
  const oldIndex = listIds.indexOf(activeListId)
  const newIndex = listIds.indexOf(overListId)
  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
    return listIds
  }
  return arrayMove(listIds, oldIndex, newIndex)
}

/**
 * Reorders or moves `activeCardId` within or across `lists`.
 * Preserves hidden cards' relative positions if `overCardId` is a visible neighbor.
 */
export function moveCardInLists(lists, {
  activeCardId,
  sourceListId,
  targetListId,
  overCardId = null,
  insertAfter = false,
}) {
  const sourceList = lists[sourceListId]
  const targetList = lists[targetListId]
  if (!sourceList || !targetList) return lists

  // Same-list reorder
  if (sourceListId === targetListId) {
    const oldIndex = sourceList.cardIds.indexOf(activeCardId)
    if (oldIndex === -1) return lists

    let newIndex
    if (overCardId && overCardId !== activeCardId) {
      newIndex = sourceList.cardIds.indexOf(overCardId)
      if (newIndex === -1) {
        newIndex = sourceList.cardIds.length - 1
      }
    } else if (!overCardId) {
      newIndex = sourceList.cardIds.length - 1
    } else {
      return lists
    }

    if (oldIndex === newIndex) return lists

    return {
      ...lists,
      [sourceListId]: {
        ...sourceList,
        cardIds: arrayMove(sourceList.cardIds, oldIndex, newIndex),
      },
    }
  }

  // Cross-list move
  const nextSourceIds = sourceList.cardIds.filter((id) => id !== activeCardId)
  const nextTargetIds = targetList.cardIds.filter((id) => id !== activeCardId)

  let insertIndex = nextTargetIds.length
  if (overCardId) {
    const overIndex = nextTargetIds.indexOf(overCardId)
    if (overIndex !== -1) {
      insertIndex = insertAfter ? overIndex + 1 : overIndex
    }
  }

  nextTargetIds.splice(insertIndex, 0, activeCardId)

  return {
    ...lists,
    [sourceListId]: {
      ...sourceList,
      cardIds: nextSourceIds,
    },
    [targetListId]: {
      ...targetList,
      cardIds: nextTargetIds,
    },
  }
}

export function findListIdByCardId(lists, listIds, cardId) {
  for (const listId of listIds) {
    const list = lists[listId]
    if (list && list.cardIds.includes(cardId)) {
      return listId
    }
  }
  return null
}
