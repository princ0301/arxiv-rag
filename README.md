# arxiv-rag

A production-grade Retrieval-Augmented Generation system for ArXiv research papers. Built with a FastAPI backend, React frontend, and a rigorous eval harness that measures retrieval and generation quality independently.

## Architecture

```
Query
  │
  ▼
Hybrid Retrieval (Dense + BM25 via RRF)
  │
  ▼
Cross-Encoder Re-ranking (bge-reranker-base)
  │
  ▼
LLM Generation (Groq / OpenAI / Anthropic / Gemini / Ollama / OpenRouter)
  │
  ▼
Answer + Source Citations
```

## Eval Results

Evaluated on 48 auto-generated Q&A pairs from 100 ingested ArXiv papers on hybrid retrieval and RAG:

| Metric | Score |
|---|---|
| Recall@5 | 0.75 |
| MRR | 0.653 |
| Faithfulness | 0.78 |
| Answer Relevance | 0.50 |

**Recall@5**: Does the correct source document appear in the top-5 retrieved chunks?
**MRR**: Mean reciprocal rank of the correct source across retrieved results.
**Faithfulness**: Is the generated answer grounded in retrieved context (no hallucination)?
**Answer Relevance**: Does the answer actually address the question asked?

## Stack

**Backend**
- FastAPI + uvicorn
- LangChain (retrieval, generation)
- Qdrant (vector store)
- `BAAI/bge-small-en-v1.5` (embeddings)
- `BAAI/bge-reranker-base` (cross-encoder re-ranking)
- BM25 sparse retrieval + RRF hybrid fusion

**Frontend**
- React + Vite + Tailwind CSS v4
- SSE streaming for real-time token output
- Source panel with relevance scores

**LLM Providers**
- Groq (default)
- OpenAI
- Anthropic
- Google Gemini
- Ollama (local)
- OpenRouter

## Project Structure

```
arxiv-rag/
├── backend/
│   ├── config/settings.py          # Pydantic settings, all config in one place
│   ├── providers/factory.py        # Multi-provider LLM factory
│   ├── ingestion/
│   │   ├── fetcher.py              # ArXiv API paper download
│   │   ├── parser.py               # PDF text extraction (PyMuPDF)
│   │   ├── chunker.py              # Fixed + semantic chunking strategies
│   │   └── embedder.py             # HuggingFace embeddings singleton
│   ├── vectorstore/store.py        # Qdrant wrapper
│   ├── retrieval/
│   │   ├── dense.py                # Vector similarity retrieval
│   │   ├── sparse.py               # BM25 retrieval
│   │   ├── hybrid.py               # RRF fusion
│   │   └── reranker.py             # Cross-encoder re-ranking
│   ├── generation/
│   │   ├── prompt.py               # Prompt template loader
│   │   └── chain.py                # RAG chain + streaming
│   ├── eval/
│   │   ├── dataset.py              # LLM-generated Q&A pairs
│   │   └── metrics.py              # Recall@k, MRR, faithfulness, relevance
│   ├── api/
│   │   ├── main.py                 # FastAPI app
│   │   ├── dependencies.py         # Cached resource initialization
│   │   └── routes/
│   │       ├── chat.py             # SSE streaming chat
│   │       ├── ingest.py           # SSE ingestion pipeline
│   │       ├── papers.py           # Ingested papers list
│   │       ├── status.py           # System status
│   │       └── eval.py             # Eval harness endpoints
│   └── prompts/rag_system.txt      # System prompt
└── frontend/
    └── src/
        ├── components/
        │   ├── ChatWindow.jsx
        │   ├── ChatInput.jsx
        │   ├── MessageBubble.jsx
        │   ├── SourceCard.jsx
        │   ├── SourcesPanel.jsx
        │   ├── Sidebar.jsx
        │   ├── StatusBar.jsx
        │   ├── IngestModal.jsx
        │   └── EvalPanel.jsx
        ├── hooks/useChat.js
        └── api/client.js
```

## Setup

### Prerequisites

- Python 3.10+
- Node 18+
- Docker
- [uv](https://github.com/astral-sh/uv)

### 1. Clone and install

```bash
git clone https://github.com/princ0301/arxiv-rag
cd arxiv-rag
```

```bash
cd backend
uv sync
```

```bash
cd frontend
npm install
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

Fill in your API keys. Groq is the default provider and has a free tier.

### 3. Start Qdrant

```bash
docker run -p 6333:6333 -v $(pwd)/backend/qdrant_storage:/qdrant/storage qdrant/qdrant
```

### 4. Start the backend

```bash
cd backend
uv run uvicorn api.main:app --reload --port 8001
```

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## Usage

### Ingest papers

Click **"+ ingest papers"** in the sidebar. Enter an ArXiv search query (e.g. `retrieval augmented generation`), set the number of papers, and start ingestion. Progress streams live.

The first run downloads the embedding model. Subsequent runs are fast.

### Chat

Ask questions about the ingested papers. Each answer includes:
- Streamed response with inline citations
- Source panel showing retrieved chunks with relevance scores
- Links to original ArXiv papers

### Eval harness

Click **"∿ eval harness"** in the sidebar.

1. **Generate** — creates Q&A pairs from ingested chunks using the LLM
2. **Run retrieval** — measures Recall@5 and MRR (~30s)
3. **Run full eval** — adds faithfulness and answer relevance scores

## Chunking strategies

Two strategies are available, selectable at ingest time:

**Fixed** (default) — `RecursiveCharacterTextSplitter` with 512 token chunks and 64 token overlap. Fast, predictable, works well for most corpora.

**Semantic** — splits on sentence boundary similarity using `SemanticChunker`. Preserves context better for long-form documents but slower to compute.
