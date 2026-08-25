import { useState } from 'react'
import Header from './components/Header'
import ProcessingPanel from './components/ProcessingPanel'
import ErrorBanner from './components/ErrorBanner'
import ResultsPanel from './components/ResultsPanel'
import { downloadAudio, transcribeAudio, extractInfo, classifyError } from './lib/hf'

const INITIAL_STEPS = { download: 'waiting', transcribe: 'waiting', extract: 'waiting' }

export default function App() {
  const [url, setUrl]           = useState('')
  const [skipLLM, setSkipLLM]   = useState(false)
  const [phase, setPhase]       = useState('idle') // idle | processing | done
  const [steps, setSteps]       = useState(INITIAL_STEPS)
  const [statusText, setStatus] = useState('')
  const [error, setError]       = useState(null)   // { title, body }
  const [transcript, setTranscript] = useState('')
  const [extracted, setExtracted]   = useState(null)

  const setStep = (key, state) =>
    setSteps((prev) => ({ ...prev, [key]: state }))

  const reset = () => {
    setUrl('')
    setPhase('idle')
    setSteps(INITIAL_STEPS)
    setStatus('')
    setError(null)
    setTranscript('')
    setExtracted(null)
  }

  const validate = () => {
    const cleanedUrl = url.trim()
    if (!cleanedUrl) return { title: 'Missing URL', body: 'Paste a TelephonyCloud recording URL first.' }
    if (!cleanedUrl.startsWith('http://') && !cleanedUrl.startsWith('https://')) return { title: 'Invalid URL', body: 'The URL must start with http:// or https://' }
    const token = (import.meta.env.VITE_HF_TOKEN || '').trim()
    if (!token || token === 'hf_your_token_here')
      return { title: 'Token Not Configured', body: 'Set VITE_HF_TOKEN in your .env file and restart the dev server.' }
    if (!token.startsWith('hf_'))
      return { title: 'Invalid Token Format', body: 'HuggingFace tokens start with "hf_". Check your .env file.' }
    return null
  }

  const run = async () => {
    const validationErr = validate()
    if (validationErr) { setError(validationErr); return }

    setError(null)
    setPhase('processing')
    setSteps(INITIAL_STEPS)

    try {
      // 1. Download
      setStatus('Downloading audio...')
      setStep('download', 'active')
      const buffer = await downloadAudio(url.trim())
      setStep('download', 'done')

      // 2. Transcribe
      setStatus('Sending to Whisper large-v3... (may take 1–2 min if cold)')
      setStep('transcribe', 'active')
      const text = await transcribeAudio(buffer)
      setTranscript(text)
      setStep('transcribe', 'done')

      // 3. Extract (optional)
      let info = null
      if (!skipLLM) {
        setStatus('Extracting intelligence via Mistral 7B...')
        setStep('extract', 'active')
        info = await extractInfo(text)
        setExtracted(info)
        setStep('extract', info ? 'done' : 'waiting')
      }

      setStatus('Complete ✓')
      setPhase('done')
    } catch (e) {
      setError(classifyError(e))
      setPhase('idle')
      setSteps(INITIAL_STEPS)
    }
  }

  const isProcessing = phase === 'processing'

  return (
    <div className="min-h-screen text-slate-200">
      <Header />

      <main className="max-w-4xl mx-auto px-6 py-10">

        {/* Hero */}
        <div className="mb-10">
          <p className="text-xs font-mono uppercase tracking-widest text-electric-400 mb-3">
            AI-Powered Transcription
          </p>
          <h1 className="text-3xl font-bold text-white leading-tight mb-2">
            Drop a call URL.<br />
            <span className="text-electric-400">Get structured intelligence.</span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
            Transcribes TelephonyCloud recordings via HuggingFace Whisper, then extracts customer
            requirements, commercial intent, and follow-up actions.
          </p>
        </div>

        {/* Input card */}
        {phase !== 'done' && (
          <div className="bg-navy-900 border border-navy-700 rounded-2xl p-6 mb-6">
            <label className="block text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24">
                <path stroke="#4da6ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
              </svg>
              Recording URL
            </label>

            <div className="flex gap-3 mb-4">
              <div className="relative flex-1">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isProcessing && run()}
                  placeholder="https://telephonycloud.co.in/recordings/..."
                  disabled={isProcessing}
                  className="url-input w-full bg-navy-800 border border-navy-600 rounded-xl px-4 py-3 pr-10 text-sm text-slate-200 placeholder-slate-600 transition-all disabled:opacity-50"
                />
                {url && !isProcessing && (
                  <button
                    onClick={() => setUrl('')}
                    title="Clear link"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 font-bold text-xs p-1"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button
                onClick={run}
                disabled={isProcessing}
                className="bg-electric-600 hover:bg-electric-500 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl text-sm transition-all flex items-center gap-2 whitespace-nowrap"
              >
                {isProcessing ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-white animate-pulseDot" />
                    Processing...
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" fill="white" viewBox="0 0 24 24">
                      <polygon points="5,3 19,12 5,21" />
                    </svg>
                    Analyse
                  </>
                )}
              </button>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={skipLLM}
                  onChange={(e) => setSkipLLM(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-navy-700 peer-checked:bg-electric-600 rounded-full transition-colors border border-navy-600 peer-checked:border-electric-500" />
                <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-4" />
              </div>
              <span className="text-sm text-slate-400">Skip LLM extraction (transcription only)</span>
            </label>

            <p className="text-xs text-slate-500 mt-3">
              Supports WAV files · Must be a direct, publicly accessible audio URL
            </p>
          </div>
        )}

        {/* Error */}
        {error && <ErrorBanner title={error.title} body={error.body} onReset={reset} />}

        {/* Processing */}
        {isProcessing && <ProcessingPanel steps={steps} statusText={statusText} />}

        {/* Results */}
        {phase === 'done' && (
          <ResultsPanel
            transcript={transcript}
            extracted={extracted}
            onReset={reset}
          />
        )}

      </main>

      <footer className="border-t border-navy-800 mt-16 py-6">
        <p className="text-center text-xs text-slate-600 font-mono">
          ABSSTEM Technologies · Powered by HuggingFace Inference API · No data stored
        </p>
      </footer>
    </div>
  )
}
