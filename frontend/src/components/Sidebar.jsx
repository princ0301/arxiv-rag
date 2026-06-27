import { useState, useEffect } from "react"
import { fetchPapers } from "../api/client"

function PapersPanel({ refresh }) {
    const [papers, setPapers] = useState([])
    const [open, setOpen] = useState(false)

    useEffect(() => {
        fetchPapers().then(setPapers).catch(() => {})
    }, [refresh])

    if (papers.length === 0) return null

    return (
        <div className="border-t border-white/5">
            <button
                onClick={() => setOpen((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
                <span className="font-mono">index ({papers.length})</span>
                <span className="text-zinc-700">{open ? "▲" : "▼"}</span>
            </button>
            {open && (
                <div className="max-h-48 overflow-y-auto px-3 pb-2 flex flex-col gap-1">
                    {papers.map((p) => (
                        <a
                            key={p.doc_id}
                            href={`https://arxiv.org/abs/${p.doc_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-2 py-1.5 rounded text-xs text-zinc-600 hover:text-zinc-300 hover:bg-white/3 transition-all"
                        >
                            <span className="block truncate">{p.title}</span>
                            <span className="text-zinc-700 font-mono">{p.date?.slice(0, 4)}</span>
                        </a>
                    ))}
                </div>
            )}
        </div>
    )
}

export default function Sidebar({ history, activeId, onSelect, onNew, onIngest, onEval, indexRefresh }) {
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

            <PapersPanel refresh={indexRefresh} />

            <div className="px-4 py-3 border-t border-white/5 flex flex-col gap-2">
                <button
                    onClick={onIngest}
                    className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-white/8 text-zinc-400 hover:text-white hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all text-left"
                >
                    + ingest papers
                </button>
                <button
                    onClick={onEval}
                    className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-white/8 text-zinc-400 hover:text-white hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all text-left"
                >
                    ∿ eval harness
                </button>
                <p className="text-xs text-zinc-700 font-mono">v0.1.0</p>
            </div>
        </aside>
    )
}