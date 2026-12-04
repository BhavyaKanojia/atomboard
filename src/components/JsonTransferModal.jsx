import { useEffect, useState } from 'react'
import { Check, Copy, Download, FileUp, Upload, X } from 'lucide-react'

export default function JsonTransferModal({ isOpen, onClose, state, onImport }) {
  const [activeTab, setActiveTab] = useState('export')
  const [importText, setImportText] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setErrorMsg('')
    setSuccessMsg('')
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const formattedJson = JSON.stringify(state, null, 2)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formattedJson)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setErrorMsg('Clipboard access was denied by the browser.')
    }
  }

  function handleDownload() {
    const blob = new Blob([formattedJson], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const dateStamp = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `atomboard-backup-${dateStamp}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImportText(String(reader.result || ''))
      setErrorMsg('')
    }
    reader.readAsText(file)
  }

  function handleImportSubmit(e) {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    try {
      const parsed = JSON.parse(importText)
      onImport(parsed)
      setSuccessMsg('Workspace imported successfully.')
      setTimeout(() => {
        onClose()
      }, 650)
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid JSON payload.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/20 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export or Import AtomBoard JSON"
        className="glass-modal w-full max-w-2xl rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Export / Import Workspace JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close JSON modal"
            className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-black/5 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-black/[0.06] px-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('export')
              setErrorMsg('')
              setSuccessMsg('')
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              activeTab === 'export'
                ? 'border-zinc-900 text-zinc-900'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('import')
              setErrorMsg('')
              setSuccessMsg('')
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              activeTab === 'import'
                ? 'border-zinc-900 text-zinc-900'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Import JSON
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'export' ? (
            <div className="space-y-3">
              <p className="text-xs text-zinc-500">
                Full portable snapshot of all boards, lists, cards, and active board state (
                <code className="font-mono text-zinc-700">atomboard_state_v1</code>).
              </p>
              <textarea
                readOnly
                rows={12}
                value={formattedJson}
                className="glass-input atom-scrollbar w-full rounded-xl p-3 font-mono text-xs text-zinc-700"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-500">
                  Paste an exported JSON snapshot or upload a <code className="font-mono">.json</code> file.
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950">
                  <FileUp className="h-3.5 w-3.5" />
                  <span>Choose File</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={11}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{"version": 1, "activeBoardId": "...", "boards": [...], "lists": {...}, "cards": {...}}'
                className="glass-input atom-scrollbar w-full rounded-xl p-3 font-mono text-xs text-zinc-900 placeholder:text-zinc-400"
              />

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="rounded-xl border border-emerald-600/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700">
                  {successMsg}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-black/[0.08] bg-white/75 px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-white hover:text-zinc-950"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!importText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import &amp; Replace</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
