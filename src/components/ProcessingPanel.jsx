const STEP_STYLES = {
  waiting: 'bg-navy-800 border-navy-600 text-slate-500',
  active:  'bg-blue-950/40 border-blue-700/60 text-electric-400',
  done:    'bg-green-950/40 border-green-700/60 text-green-400',
}

function StepPill({ label, state }) {
  return (
    <div className={`border text-xs font-mono px-3 py-1 rounded-full transition-all ${STEP_STYLES[state]}`}>
      {label}
    </div>
  )
}

export default function ProcessingPanel({ steps, statusText }) {
  return (
    <div className="bg-navy-900 border border-navy-700 rounded-2xl p-6 mb-6 animate-fade-up">
      {/* Waveform */}
      <div className="flex items-center justify-center gap-1.5 mb-6 h-10">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="wave-bar w-[3px] rounded-sm bg-electric-500"
          />
        ))}
      </div>

      {/* Steps */}
      <div className="flex gap-2 flex-wrap justify-center mb-4">
        <StepPill label="① Download"  state={steps.download}  />
        <StepPill label="② Transcribe" state={steps.transcribe} />
        <StepPill label="③ Extract"   state={steps.extract}   />
      </div>

      <p className="text-center text-sm text-electric-400 font-mono">{statusText}</p>
    </div>
  )
}
