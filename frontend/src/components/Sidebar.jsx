import { useState, useEffect, useCallback } from "react"
import { fetchPapers, fetchConversations, deleteConversation } from "../api/client"

function PapersPanel({ refresh }) {
    const [papers, setPapers] = useState([])
    const [open, setOpen] = useState(false)

    useEffect(() => {
        fetchPapers().then(setPapers).catch(() => { })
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

function ConversationItem({ conv, isActive, onSelect, onDelete }) {
    const [hovering, setHovering] = useState(false)

    return (
        <div
            className={`group relative flex items-center px-4 py-2.5 text-xs transition-colors cursor-pointer ${
                isActive
                    ? "bg-indigo-500/10 text-indigo-300"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/3"
            }`}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            onClick={() => onSelect(conv.id)}
        >
            <div className="flex-1 min-w-0">
                <span className="block truncate">{conv.title}</span>
                <span className="block text-zinc-700 font-mono mt-0.5">
                    {new Date(conv.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
            </div>
            {hovering && (
                <button
                    onClick={(e) => { e.stopPropagation(); onDelete(conv.id) }}
                    className="shrink-0 ml-2 text-zinc-700 hover:text-red-400 transition-colors"
                    title="Delete"
                >
                    ×
                </button>
            )}
        </div>
    )
}

export default function Sidebar({ activeConversationId, onSelect, onNew, onIngest, onEval, indexRefresh }) {
    const [conversations, setConversations] = useState([])

    const reload = useCallback(() => {
        fetchConversations().then(setConversations).catch(() => { })
    }, [])

    useEffect(() => { reload() }, [activeConversationId])

    useEffect(() => {
        const id = setInterval(reload, 3000)
        return () => clearInterval(id)
    }, [reload])

    async function handleDelete(convId) {
        await deleteConversation(convId)
        reload()
        if (convId === activeConversationId) onNew()
    }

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
                {conversations.length === 0 && (
                    <p className="px-4 py-3 text-xs text-zinc-600">No conversations yet.</p>
                )}
                {conversations.map((conv) => (
                    <ConversationItem
                        key={conv.id}
                        conv={conv}
                        isActive={activeConversationId === conv.id}
                        onSelect={onSelect}
                        onDelete={handleDelete}
                    />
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