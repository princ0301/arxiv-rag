import { useState, useCallback, useEffect } from "react"
import { streamChat, fetchStatus } from "../api/client"

let msgId = 0
const nextId = () => ++msgId

export function useChat() {
    const [messages, setMessages] = useState([])
    const [sources, setSources] = useState([])
    const [history, setHistory] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [status, setStatus] = useState({
        provider: "groq",
        model: "llama-3.1-70b-versatile",
        collection: "arxiv_papers",
        doc_count: 0,
        status: "ready",
    })

    useEffect(() => {
        fetchStatus()
            .then(setStatus)
            .catch(() => {})
    }, [])

    const sendMessage = useCallback((query) => {
        if (isLoading) return

        const userMsg = { id: nextId(), role: "user", text: query }
        const thinkingMsg = { id: nextId(), role: "thinking" }
        const assistantId = nextId()

        setMessages((prev) => [...prev, userMsg, thinkingMsg])
        setSources([])
        setIsLoading(true)

        setHistory((prev) => [
            ...prev,
            {
                id: userMsg.id,
                query,
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
        ])

        streamChat(
            query,
            (token) => {
                setMessages((prev) => {
                    const hasAssistant = prev.some((m) => m.id === assistantId)
                    if (!hasAssistant) {
                        return prev
                            .filter((m) => m.role !== "thinking")
                            .concat({ id: assistantId, role: "assistant", text: token, isStreaming: true })
                    }
                    return prev.map((m) =>
                        m.id === assistantId ? { ...m, text: m.text + token } : m
                    )
                })
            },
            (sources) => setSources(sources),
            () => {
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantId ? { ...m, isStreaming: false } : m
                    )
                )
                setIsLoading(false)
            },
            (err) => {
                setMessages((prev) =>
                    prev
                        .filter((m) => m.role !== "thinking")
                        .concat({ id: assistantId, role: "assistant", text: `Error: ${err}`, isStreaming: false })
                )
                setIsLoading(false)
            }
        )
    }, [isLoading])

    const newChat = useCallback(() => {
        setMessages([])
        setSources([])
        setIsLoading(false)
    }, [])

    return { messages, sources, history, isLoading, status, setStatus, sendMessage, newChat }
}