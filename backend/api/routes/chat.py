import asyncio
import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

router = APIRouter()

MOCK_RESPONSE = (
    "RAG systems improve retrieval quality through several complementary strategies.\n\n"
    "**Hybrid retrieval** combines dense vector search with sparse BM25 to capture both "
    "semantic similarity and exact keyword matches. This typically improves recall@5 by "
    "15-20% over dense-only retrieval on domain-specific corpora.\n\n"
    "**Re-ranking** adds a cross-encoder pass over the top-k retrieved chunks. Unlike "
    "bi-encoders used in initial retrieval, cross-encoders jointly encode the query and "
    "document, producing more accurate relevance scores at the cost of higher latency.\n\n"
    "**Chunking strategy** significantly affects retrieval quality. Semantic chunking "
    "preserves context better for long-form documents like research papers.\n\n"
    "The sources above detail these approaches across the RAG literature."
)

MOCK_SOURCES = [
    {
        "id": "2005.11401",
        "title": "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
        "authors": ["Patrick Lewis", "Ethan Perez", "Aleksandra Piktus"],
        "date": "2020-05-22",
        "page": 3,
        "score": 0.94,
        "chunk": "We introduce RAG models which combine pre-trained parametric and non-parametric memory for language generation.",
    },
    {
        "id": "2312.10997",
        "title": "A Survey of Retrieval-Augmented Text Generation",
        "authors": ["Yucheng Li"],
        "date": "2023-12-18",
        "page": 7,
        "score": 0.87,
        "chunk": "Hybrid retrieval combines dense and sparse retrievers to leverage complementary strengths.",
    },
    {
        "id": "2401.15884",
        "title": "Corrective Retrieval Augmented Generation",
        "authors": ["Shi-Qi Yan", "Jia-Chen Gu", "Yun Zhu"],
        "date": "2024-01-29",
        "page": 2,
        "score": 0.81,
        "chunk": "CRAG introduces a retrieval evaluator to assess the quality of retrieved documents.",
    },
]


class ChatRequest(BaseModel):
    query: str


async def token_stream(query: str):
    words = MOCK_RESPONSE.split(" ")
    for word in words:
        chunk = {"type": "token", "value": word + " "}
        yield f"data: {json.dumps(chunk)}\n\n"
        await asyncio.sleep(0.03)

    sources_chunk = {"type": "sources", "value": MOCK_SOURCES}
    yield f"data: {json.dumps(sources_chunk)}\n\n"

    yield "data: [DONE]\n\n"


@router.post("/stream")
async def chat_stream(request: ChatRequest):
    return StreamingResponse(
        token_stream(request.query),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
