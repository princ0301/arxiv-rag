import { useState, useRef } from "react"

export default function ChatInput({ onSend, disabled }) {
  const [value, setValue] = useState("")
  const textareaRef = useRef(null)

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  function submit() {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue("")
    if (textareaRef.current) textareaRef.current.style.height = "auto"
  }

  function handleInput(e) {
    setValue(e.target.value)
    e.target.style.height = "auto"
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px"
  }

  return (
    <div className="px-4 py-4 border-t border-white/5">
      <div
        className={`flex items-end gap-3 px-4 py-3 rounded-xl border transition-colors ${
          disabled
            ? "border-white/5 bg-white/2"
            : "border-white/8 bg-white/3 focus-within:border-indigo-500/40"
        }`}
      >
        <span className="text-indigo-400 font-mono text-sm pb-0.5 shrink-0 select-none">
          &gt;
        </span>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask about the research..."
          rows={1}
          className="flex-1 bg-transparent text-sm text-zinc-200 font-mono placeholder-zinc-600 resize-none outline-none leading-relaxed disabled:opacity-40"
          style={{ minHeight: "24px" }}
        />
        <button
          onClick={submit}
          disabled={!value.trim() || disabled}
          className="shrink-0 px-3 py-1.5 text-xs font-mono rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          send
        </button>
      </div>
      <p className="text-xs text-zinc-700 mt-2 px-1">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  )
}