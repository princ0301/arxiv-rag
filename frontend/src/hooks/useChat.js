import { useState, useCallback, useEffect } from "react"
import { streamChat, fetchStatus, fetchMessages } from "../api/client"

let msgId = 0
const nextId = () => ++msgId

function dbMessageToUi(msg) {
    return {
        id: nextId(),
        role: msg.role,
        text: msg.content,
        sources: msg.sources || null,
        isStreaming: false,
    }
}

export function useChat() {
    const [messages, setMessages] = useState([])
    const [sources, setSources] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [conversationId, setConversationId] = useState(null)
    const [status, setStatus] = useState({
        provider: "groq",
        model: "llama-3.1-70b-versatile",
        collection: "arxiv_papers",
        doc_count: 0,
        status: "ready",
    })

    useEffect(() => {
        fetchStatus().then(setStatus).catch(() => { })
    }, [])

    const loadConversation = useCallback(async (convId) => {
        try {
            const msgs = await fetchMessages(convId)
            setConversationId(convId)
            setSources([])
            const uiMsgs = msgs.map(dbMessageToUi)
            setMessages(uiMsgs)
            const lastWithSources = [...msgs].reverse().find(m => m.sources)
            if (lastWithSources?.sources) setSources(lastWithSources.sources)
        } catch { }
    }, [])

    const sendMessage = useCallback((query) => {
        if (isLoading) return

        const userMsg = { id: nextId(), role: "user", text: query }
        const thinkingMsg = { id: nextId(), role: "thinking" }
        const assistantId = nextId()

        setMessages((prev) => [...prev, userMsg, thinkingMsg])
        setSources([])
        setIsLoading(true)

        streamChat(
            query,
            conversationId,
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
            (newConvId) => setConversationId(newConvId),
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
    }, [isLoading, conversationId])

    const newChat = useCallback(() => {
        setMessages([])
        setSources([])
        setConversationId(null)
        setIsLoading(false)
    }, [])

    return {
        messages,
        sources,
        isLoading,
        status,
        setStatus,
        conversationId,
        sendMessage,
        newChat,
        loadConversation,
    }
}