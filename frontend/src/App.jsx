import { useState } from "react"
import Sidebar from "./components/Sidebar"
import StatusBar from "./components/StatusBar"
import ChatWindow from "./components/ChatWindow"
import ChatInput from "./components/ChatInput"
import SourcesPanel from "./components/SourcesPanel"
import IngestModal from "./components/IngestModal"
import EvalPanel from "./components/EvalPanel"
import { useChat } from "./hooks/useChat"

export default function App() {
    const { messages, sources, history, isLoading, status, setStatus, sendMessage, newChat } = useChat()
    const [activeId, setActiveId] = useState(null)
    const [showIngest, setShowIngest] = useState(false)
    const [showEval, setShowEval] = useState(false)
    const [indexRefresh, setIndexRefresh] = useState(0)

    function handleIngestComplete(docCount) {
        setStatus((prev) => ({ ...prev, doc_count: docCount }))
        setIndexRefresh((v) => v + 1)
    }

    return (
        <div className="h-screen w-screen flex bg-[#0a0a0f] text-white overflow-hidden">
            <Sidebar
                history={history}
                activeId={activeId}
                onSelect={setActiveId}
                onNew={newChat}
                onIngest={() => setShowIngest(true)}
                onEval={() => setShowEval(true)}
                indexRefresh={indexRefresh}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <StatusBar status={status} />
                <div className="flex-1 flex min-h-0">
                    <div className="flex-1 flex flex-col min-w-0">
                        <ChatWindow messages={messages} onSend={sendMessage} />
                        <ChatInput onSend={sendMessage} disabled={isLoading} />
                    </div>
                    <SourcesPanel sources={sources} />
                </div>
            </div>

            {showIngest && (
                <IngestModal
                    onClose={() => setShowIngest(false)}
                    onComplete={handleIngestComplete}
                />
            )}

            {showEval && (
                <EvalPanel onClose={() => setShowEval(false)} />
            )}
        </div>
    )
}