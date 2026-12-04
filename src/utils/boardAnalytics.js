/**
 * Deterministic board analytics & rule-based standup digest generator.
 * Used both as live board health metrics and as the zero-failure fallback
 * when Gemini API is unavailable, offline, or unconfigured.
 */

export function getTodayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isDoneListTitle(title = '') {
  return /\b(done|complete|completed|shipped|signed\s*off|closed)\b/i.test(title)
}

export function isCardOverdue(card, listTitle = '') {
  if (!card?.dueDate) return false
  if (isDoneListTitle(listTitle)) return false
  return card.dueDate < getTodayISO()
}

export function getChecklistStats(checklist = []) {
  const total = checklist.length
  const completed = checklist.filter((item) => item.done).length
  return { total, completed }
}

const PRIORITY_RANK = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
}

/**
 * Extracts normalized snapshot for a single board so it can be sent to
 * `/api/summarize` or analyzed locally.
 */
export function buildBoardSnapshot(board, lists, cards) {
  if (!board) return null

  const columns = board.listIds
    .map((listId) => lists[listId])
    .filter(Boolean)
    .map((list) => ({
      id: list.id,
      title: list.title,
      isDoneColumn: isDoneListTitle(list.title),
      cards: list.cardIds
        .map((cardId) => cards[cardId])
        .filter(Boolean)
        .map((card) => ({
          id: card.id,
          title: card.title,
          priority: card.priority || 'Medium',
          tags: card.tags || [],
          dueDate: card.dueDate || '',
          overdue: isCardOverdue(card, list.title),
          checklist: getChecklistStats(card.checklist),
        })),
    }))

  return {
    boardId: board.id,
    boardTitle: board.title,
    description: board.description || '',
    generatedAt: new Date().toISOString(),
    today: getTodayISO(),
    columns,
  }
}

/**
 * Computes structured standup metrics and deterministic summary sections:
 * 1. executivePulse
 * 2. bottlenecksAndRisks
 * 3. recommendedNextActions
 */
