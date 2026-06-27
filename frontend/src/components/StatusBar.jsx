export default function StatusBar({ status }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2 border-b border-white/5 text-xs font-mono">
      <span className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        <span className="text-zinc-400">{status.provider}</span>
      </span>
      <span className="text-white/10">/</span>
      <span className="text-zinc-500">{status.model}</span>
      <span className="text-white/10">/</span>
      <span className="text-zinc-500">
        {status.doc_count > 0
          ? `${status.doc_count.toLocaleString()} docs`
          : "no index"}
      </span>
    </div>
  )
}