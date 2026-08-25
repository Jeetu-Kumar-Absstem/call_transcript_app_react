export default function ErrorBanner({ title, body }) {
  if (!title) return null
  return (
    <div className="mb-6 animate-fade-up">
      <div className="bg-red-950/60 border border-red-800/60 rounded-xl px-5 py-4 flex gap-3 items-start">
        <svg className="mt-0.5 shrink-0" width="16" height="16" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" stroke="#f87171" strokeWidth="2" />
          <path stroke="#f87171" strokeWidth="2" strokeLinecap="round" d="M12 8v4M12 16h.01" />
        </svg>
        <div>
          <p className="text-sm font-semibold text-red-300">{title}</p>
          <p className="text-xs text-red-400 mt-0.5 leading-relaxed">{body}</p>
        </div>
      </div>
    </div>
  )
}