export function analyzeBoardLocally(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.columns)) {
    return {
      source: 'local',
      metrics: {
        totalCards: 0,
        doneCards: 0,
        activeCards: 0,
        completionRate: 0,
        overdueCount: 0,
        criticalHighActive: 0,
      },
      executivePulse: ['No board data available to analyze.'],
      bottlenecksAndRisks: ['Create lists and cards to track sprint health.'],
      recommendedNextActions: ['Add your first engineering task to get started.'],
    }
  }

  const allItems = []
  const columnStats = snapshot.columns.map((col) => {
    for (const card of col.cards) {
      allItems.push({ ...card, columnTitle: col.title, isDone: col.isDoneColumn })
    }
    return {
      title: col.title,
      count: col.cards.length,
      isDoneColumn: col.isDoneColumn,
    }
  })

  const totalCards = allItems.length
  const doneCards = allItems.filter((c) => c.isDone).length
  const activeItems = allItems.filter((c) => !c.isDone)
  const activeCards = activeItems.length
  const completionRate = totalCards === 0 ? 0 : Math.round((doneCards / totalCards) * 100)

  const overdueItems = activeItems.filter((c) => c.overdue)
  const criticalHighActive = activeItems.filter(
    (c) => c.priority === 'Critical' || c.priority === 'High'
  )

  // Detect overloaded active columns (>= 4 cards or > 45% of active workload when >= 3 cards)
  const overloadedColumns = columnStats.filter(
    (c) =>
      !c.isDoneColumn &&
      (c.count >= 4 || (activeCards >= 3 && c.count / activeCards > 0.45))
  )

  // Executive Pulse
  const executivePulse = []
  if (totalCards === 0) {
    executivePulse.push(`"${snapshot.boardTitle}" currently has 0 cards across ${snapshot.columns.length} list(s).`)
  } else {
    executivePulse.push(
      `Completion stands at ${completionRate}% (${doneCards} of ${totalCards} tasks done), with ${activeCards} active item(s) remaining.`
    )
    const breakdown = columnStats
      .map((c) => `${c.title}: ${c.count}`)
      .join(' · ')
    executivePulse.push(`Workload distribution — ${breakdown}.`)

    const checklistTotals = allItems.reduce(
      (acc, c) => {
        acc.done += c.checklist?.completed || 0
        acc.total += c.checklist?.total || 0
        return acc
      },
      { done: 0, total: 0 }
    )
    if (checklistTotals.total > 0) {
      const subPct = Math.round((checklistTotals.done / checklistTotals.total) * 100)
      executivePulse.push(
        `Subtask execution is ${subPct}% complete (${checklistTotals.done}/${checklistTotals.total} checklist items checked).`
      )
    }
  }

  // Bottlenecks & Risks
  const bottlenecksAndRisks = []
  if (overdueItems.length > 0) {
    const names = overdueItems
      .slice(0, 3)
      .map((c) => `"${c.title}" (${c.columnTitle}, due ${c.dueDate})`)
      .join('; ')
    bottlenecksAndRisks.push(
      `${overdueItems.length} overdue active task(s) require immediate triage: ${names}.`
    )
  }

  if (criticalHighActive.length > 0) {
    const criticalCount = criticalHighActive.filter((c) => c.priority === 'Critical').length
    const highCount = criticalHighActive.filter((c) => c.priority === 'High').length
    const sample = criticalHighActive
      .sort((a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0))
      .slice(0, 2)
      .map((c) => `"${c.title}" [${c.priority} in ${c.columnTitle}]`)
      .join(', ')
    bottlenecksAndRisks.push(
      `${criticalHighActive.length} high-urgency item(s) still open (${criticalCount} Critical, ${highCount} High), led by ${sample}.`
    )
  }

  if (overloadedColumns.length > 0) {
    const colNames = overloadedColumns.map((c) => `${c.title} (${c.count})`).join(', ')
    bottlenecksAndRisks.push(
      `WIP concentration detected in ${colNames}; review capacity or unblock downstream handoffs.`
    )
  }

  if (bottlenecksAndRisks.length === 0) {
    bottlenecksAndRisks.push(
      totalCards === 0
        ? 'No risks detected yet — populate the board to track blockers.'
        : 'No overdue tasks, stalled critical items, or overloaded columns detected.'
    )
  }

  // Recommended Next Actions (top 2-3 scored priorities)
  const scoredActive = [...activeItems].sort((a, b) => {
    const overdueScoreA = a.overdue ? 100 : 0
    const overdueScoreB = b.overdue ? 100 : 0
    const prioDiff = (PRIORITY_RANK[b.priority] || 0) * 15 - (PRIORITY_RANK[a.priority] || 0) * 15
    const qaBonusA = /qa|verif|review/i.test(a.columnTitle) ? 10 : 0
    const qaBonusB = /qa|verif|review/i.test(b.columnTitle) ? 10 : 0
    return overdueScoreB + qaBonusB - (overdueScoreA + qaBonusA) + prioDiff
  })

  const recommendedNextActions = scoredActive.slice(0, 3).map((item, idx) => {
    const reasons = []
    if (item.overdue) reasons.push(`overdue since ${item.dueDate}`)
    if (item.priority === 'Critical' || item.priority === 'High') {
      reasons.push(`${item.priority} priority`)
    }
    if (item.checklist?.total > 0) {
      reasons.push(`${item.checklist.completed}/${item.checklist.total} subtasks done`)
    }
    const reasonText = reasons.length > 0 ? ` (${reasons.join(', ')})` : ''
    return `#${idx + 1}: Advance "${item.title}" from ${item.columnTitle}${reasonText}.`
  })

  if (recommendedNextActions.length === 0) {
    recommendedNextActions.push(
      totalCards === 0
        ? 'Create initial sprint backlog cards with priorities and due dates.'
        : 'All tracked tasks are complete — archive finished sprint items or plan the next milestone.'
    )
  }

  return {
    source: 'local',
    metrics: {
      totalCards,
      doneCards,
      activeCards,
      completionRate,
      overdueCount: overdueItems.length,
      criticalHighActive: criticalHighActive.length,
    },
    executivePulse,
    bottlenecksAndRisks,
    recommendedNextActions,
  }
}
