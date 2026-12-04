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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export or Import AtomBoard JSON"
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-base font-bold text-slate-100">
            Export / Import Workspace JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close JSON modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 px-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('export')
              setErrorMsg('')
              setSuccessMsg('')
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              activeTab === 'export'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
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
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Import JSON
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'export' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Full portable snapshot of all boards, lists, cards, and active board state (
                <code className="font-mono text-slate-300">atomboard_state_v1</code>).
              </p>
              <textarea
                readOnly
                rows={12}
                value={formattedJson}
                className="atom-scrollbar w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-300 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-400">
                  Paste an exported JSON snapshot or upload a <code className="font-mono">.json</code> file.
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700">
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
                className="atom-scrollbar w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
              />

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-2 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!importText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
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
