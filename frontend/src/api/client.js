const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8001"

export async function fetchStatus() {
    const res = await fetch(`${BASE_URL}/status/`)
    if (!res.ok) throw new Error("Failed to fetch status")
    return res.json()
}

export async function fetchConversations() {
    const res = await fetch(`${BASE_URL}/conversations/`)
    if (!res.ok) throw new Error("Failed to fetch conversations")
    return res.json()
}

export async function fetchMessages(conversationId) {
    const res = await fetch(`${BASE_URL}/conversations/${conversationId}/messages`)
    if (!res.ok) throw new Error("Failed to fetch messages")
    return res.json()
}

export async function deleteConversation(conversationId) {
    const res = await fetch(`${BASE_URL}/conversations/${conversationId}`, { method: "DELETE" })
    if (!res.ok) throw new Error("Failed to delete conversation")
    return res.json()
}

export async function fetchPapers() {
    const res = await fetch(`${BASE_URL}/papers/`)
    if (!res.ok) throw new Error("Failed to fetch papers")
    return res.json()
}

export async function streamChat(query, conversationId, onToken, onSources, onConversationId, onDone, onError) {
    try {
        const res = await fetch(`${BASE_URL}/chat/stream`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, conversation_id: conversationId }),
        })

        if (!res.ok) throw new Error(`Server error: ${res.status}`)

        const returnedConvId = res.headers.get("X-Conversation-Id")
        if (returnedConvId) onConversationId(returnedConvId)

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split("\n")
            buffer = lines.pop()

            for (const line of lines) {
                if (!line.startsWith("data: ")) continue
                const raw = line.slice(6).trim()
                if (raw === "[DONE]") { onDone(); return }

                try {
                    const event = JSON.parse(raw)
                    if (event.type === "token") onToken(event.value)
                    if (event.type === "sources") onSources(event.value)
                } catch {
                    // skip
                }
            }
        }
    } catch (err) {
        onError(err.message)
    }
}

export async function streamIngest(query, maxResults, chunkStrategy, onProgress, onComplete, onError) {
    return _stream(`${BASE_URL}/ingest/`, { query, max_results: maxResults, chunk_strategy: chunkStrategy }, onProgress, onComplete, onError)
}

export async function streamGenerate(nPerDoc, total, onProgress, onComplete, onError) {
    return _stream(`${BASE_URL}/eval/generate`, { n_per_doc: nPerDoc, total }, onProgress, onComplete, onError)
}

export async function streamRunEval(retrievalOnly, onProgress, onComplete, onError) {
    return _stream(`${BASE_URL}/eval/run`, { retrieval_only: retrievalOnly }, onProgress, onComplete, onError)
}

export async function fetchEvalResults() {
    const res = await fetch(`${BASE_URL}/eval/results`)
    if (!res.ok) throw new Error("Failed to fetch eval results")
    return res.json()
}

export async function fetchEvalDataset() {
    const res = await fetch(`${BASE_URL}/eval/dataset`)
    if (!res.ok) throw new Error("Failed to fetch eval dataset")
    return res.json()
}

async function _stream(url, body, onProgress, onComplete, onError) {
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error(`Server error: ${res.status}`)

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""

        while (true) {
            const { done, value } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split("\n")
            buffer = lines.pop()

            for (const line of lines) {
                if (!line.startsWith("data: ")) continue
                try {
                    const ev = JSON.parse(line.slice(6).trim())
                    if (ev.complete) onComplete(ev)
                    else onProgress(ev.message, ev.progress)
                } catch { }
            }
        }
    } catch (err) {
        onError(err.message)
    }
}