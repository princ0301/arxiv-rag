import asyncio
import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

router = APIRouter()

class IngestRequest(BaseModel):
    query: str
    max_results: int = 100
    chunk_strategy: str = "fixed"

async def ingest_stream(query: str, max_results: int, chunk_strategy: str):
    def event(msg: str, progress: int, **kwargs):
        return f"data: {json.dumps({'message': msg, 'progress': progress, **kwargs})}\n\n"

    try:
        yield event("Fetching papers from ArXiv...", 5)
        await asyncio.sleep(0)

        from ingestion.fetcher import fetch_papers
        from config.settings import settings

        loop = asyncio.get_event_loop()
        papers = await loop.run_in_executor(
            None, fetch_papers, query, max_results, settings.data_dir
        )
        yield event(f"Downloaded {len(papers)} papers", 20)

        yield event("Loading embedding model...", 25)
        await asyncio.sleep(0)

        from ingestion.embedder import get_embeddings
        embeddings = await loop.run_in_executor(None, get_embeddings)
        yield event("Embedding model ready", 30)

        from ingestion.parser import parse_pdf
        from ingestion.chunker import chunk

        all_chunks = []
        for i, paper in enumerate(papers):
            progress = 30 + int((i / len(papers)) * 50)
            yield event(f"Parsing {paper['title'][:60]}...", progress)
            await asyncio.sleep(0)

            try:
                parsed = await loop.run_in_executor(
                    None, parse_pdf, paper["pdf_path"], paper
                )
                chunks = await loop.run_in_executor(
                    None, chunk, parsed, chunk_strategy,
                    embeddings if chunk_strategy == "semantic" else None
                )
                all_chunks.extend(chunks)
            except Exception as e:
                yield event(f"Skipped {paper['doc_id']}: {e}", progress)

        yield event(f"Chunked into {len(all_chunks)} segments", 80)

        yield event("Upserting to Qdrant...", 85)
        await asyncio.sleep(0)

        from vectorstore.store import ingest_documents, get_doc_count
        await loop.run_in_executor(None, ingest_documents, all_chunks, embeddings)

        doc_count = get_doc_count()
        yield event("Done.", 100, doc_count=doc_count, complete=True)

    except Exception as e:
        yield event(f"Error: {e}", -1, error=True)

@router.post("/")
async def ingest(request: IngestRequest):
    return StreamingResponse(
        ingest_stream(request.query, request.max_results, request.chunk_strategy),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
