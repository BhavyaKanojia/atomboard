import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertOctagon,
  Check,
  Copy,
  Cpu,
  ListChecks,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react'
import { analyzeBoardLocally, buildBoardSnapshot } from '../utils/boardAnalytics'
import { API_BASE_URL } from '../hooks/useBoardStorage'

export default function SummaryDrawer({ isOpen, onClose, board, lists, cards }) {
  const [loading, setLoading] = useState(false)
  const [digest, setDigest] = useState(null)
  const [copied, setCopied] = useState(false)

  const snapshot = useMemo(
    () => (isOpen && board ? buildBoardSnapshot(board, lists, cards) : null),
    [isOpen, board, lists, cards]
  )

  const localFallback = useMemo(
    () => (snapshot ? analyzeBoardLocally(snapshot) : null),
    [snapshot]
  )

  const generateSummary = useCallback(async () => {
    if (!snapshot) return
    const fallback = analyzeBoardLocally(snapshot)
    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot }),
      })

      if (!response.ok) {
        setDigest(fallback)
        return
      }

      const data = await response.json()
      const isAiSource = data?.source === 'groq' || data?.source === 'gemini'
      if (
        data &&
        isAiSource &&
        Array.isArray(data.executivePulse) &&
        Array.isArray(data.bottlenecksAndRisks) &&
        Array.isArray(data.recommendedNextActions)
      ) {
        setDigest({
          ...fallback,
          source: data.source,
          model: data.model || 'Groq AI',
          executivePulse: data.executivePulse,
          bottlenecksAndRisks: data.bottlenecksAndRisks,
          recommendedNextActions: data.recommendedNextActions,
        })
      } else {
        setDigest(fallback)
      }
    } catch {
      // Offline, local Vite dev server without Vercel API, or transient error:
      // seamlessly render deterministic local summary with zero errors.
      setDigest(fallback)
    } finally {
      setLoading(false)
    }
  }, [snapshot])

  useEffect(() => {
    if (isOpen && snapshot) {
      generateSummary()
    }
  }, [isOpen, generateSummary, snapshot])

  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !board) return null

  const activeDigest = digest || localFallback

  async function handleCopyMarkdown() {
    if (!activeDigest) return
    const md = [
      `## AtomBoard Standup — ${board.title}`,
      `Source: ${
        activeDigest.source === 'groq'
          ? `Groq AI (${activeDigest.model || 'openai/gpt-oss-20b'})`
          : activeDigest.source === 'gemini'
            ? 'Gemini AI'
            : 'Local Analyzer'
      }`,
      '',
      '### 1. Executive Pulse',
      ...activeDigest.executivePulse.map((line) => `- ${line}`),
      '',
      '### 2. Bottlenecks & Risks',
      ...activeDigest.bottlenecksAndRisks.map((line) => `- ${line}`),
      '',
      '### 3. Recommended Next Actions',
      ...activeDigest.recommendedNextActions.map((line) => `- ${line}`),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-900/20 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Board AI Standup Summary"
        className="glass-modal atom-scrollbar flex h-full w-full max-w-lg flex-col rounded-none border-y-0 border-r-0 border-l border-black/[0.08]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-zinc-800" />
              <h2 className="text-base font-semibold text-zinc-900">
                Engineering Standup Digest
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">
              Board: <span className="font-medium text-zinc-800">{board.title}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary drawer"
            className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-black/5 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="atom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* Source badge + refresh */}
          <div className="flex items-center justify-between gap-2">
            {activeDigest?.source === 'groq' || activeDigest?.source === 'gemini' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-zinc-900/[0.05] px-3 py-1 text-xs font-medium text-zinc-800">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {activeDigest.source === 'groq'
                    ? `Groq AI Standup (${activeDigest.model || 'Llama 3.3 70B'})`
                    : 'Gemini AI Standup'}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600">
                <Cpu className="h-3.5 w-3.5" />
                <span>Local Deterministic Analyzer</span>
              </span>
            )}

            <button
              type="button"
              onClick={generateSummary}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Analyzing...' : 'Refresh'}</span>
            </button>
          </div>

          {/* KPI Strip */}
          {activeDigest?.metrics && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="glass-card rounded-xl p-3">
                <div className="font-mono text-[10px] uppercase text-zinc-400">
                  Completion
                </div>
                <div className="mt-1 text-lg font-semibold text-emerald-600">
                  {activeDigest.metrics.completionRate}%
                </div>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="font-mono text-[10px] uppercase text-zinc-400">
                  Active
                </div>
                <div className="mt-1 text-lg font-semibold text-zinc-900">
                  {activeDigest.metrics.activeCards}
                </div>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="font-mono text-[10px] uppercase text-zinc-400">
                  Overdue
                </div>
                <div
                  className={`mt-1 text-lg font-semibold ${
                    activeDigest.metrics.overdueCount > 0
                      ? 'text-rose-600'
                      : 'text-zinc-700'
                  }`}
                >
                  {activeDigest.metrics.overdueCount}
                </div>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="font-mono text-[10px] uppercase text-zinc-400">
                  Crit / High
                </div>
                <div className="mt-1 text-lg font-semibold text-amber-700">
                  {activeDigest.metrics.criticalHighActive}
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Executive Pulse */}
          <section className="rounded-xl border border-black/[0.06] bg-white/60 p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <Activity className="h-4 w-4 text-zinc-600" />
              <span>1. Executive Pulse</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-zinc-600">
              {activeDigest?.executivePulse.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 2: Bottlenecks & Risks */}
          <section className="rounded-xl border border-black/[0.06] bg-white/60 p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <AlertOctagon className="h-4 w-4 text-rose-600" />
              <span>2. Bottlenecks &amp; Risks</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-zinc-600">
              {activeDigest?.bottlenecksAndRisks.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 3: Recommended Next Actions */}
          <section className="rounded-xl border border-black/[0.06] bg-white/60 p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <ListChecks className="h-4 w-4 text-emerald-600" />
              <span>3. Recommended Next Actions</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-zinc-600">
              {activeDigest?.recommendedNextActions.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-black/[0.06] bg-black/[0.025] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Standup Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  )
}
