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
      className="fixed inset-0 z-50 flex justify-end bg-[#182026]/45 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Board AI Standup Summary"
        className="atom-scrollbar flex h-full w-full max-w-lg flex-col border-l border-[#E5E0D8] bg-[#FFFFFF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E0D8] bg-[#FAF8F5] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FDF3EE] text-[#D95D39]">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#182026]">
                Engineering Standup Digest
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#5A6570]">
              Board: <span className="font-semibold text-[#182026]">{board.title}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary drawer"
            className="rounded-lg p-1.5 text-[#5A6570] transition hover:bg-[#E5E0D8]/60 hover:text-[#182026]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="atom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* Source badge + refresh */}
          <div className="flex items-center justify-between gap-2">
            {activeDigest?.source === 'groq' || activeDigest?.source === 'gemini' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4C8BC] bg-[#FDF3EE] px-3 py-1 text-xs font-semibold text-[#B84A2A]">
                <Sparkles className="h-3.5 w-3.5 text-[#D95D39]" />
                <span>
                  {activeDigest.source === 'groq'
                    ? `Groq AI Standup (${activeDigest.model || 'Llama 3.3 70B'})`
                    : 'Gemini AI Standup'}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0D8] bg-[#F4F2EE] px-3 py-1 text-xs font-semibold text-[#5A6570]">
                <Cpu className="h-3.5 w-3.5" />
                <span>Local Deterministic Analyzer</span>
              </span>
            )}

            <button
              type="button"
              onClick={generateSummary}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#182026] transition hover:bg-[#F4F2EE] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#5A6570] ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Analyzing...' : 'Refresh'}</span>
            </button>
          </div>

          {/* KPI Strip */}
          {activeDigest?.metrics && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Completion
                </div>
                <div className="mt-1 text-lg font-bold text-[#1F4E37]">
                  {activeDigest.metrics.completionRate}%
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Active
                </div>
                <div className="mt-1 text-lg font-bold text-[#182026]">
                  {activeDigest.metrics.activeCards}
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Overdue
                </div>
                <div
                  className={`mt-1 text-lg font-bold ${
                    activeDigest.metrics.overdueCount > 0
                      ? 'text-[#9E351B]'
                      : 'text-[#5A6570]'
                  }`}
                >
                  {activeDigest.metrics.overdueCount}
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Crit / High
                </div>
                <div className="mt-1 text-lg font-bold text-[#7A5112]">
                  {activeDigest.metrics.criticalHighActive}
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Executive Pulse */}
          <section className="rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#182026]">
              <Activity className="h-4 w-4 text-[#264653]" />
              <span>1. Executive Pulse</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-[#5A6570]">
              {activeDigest?.executivePulse.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#264653]" />
                  <span className="text-[#182026]">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 2: Bottlenecks & Risks */}
          <section className="rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#182026]">
              <AlertOctagon className="h-4 w-4 text-[#9E351B]" />
              <span>2. Bottlenecks &amp; Risks</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-[#5A6570]">
              {activeDigest?.bottlenecksAndRisks.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D95D39]" />
                  <span className="text-[#182026]">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 3: Recommended Next Actions */}
          <section className="rounded-xl border border-[#E5E0D8] bg-[#F4F2EE] p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#182026]">
              <ListChecks className="h-4 w-4 text-[#1F4E37]" />
              <span>3. Recommended Next Actions</span>
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-[#5A6570]">
              {activeDigest?.recommendedNextActions.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2D6A4F]" />
                  <span className="text-[#182026]">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E5E0D8] bg-[#F4F2EE] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#182026] transition hover:bg-[#FAF8F5]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#1F4E37]" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#5A6570]" />
                <span>Copy Standup Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#D95D39] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  )
}
