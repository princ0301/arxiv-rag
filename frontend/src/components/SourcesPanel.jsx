import SourceCard from "./SourceCard"

function EmptySourcesState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center px-6">
      <p className="text-xs text-zinc-700 font-mono">sources appear here</p>
    </div>
  )
}

export default function SourcesPanel({ sources }) {
  return (
    <aside className="w-80 shrink-0 flex flex-col border-l border-white/5">
      <div className="px-4 py-3 border-b border-white/5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-zinc-500">sources</span>
          {sources.length > 0 && (
            <span className="text-xs font-mono text-zinc-600">
              {sources.length} chunks
            </span>
          )}
        </div>
      </div>

      {sources.length === 0 ? (
        <EmptySourcesState />
      ) : (
        <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2">
          {sources.map((source, i) => (
            <SourceCard key={source.id} source={source} index={i} />
          ))}
        </div>
      )}
    </aside>
  )
}