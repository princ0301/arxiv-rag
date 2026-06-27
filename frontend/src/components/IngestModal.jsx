import { useState } from "react"
import { streamIngest } from "../api/client"

export default function IngestModal({ onClose, onComplete }) {
    const [query, setQuery] = useState("retrieval augmented generation")
    const [maxResults, setMaxResults] = useState(50)
    const [chunkStrategy, setChunkStrategy] = useState("fixed")
    const [logs, setLogs] = useState([])
    const [progress, setProgress] = useState(0)
    const [running, setRunning] = useState(false)
    const [done, setDone] = useState(false)

    function addLog(msg) {
        setLogs((prev) => [...prev, msg])
    }

    async function start() {
        setRunning(true)
        setDone(false)
        setLogs([])
        setProgress(0)

        await streamIngest(
            query,
            maxResults,
            chunkStrategy,
            (msg, pct) => {
                addLog(msg)
                setProgress(pct)
            },
            (docCount) => {
                addLog(`Index ready — ${docCount.toLocaleString()} vectors`)
                setProgress(100)
                setRunning(false)
                setDone(true)
                onComplete(docCount)
            },
            (err) => {
                addLog(`Error: ${err}`)
                setRunning(false)
            }
        )
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-[#12121a] border border-white/8 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
                    <span className="text-sm font-semibold text-white">Ingest papers</span>
                    <button
                        onClick={onClose}
                        disabled={running}
                        className="text-zinc-500 hover:text-white transition-colors disabled:opacity-30 text-lg leading-none"
                    >
                        ×
                    </button>
                </div>

                <div className="px-5 py-4 flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-zinc-500 font-mono">ArXiv query</label>
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            disabled={running}
                            className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono outline-none focus:border-indigo-500/40 disabled:opacity-40"
                        />
                    </div>

                    <div className="flex gap-4">
                        <div className="flex flex-col gap-1.5 flex-1">
                            <label className="text-xs text-zinc-500 font-mono">Max papers</label>
                            <input
                                type="number"
                                value={maxResults}
                                onChange={(e) => setMaxResults(Number(e.target.value))}
                                disabled={running}
                                min={1}
                                max={500}
                                className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono outline-none focus:border-indigo-500/40 disabled:opacity-40"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 flex-1">
                            <label className="text-xs text-zinc-500 font-mono">Chunk strategy</label>
                            <select
                                value={chunkStrategy}
                                onChange={(e) => setChunkStrategy(e.target.value)}
                                disabled={running}
                                className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono outline-none focus:border-indigo-500/40 disabled:opacity-40"
                            >
                                <option value="fixed">fixed</option>
                                <option value="semantic">semantic</option>
                            </select>
                        </div>
                    </div>

                    {(running || logs.length > 0) && (
                        <div className="flex flex-col gap-2">
                            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                                    style={{ width: `${Math.max(0, progress)}%` }}
                                />
                            </div>
                            <div className="bg-black/30 rounded-lg p-3 h-36 overflow-y-auto flex flex-col gap-1">
                                {logs.map((log, i) => (
                                    <span key={i} className="text-xs font-mono text-zinc-400">
                                        <span className="text-indigo-500 mr-2">›</span>{log}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-5 py-4 border-t border-white/5 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={running}
                        className="px-4 py-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors disabled:opacity-30"
                    >
                        cancel
                    </button>
                    <button
                        onClick={done ? onClose : start}
                        disabled={running || !query.trim()}
                        className="px-4 py-2 text-xs font-mono rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                        {running ? "running..." : done ? "close" : "start ingestion"}
                    </button>
                </div>
            </div>
        </div>
    )
}