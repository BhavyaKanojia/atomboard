import { useEffect, useState } from 'react'
import { Check, Copy, Download, FileUp, Lock, Upload, X } from 'lucide-react'

export default function JsonTransferModal({ isOpen, onClose, state, permissions, onImport }) {
  const canImport = permissions ? permissions.canImport : true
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182026]/45 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export or Import AtomBoard JSON"
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#E5E0D8] bg-[#FFFFFF] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-5 py-4">
          <h2 className="text-base font-bold text-[#182026]">
            Export / Import Workspace JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close JSON modal"
            className="rounded-lg p-1.5 text-[#5A6570] transition hover:bg-[#E5E0D8]/60 hover:text-[#182026]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#E5E0D8] bg-[#FFFFFF] px-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('export')
              setErrorMsg('')
              setSuccessMsg('')
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'export'
                ? 'border-[#D95D39] text-[#D95D39]'
                : 'border-transparent text-[#5A6570] hover:text-[#182026]'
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
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'import'
                ? 'border-[#D95D39] text-[#D95D39]'
                : 'border-transparent text-[#5A6570] hover:text-[#182026]'
            }`}
          >
            Import JSON
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'export' ? (
            <div className="space-y-3">
              <p className="text-xs text-[#5A6570]">
                Full portable snapshot of all boards, lists, cards, and active board state (
                <code className="font-mono text-[#182026]">atomboard_state_v2</code>).
              </p>
              <textarea
                readOnly
                rows={12}
                value={formattedJson}
                className="atom-input atom-scrollbar w-full rounded-lg bg-[#FAF8F5] p-3 font-mono text-xs text-[#182026]"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#F4F2EE] px-3 py-2 text-xs font-semibold text-[#182026] transition hover:bg-[#EAE6DF]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1F4E37]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#5A6570]" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#D95D39] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
          ) : !canImport ? (
            <div className="space-y-4 py-4">
              <div className="flex items-start gap-3 rounded-xl border border-[#CBDCE5] bg-[#E6EEF3] p-4 text-xs text-[#264653]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">Owner Access Required</div>
                  <p className="mt-1 leading-relaxed">
                    Importing and replacing workspace JSON is restricted to the <strong>Owner</strong> role. You can still export a backup snapshot from the Export JSON tab.
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md bg-[#D95D39] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B84A2A]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#5A6570]">
                  Paste an exported JSON snapshot or upload a <code className="font-mono text-[#182026]">.json</code> file.
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#F4F2EE] px-3 py-1.5 text-xs font-semibold text-[#182026] transition hover:bg-[#EAE6DF]">
                  <FileUp className="h-3.5 w-3.5 text-[#5A6570]" />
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
                className="atom-input atom-scrollbar w-full rounded-lg bg-[#FAF8F5] p-3 font-mono text-xs text-[#182026] placeholder:text-[#5A6570]/60"
              />

              {errorMsg && (
                <div className="rounded-lg border border-[#F4C8BC] bg-[#FCE8E3] px-3 py-2 text-xs font-medium text-[#9E351B]">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="rounded-lg border border-[#C5DEC9] bg-[#E3EFE6] px-3 py-2 text-xs font-medium text-[#1F4E37]">
                  {successMsg}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[#E5E0D8] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#5A6570] transition hover:bg-[#F4F2EE] hover:text-[#182026]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!importText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#D95D39] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B84A2A] disabled:opacity-50"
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
