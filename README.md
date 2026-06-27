# arxiv-rag

A production-grade Retrieval-Augmented Generation system for ArXiv research papers. Features hybrid retrieval, cross-encoder re-ranking, multi-turn conversation memory, persistent chat history, and a built-in eval harness that measures retrieval and generation quality independently.

![arxiv-rag UI](./images/ui.png)

---

## Eval Results

Evaluated on **50 auto-generated Q&A pairs** from **100 ingested ArXiv papers** on hybrid retrieval, BM25, and dense vector search. Index: **12,434 vectors**.

| Metric | Score | Description |
|---|---|---|
| Recall@5 | **0.76** | Source doc found in top-5 retrieved chunks |
| MRR | **0.68** | Mean reciprocal rank of the correct source |
| Faithfulness | **0.73** | Answer grounded in retrieved context (no hallucination) |
| Answer Relevance | **0.73** | Answer actually addresses the question asked |

![eval harness](./images/eval.png)

---

## Architecture

```
User Query
    │
    ▼
┌─────────────────────────────────┐
│         Hybrid Retrieval        │
│  Dense (bge-small-en-v1.5)     │
│       +                         │
│  Sparse (BM25)                  │
│       ↓                         │
│  Reciprocal Rank Fusion (RRF)   │
└─────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────┐
│     Cross-Encoder Re-ranking    │
│     (BAAI/bge-reranker-base)    │
└─────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────┐
│       LLM Generation            │
│  Groq / OpenAI / Anthropic /    │
│  Gemini / Ollama / OpenRouter   │
└─────────────────────────────────┘
    │
    ▼
Answer + Source Citations (streamed)
```

---

## Features

- **Streaming chat** — real-time token streaming via SSE, sources appear after the answer
- **Hybrid retrieval** — dense embeddings + BM25 fused via Reciprocal Rank Fusion
- **Cross-encoder re-ranking** — `bge-reranker-base` reranks top-k results with normalized relevance scores
- **Multi-turn memory** — last 10 messages passed as conversation history; follow-up questions work naturally
- **Persistent chat history** — all conversations saved to SQLite, fully restorable from sidebar
- **Ingestion pipeline** — ArXiv paper fetch → PDF parse → chunking → embedding → Qdrant, with live progress streaming
- **Two chunking strategies** — fixed-size (RecursiveCharacterTextSplitter) or semantic (SemanticChunker)
- **Eval harness** — auto-generates Q&A dataset, measures Recall@k, MRR, faithfulness, and answer relevance
- **Multi-provider LLM** — swap providers via `.env`, no code changes needed
- **Papers index** — sidebar lists all ingested papers with links to ArXiv

---

## Stack

| Layer | Tech |
|---|---|
| Backend | FastAPI + uvicorn |
| Orchestration | LangChain |
| Vector store | Qdrant |
| Embeddings | `BAAI/bge-small-en-v1.5` (HuggingFace) |
| Re-ranker | `BAAI/bge-reranker-base` (CrossEncoder) |
| Sparse retrieval | BM25 (`langchain-community`) |
| LLM (default) | Groq — `meta-llama/llama-4-scout-17b-16e-instruct` |
| Database | SQLite (chat history) |
| Frontend | React + Vite + Tailwind CSS v4 |
| Package manager | uv (backend) + npm (frontend) |

---

## Project Structure

