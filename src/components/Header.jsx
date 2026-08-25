export default function Header() {
  return (
    <header className="border-b border-navy-800 bg-navy-900/80 backdrop-blur sticky top-0 z-20">
      <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-electric-600 flex items-center justify-center">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
              <path fill="white" d="M12 2a10 10 0 100 20A10 10 0 0012 2zm0 2a8 8 0 110 16A8 8 0 0112 4zm-1 4v5l4 2.5-.7 1.2L9 14V8h2z" />
            </svg>
          </div>
          <div>
            <span className="font-semibold text-white tracking-tight">ABSSTEM</span>
            <span className="ml-2 text-slate-400 text-sm font-light">Call Intelligence</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
          Whisper large-v3 · Mistral 7B
        </div>
      </div>
    </header>
  )
}
