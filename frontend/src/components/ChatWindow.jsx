import { useEffect, useRef } from "react"
import MessageBubble from "./MessageBubble"

const SUGGESTIONS = [
  "How does hybrid retrieval improve recall?",
  "What are the tradeoffs in RAG chunking strategies?",
  "Explain cross-encoder re-ranking",
]

function EmptyState({ onSend }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-8">
      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
        <span className="text-indigo-400 font-mono text-lg">R</span>
      </div>
      <p className="text-sm font-medium text-zinc-400">Ask anything about the research</p>
      <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">
        Queries are answered using retrieved chunks from the ArXiv corpus.
        Sources appear alongside each answer.
      </p>
      <div className="mt-2 flex flex-col gap-2 w-full max-w-sm">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSend(s)}
            className="text-xs text-left px-3 py-2 rounded-lg border border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-indigo-500/20 hover:bg-indigo-500/5 transition-all font-mono cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function ChatWindow({ messages, onSend }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  if (messages.length === 0) return <EmptyState onSend={onSend} />

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}