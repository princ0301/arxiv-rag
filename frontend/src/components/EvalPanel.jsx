import { useState, useEffect } from "react"
import { streamGenerate, streamRunEval, fetchEvalResults, fetchEvalDataset } from "../api/client"

function MetricCard({ label, value, description }) {
    const pct = Math.round((value || 0) * 100)
    const color = pct >= 75 ? "text-emerald-400" : pct >= 50 ? "text-indigo-400" : "text-amber-400"
    return (
        <div className="p-4 rounded-lg border border-white/5 bg-white/2 flex flex-col gap-1">
            <span className="text-xs text-zinc-500 font-mono">{label}</span>
            <span className={`text-2xl font-mono font-semibold ${color}`}>{pct}%</span>
            <span className="text-xs text-zinc-600">{description}</span>
        </div>
    )
}

function ProgressLog({ logs, progress }) {
    return (
        <div className="flex flex-col gap-2">
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                <div
                    className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                    style={{ width: `${Math.max(0, progress)}%` }}
                />
            </div>
            <div className="bg-black/30 rounded-lg p-3 h-32 overflow-y-auto flex flex-col gap-1">
                {logs.map((log, i) => (
                    <span key={i} className="text-xs font-mono text-zinc-400">
                        <span className="text-indigo-500 mr-2">›</span>{log}
                    </span>
                ))}
            </div>
        </div>
    )
}

export default function EvalPanel({ onClose }) {
    const [tab, setTab] = useState("results")
    const [results, setResults] = useState(null)
    const [datasetCount, setDatasetCount] = useState(0)
    const [logs, setLogs] = useState([])
    const [progress, setProgress] = useState(0)
    const [running, setRunning] = useState(false)

    useEffect(() => {
        fetchEvalResults().then(setResults).catch(() => { })
        fetchEvalDataset().then((d) => setDatasetCount(d.length)).catch(() => { })
    }, [])

    function addLog(msg) { setLogs((p) => [...p, msg]) }

    async function handleGenerate() {
        setRunning(true); setLogs([]); setProgress(0)
        await streamGenerate(2, 50,
            (msg, pct) => { addLog(msg); setProgress(pct) },
            (ev) => { addLog(`Done — ${ev.count} pairs generated`); setProgress(100); setDatasetCount(ev.count); setRunning(false) },
            (err) => { addLog(`Error: ${err}`); setRunning(false) }
        )
    }

    async function handleRun(retrievalOnly) {
        setRunning(true); setLogs([]); setProgress(0)
        await streamRunEval(retrievalOnly,
            (msg, pct) => { addLog(msg); setProgress(pct) },
            (ev) => {
                addLog("Eval complete")
                setProgress(100)
                setResults(ev.results)
                setRunning(false)
            },
            (err) => { addLog(`Error: ${err}`); setRunning(false) }
        )
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-2xl bg-[#12121a] border border-white/8 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
                    <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold text-white">eval harness</span>
                        <div className="flex gap-1">
                            {["results", "generate", "run"].map((t) => (
                                <button
                                    key={t}
                                    onClick={() => setTab(t)}
                                    className={`px-3 py-1 text-xs font-mono rounded-md transition-colors ${tab === t ? "bg-indigo-500/20 text-indigo-300" : "text-zinc-500 hover:text-zinc-300"}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors text-lg leading-none">×</button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5">
                    {tab === "results" && (
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-zinc-500 font-mono">
                                    dataset: {datasetCount} Q&A pairs
                                </span>
                                {results && (
                                    <span className="text-xs text-zinc-600 font-mono">last run results</span>
                                )}
                            </div>

                            {!results && (
                                <div className="text-center py-12">
                                    <p className="text-xs text-zinc-600 font-mono">no results yet</p>
                                    <p className="text-xs text-zinc-700 mt-1">generate a dataset, then run eval</p>
                                </div>
                            )}

                            {results?.retrieval && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-xs text-zinc-500 font-mono">retrieval</span>
                                    <div className="grid grid-cols-2 gap-3">
                                        <MetricCard
                                            label="Recall@5"
                                            value={results.retrieval["recall@5"]}
                                            description="Source doc in top-5 retrieved chunks"
                                        />
                                        <MetricCard
                                            label="MRR"
                                            value={results.retrieval.mrr}
                                            description="Mean reciprocal rank of source doc"
                                        />
                                    </div>
                                </div>
                            )}

                            {results?.generation && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-xs text-zinc-500 font-mono">generation</span>
                                    <div className="grid grid-cols-2 gap-3">
                                        <MetricCard
                                            label="Faithfulness"
                                            value={results.generation.faithfulness}
                                            description="Answer grounded in retrieved context"
                                        />
                                        <MetricCard
                                            label="Answer Relevance"
                                            value={results.generation.answer_relevance}
                                            description="Answer addresses the question"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {tab === "generate" && (
                        <div className="flex flex-col gap-4">
                            <p className="text-xs text-zinc-500 leading-relaxed">
                                Generate question-answer pairs from ingested papers using the LLM.
                                These pairs are used as ground truth for evaluation.
                                Currently have <span className="text-zinc-300">{datasetCount}</span> pairs.
                            </p>
                            {(running || logs.length > 0) && <ProgressLog logs={logs} progress={progress} />}
                            <button
                                onClick={handleGenerate}
                                disabled={running}
                                className="px-4 py-2 text-xs font-mono rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                {running ? "generating..." : "generate 50 Q&A pairs"}
                            </button>
                        </div>
                    )}

                    {tab === "run" && (
                        <div className="flex flex-col gap-4">
                            <p className="text-xs text-zinc-500 leading-relaxed">
                                Run evaluation against the dataset. Retrieval-only is fast (~30s).
                                Full eval includes generation metrics and takes longer.
                            </p>
                            {datasetCount === 0 && (
                                <p className="text-xs text-amber-500 font-mono">
                                    no dataset found — generate one first
                                </p>
                            )}
                            {(running || logs.length > 0) && <ProgressLog logs={logs} progress={progress} />}
                            <div className="flex gap-3">
                                <button
                                    onClick={() => handleRun(true)}
                                    disabled={running || datasetCount === 0}
                                    className="flex-1 px-4 py-2 text-xs font-mono rounded-lg border border-white/8 text-zinc-300 hover:border-indigo-500/30 hover:bg-indigo-500/5 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                                >
                                    {running ? "running..." : "retrieval only"}
                                </button>
                                <button
                                    onClick={() => handleRun(false)}
                                    disabled={running || datasetCount === 0}
                                    className="flex-1 px-4 py-2 text-xs font-mono rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    {running ? "running..." : "full eval"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}