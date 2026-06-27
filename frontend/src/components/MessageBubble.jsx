import ReactMarkdown from "react-markdown"

function UserMessage({ text }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[75%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-white/5 border border-white/8 text-sm text-zinc-200 font-mono">
        {text}
      </div>
    </div>
  )
}

function AssistantMessage({ text, isStreaming }) {
  return (
    <div className="flex gap-3">
      <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-indigo-400 text-xs font-mono">R</span>
      </div>
      <div className="flex-1 text-sm text-zinc-300 leading-relaxed prose prose-invert prose-sm max-w-none">
        <ReactMarkdown>{text}</ReactMarkdown>
        {isStreaming && (
          <span className="inline-block w-1.5 h-4 bg-indigo-400 ml-0.5 animate-pulse align-middle" />
        )}
      </div>
    </div>
  )
}

function ThinkingMessage() {
  return (
    <div className="flex gap-3">
      <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-indigo-400 text-xs font-mono">R</span>
      </div>
      <div className="flex items-center gap-1.5 h-6">
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:0ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:150ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  )
}

export default function MessageBubble({ message }) {
  if (message.role === "user") return <UserMessage text={message.text} />
  if (message.role === "thinking") return <ThinkingMessage />
  return <AssistantMessage text={message.text} isStreaming={message.isStreaming} />
}