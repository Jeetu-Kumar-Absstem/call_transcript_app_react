import { useState } from 'react'

const SECTION_COLORS = {
  customer:       { card: 'border-blue-800/40 bg-blue-950/30',   label: 'text-blue-400'   },
  requirement:    { card: 'border-purple-800/40 bg-purple-950/30', label: 'text-purple-400' },
  existing_setup: { card: 'border-teal-800/40 bg-teal-950/30',   label: 'text-teal-400'   },
  commercial:     { card: 'border-amber-800/40 bg-amber-950/30', label: 'text-amber-400'  },
  follow_up:      { card: 'border-green-800/40 bg-green-950/30', label: 'text-green-400'  },
}

const SECTION_LABELS = {
  customer: 'Customer',
  requirement: 'Requirement',
  existing_setup: 'Existing Setup',
  commercial: 'Commercial',
  follow_up: 'Follow-up',
}

function CopyButton({ getText }) {
  const [copied, setCopied] = useState(false)
  const handle = () => {
    navigator.clipboard.writeText(getText()).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <button
      onClick={handle}
      className="text-xs text-slate-400 hover:text-electric-400 border border-navy-700 hover:border-electric-600 rounded-lg px-3 py-1 font-mono transition-all active:scale-95"
    >
      {copied ? '✓ copied' : 'copy'}
    </button>
  )
}

function InfoCard({ sectionKey, data }) {
  const entries = Object.entries(data).filter(([, v]) => v !== null && v !== false && v !== '')
  if (!entries.length) return null
  const { card, label } = SECTION_COLORS[sectionKey] || SECTION_COLORS.customer

  return (
    <div className={`border ${card} rounded-xl p-4`}>
      <p className={`text-xs font-mono ${label} mb-2.5`}>
        {(SECTION_LABELS[sectionKey] || sectionKey).toUpperCase()}
      </p>
      <dl className="space-y-1.5">
        {entries.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="text-xs text-slate-500 font-mono w-28 shrink-0">{k.replace(/_/g, ' ')}</dt>
            <dd className="text-xs text-slate-300 break-words">{String(v)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function ResultsPanel({ transcript, extracted, onReset }) {
  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
  }

  return (
    <div className="space-y-5 animate-fade-up">

      {/* Top action bar */}
      <div className="flex items-center justify-between bg-navy-900 border border-navy-700 rounded-2xl px-6 py-3.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-mono text-emerald-400 font-medium">Analysis Complete ✓</span>
        </div>
        <button
          onClick={onReset}
          className="bg-electric-600 hover:bg-electric-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-electric-600/20 active:scale-95"
        >
          <svg width="12" height="12" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Analyse Another Link
        </button>
      </div>

      {/* Transcript */}
      <div className="bg-navy-900 border border-navy-700 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-200 flex items-center gap-2 text-sm">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24">
              <path stroke="#4da6ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                d="M8 10h8M8 14h5M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
            </svg>
            Transcript
          </h3>
          <CopyButton getText={() => transcript} />
        </div>
        <div className="bg-navy-950 rounded-xl p-4 text-sm font-mono text-slate-300 leading-relaxed max-h-60 overflow-y-auto custom-scroll whitespace-pre-wrap">
          {transcript}
        </div>
      </div>

      {/* Extracted info */}
      {extracted && (
        <div className="bg-navy-900 border border-navy-700 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-200 flex items-center gap-2 text-sm">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24">
                <path stroke="#4da6ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
              </svg>
              Extracted Information
            </h3>
            <div className="flex gap-2">
              <CopyButton getText={() => JSON.stringify(extracted, null, 2)} />
              <button
                onClick={() => downloadFile(JSON.stringify(extracted, null, 2), 'extracted.json', 'application/json')}
                className="text-xs text-slate-400 hover:text-electric-400 border border-navy-700 hover:border-electric-600 rounded-lg px-3 py-1 font-mono transition-all active:scale-95"
              >
                ↓ json
              </button>
            </div>
          </div>

          {/* Summary */}
          {extracted.summary && (
            <div className="mb-4 bg-navy-800 border border-navy-600 rounded-xl p-4">
              <p className="text-xs text-electric-400 font-mono mb-1">Summary</p>
              <p className="text-sm text-slate-300 leading-relaxed">{extracted.summary}</p>
            </div>
          )}

          {/* Section cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            {Object.keys(SECTION_COLORS).map((key) =>
              extracted[key] ? (
                <InfoCard key={key} sectionKey={key} data={extracted[key]} />
              ) : null
            )}
          </div>

          {/* Raw JSON collapsible */}
          <details className="group">
            <summary className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer font-mono transition-colors select-none">
              ▸ raw json
            </summary>
            <div className="mt-2 bg-navy-950 rounded-xl p-4 text-xs font-mono text-slate-400 leading-relaxed max-h-80 overflow-y-auto custom-scroll whitespace-pre">
              {JSON.stringify(extracted, null, 2)}
            </div>
          </details>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          onClick={() => downloadFile(transcript, 'transcript.txt', 'text/plain')}
          className="flex-1 border border-navy-700 hover:border-electric-600 text-slate-300 hover:text-white font-mono text-xs px-5 py-3 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          ↓ Download Transcript (.txt)
        </button>
        <button
          onClick={onReset}
          className="flex-1 bg-electric-600 hover:bg-electric-500 text-white font-semibold text-xs px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-electric-600/20 active:scale-95"
        >
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Analyse Another Link
        </button>
      </div>
    </div>
  )
}
