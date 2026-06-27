const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8001"

export async function fetchStatus() {
    const res = await fetch(`${BASE_URL}/status/`)
    if (!res.ok) throw new Error("Failed to fetch status")
    return res.json()
}

export async function streamChat(query, onToken, onSources, onDone, onError) {
    try {
        const res = await fetch(`${BASE_URL}/chat/stream`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }),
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
                const raw = line.slice(6).trim()
                if (raw === "[DONE]") { onDone(); return }

                try {
                    const event = JSON.parse(raw)
                    if (event.type === "token") onToken(event.value)
                    if (event.type === "sources") onSources(event.value)
                } catch {
                    // malformed chunk, skip
                }
            }
        }
    } catch (err) {
        onError(err.message)
    }
}

export async function streamIngest(query, maxResults, chunkStrategy, onProgress, onComplete, onError) {
    try {
        const res = await fetch(`${BASE_URL}/ingest/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, max_results: maxResults, chunk_strategy: chunkStrategy }),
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
                const raw = line.slice(6).trim()

                try {
                    const event = JSON.parse(raw)
                    if (event.complete) {
                        onComplete(event.doc_count)
                    } else {
                        onProgress(event.message, event.progress)
                    }
                } catch {
                    // skip
                }
            }
        }
    } catch (err) {
        onError(err.message)
    }
}

export async function fetchPapers() {
    const res = await fetch(`${BASE_URL}/papers/`)
    if (!res.ok) throw new Error("Failed to fetch papers")
    return res.json()
}

export async function streamGenerate(nPerDoc, total, onProgress, onComplete, onError) {
    return streamEval("/eval/generate", { n_per_doc: nPerDoc, total }, onProgress, onComplete, onError)
}

export async function streamRunEval(retrievalOnly, onProgress, onComplete, onError) {
    return streamEval("/eval/run", { retrieval_only: retrievalOnly }, onProgress, onComplete, onError)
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

async function streamEval(path, body, onProgress, onComplete, onError) {
    try {
        const res = await fetch(`${BASE_URL}${path}`, {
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