```
arxiv-rag/
├── backend/
│   ├── config/
│   │   └── settings.py             # Pydantic settings — all config in one place
│   ├── providers/
│   │   └── factory.py              # Multi-provider LLM factory
│   ├── ingestion/
│   │   ├── fetcher.py              # ArXiv API — fetch + download PDFs
│   │   ├── parser.py               # PDF text extraction via PyMuPDF
│   │   ├── chunker.py              # Fixed and semantic chunking strategies
│   │   └── embedder.py             # HuggingFace embeddings singleton
│   ├── vectorstore/
│   │   └── store.py                # Qdrant wrapper — upsert, retrieve, count
│   ├── retrieval/
│   │   ├── dense.py                # Vector similarity retriever
│   │   ├── sparse.py               # BM25 retriever
│   │   ├── hybrid.py               # RRF fusion of dense + sparse
│   │   └── reranker.py             # Cross-encoder reranking with score normalization
│   ├── generation/
│   │   ├── prompt.py               # ChatPromptTemplate with history placeholder
│   │   └── chain.py                # RAG chain — retrieve, rerank, stream
│   ├── eval/
│   │   ├── dataset.py              # LLM-generated Q&A pairs from ingested chunks
│   │   └── metrics.py              # Recall@k, MRR, faithfulness, answer relevance
│   ├── db/
│   │   ├── database.py             # SQLite init — conversations + messages tables
│   │   └── crud.py                 # All DB operations
│   ├── api/
│   │   ├── main.py                 # FastAPI app with lifespan DB init
│   │   ├── dependencies.py         # Cached resource initialization (lru_cache)
│   │   └── routes/
│   │       ├── chat.py             # SSE streaming chat with memory
│   │       ├── ingest.py           # SSE ingestion pipeline with progress
│   │       ├── conversations.py    # CRUD for chat history
│   │       ├── papers.py           # List ingested papers
│   │       ├── status.py           # System status + doc count
│   │       └── eval.py             # Eval dataset generation + metrics
│   └── prompts/
│       └── rag_system.txt          # System prompt
└── frontend/
    └── src/
        ├── api/client.js           # All fetch/SSE calls in one place
        ├── hooks/useChat.js        # Chat state, memory, conversation loading
        └── components/
            ├── App.jsx
            ├── Sidebar.jsx         # Conversation history + papers index
            ├── StatusBar.jsx       # Provider / model / doc count
            ├── ChatWindow.jsx      # Message list + empty state suggestions
            ├── ChatInput.jsx       # Terminal-style prompt input
            ├── MessageBubble.jsx   # User + assistant + thinking states
            ├── SourceCard.jsx      # Retrieved chunk with relevance score
            ├── SourcesPanel.jsx    # Sources sidebar panel
            ├── IngestModal.jsx     # Ingestion UI with live progress log
            └── EvalPanel.jsx       # Eval harness UI — generate, run, results
```

---

## Setup

### Prerequisites

- Python 3.10+
- Node 18+
- Docker
- [uv](https://github.com/astral-sh/uv)

### 1. Clone

```bash
git clone https://github.com/princ0301/arxiv-rag
cd arxiv-rag
```

### 2. Backend

```bash
cd backend
uv sync
cp .env.example .env
# fill in your GROQ_API_KEY (free at console.groq.com)
```

### 3. Frontend

```bash
cd frontend
npm install
```

### 4. Start Qdrant

```bash
docker run -p 6333:6333 -v $(pwd)/backend/qdrant_storage:/qdrant/storage qdrant/qdrant
```

On Windows:

```powershell
docker run -p 6333:6333 -v D:\path\to\arxiv-rag\backend\qdrant_storage:/qdrant/storage qdrant/qdrant
```

### 5. Start backend

```bash
cd backend
uv run uvicorn api.main:app --reload --port 8001
```

### 6. Start frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

---

## Usage

### Ingest papers

Click **"+ ingest papers"** in the sidebar. Enter an ArXiv query (e.g. `retrieval augmented generation`), choose max papers and chunking strategy, then click start. Progress streams live.

The first run downloads the embedding model (~130MB) and reranker model (~300MB). Subsequent runs are fast.

### Chat

Ask questions about ingested papers. The system:

1. Embeds your query
2. Retrieves top-k chunks via hybrid search (dense + BM25 + RRF)
3. Re-ranks with cross-encoder
4. Streams the answer token by token with inline citations
5. Shows source cards with relevance scores and links to ArXiv

Follow-up questions work naturally — the last 5 conversation turns are passed as memory.

### Eval harness

Click **"∿ eval harness"** in the sidebar:

1. **Generate** tab — auto-generates Q&A pairs from ingested chunks using the LLM (~2 min for 50 pairs)
2. **Run** tab — retrieval-only (~30s) or full eval including generation metrics
3. **Results** tab — Recall@5, MRR, Faithfulness, Answer Relevance as metric cards

---

## LLM Providers

Set `LLM_PROVIDER` in `.env` to switch providers with no code changes:

```env
LLM_PROVIDER=groq          # default — fast, free tier available
LLM_PROVIDER=openai
LLM_PROVIDER=anthropic
LLM_PROVIDER=gemini
LLM_PROVIDER=ollama        # fully local
LLM_PROVIDER=openrouter
```

---
