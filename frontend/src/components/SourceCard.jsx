function ScoreBadge({ score }) {
    const pct = Math.round((score || 0) * 100)
    const color =
        pct >= 75 ? "text-emerald-400 border-emerald-400/20 bg-emerald-400/5"
        : pct >= 40 ? "text-indigo-400 border-indigo-400/20 bg-indigo-400/5"
        : "text-zinc-400 border-zinc-400/20 bg-zinc-400/5"
    return (
        <span className={`text-xs font-mono px-1.5 py-0.5 rounded border ${color}`}>
            {pct}%
        </span>
    )
}

export default function SourceCard({ source, index }) {
    return (
        <a
            href={`https://arxiv.org/abs/${source.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-3.5 rounded-lg border border-white/5 bg-white/2 hover:bg-white/4 hover:border-indigo-500/20 transition-all group"
        >
            <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-xs font-mono text-zinc-600">[{index + 1}]</span>
                <ScoreBadge score={source.score} />
            </div>

            <p className="text-xs font-medium text-zinc-300 leading-snug mb-1 group-hover:text-white transition-colors line-clamp-2">
                {source.title}
            </p>

            <p className="text-xs text-zinc-600 mb-2.5 truncate">
                {source.authors?.slice(0, 2).join(", ")}
                {source.authors?.length > 2 && " et al."}
                {" · "}{source.date?.slice(0, 4)}
                {" · "}p.{source.page}
            </p>

            <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3 italic">
                "{source.chunk}"
            </p>

            <p className="text-xs text-indigo-500 font-mono mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                arxiv/{source.id} →
            </p>
        </a>
    )
}