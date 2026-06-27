export default function Sidebar({ history, activeId, onSelect, onNew, onIngest }) {
    return (
        <aside className="w-56 shrink-0 flex flex-col border-r border-white/5 bg-[#0e0e16]">
            <div className="px-4 py-4 border-b border-white/5">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white tracking-tight">arxiv-rag</span>
                    <button
                        onClick={onNew}
                        className="text-zinc-500 hover:text-white transition-colors text-lg leading-none"
                        title="New chat"
                    >
                        +
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
                {history.length === 0 && (
                    <p className="px-4 py-3 text-xs text-zinc-600">No conversations yet.</p>
                )}
                {history.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => onSelect(item.id)}
                        className={`w-full text-left px-4 py-2.5 text-xs transition-colors truncate ${
                            activeId === item.id
                                ? "bg-indigo-500/10 text-indigo-300"
                                : "text-zinc-500 hover:text-zinc-300 hover:bg-white/3"
                        }`}
                    >
                        <span className="block truncate">{item.query}</span>
                        <span className="block text-zinc-600 mt-0.5">{item.timestamp}</span>
                    </button>
                ))}
            </div>

            <div className="px-4 py-3 border-t border-white/5 flex flex-col gap-2">
                <button
                    onClick={onIngest}
                    className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-white/8 text-zinc-400 hover:text-white hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all text-left"
                >
                    + ingest papers
                </button>
                <p className="text-xs text-zinc-700 font-mono">v0.1.0</p>
            </div>
        </aside>
    )
}