import asyncio
import json
import pathlib
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from config.settings import settings

router = APIRouter()

DATASET_PATH = str(pathlib.Path(settings.data_dir) / "eval_dataset.json")
RESULTS_PATH = str(pathlib.Path(settings.data_dir) / "eval_results.json")


class GenerateRequest(BaseModel):
    n_per_doc: int = 2
    total: int = 50


class RunRequest(BaseModel):
    retrieval_only: bool = False


def event(msg: str, progress: int, **kwargs) -> str:
    return f"data: {json.dumps({'message': msg, 'progress': progress, **kwargs})}\n\n"


async def generate_stream(n_per_doc: int, total: int):
    try:
        yield event("Loading resources...", 5)
        await asyncio.sleep(0)

        from api.dependencies import get_chain_and_retriever
        from providers.factory import get_llm

        _, retrieve_fn = get_chain_and_retriever()
        llm = get_llm()

        yield event("Fetching documents from Qdrant...", 10)
        await asyncio.sleep(0)

        from qdrant_client import QdrantClient
        from langchain_core.documents import Document

        client = QdrantClient(url=settings.qdrant_url)
        points = client.scroll(
            collection_name=settings.qdrant_collection,
            limit=500,
            with_payload=True,
            with_vectors=False,
        )[0]

        documents = [
            Document(
                page_content=p.payload.get("page_content", ""),
                metadata=p.payload.get("metadata", {}),
            )
            for p in points
            if p.payload.get("page_content", "")
        ]

        yield event(f"Generating Q&A pairs from {len(documents)} chunks...", 20)
        await asyncio.sleep(0)

        from eval.dataset import generate_eval_dataset, save_eval_dataset

        loop = asyncio.get_event_loop()
        dataset = await loop.run_in_executor(
            None, generate_eval_dataset, llm, documents, n_per_doc, total
        )

        yield event(f"Saving {len(dataset)} Q&A pairs...", 90)
        await asyncio.sleep(0)

        save_eval_dataset(dataset, DATASET_PATH)
        yield event("Done.", 100, complete=True, count=len(dataset))

    except Exception as e:
        yield event(f"Error: {e}", -1)


async def run_eval_stream(retrieval_only: bool):
    try:
        yield event("Loading eval dataset...", 5)
        await asyncio.sleep(0)

        from eval.dataset import load_eval_dataset
        dataset = load_eval_dataset(DATASET_PATH)

        if not dataset:
            yield event("No eval dataset found. Generate one first.", -1)
            return

        yield event(f"Loaded {len(dataset)} Q&A pairs", 10)

        from api.dependencies import get_chain_and_retriever
        chain, retrieve_fn = get_chain_and_retriever()

        results = {}

        yield event("Running retrieval metrics (Recall@5, MRR)...", 20)
        await asyncio.sleep(0)

        from eval.metrics import run_retrieval_metrics

        class RetrieverWrapper:
            def invoke(self, query):
                ctx, _ = retrieve_fn(query)
                return []

        from api.dependencies import _load_resources
        _, retrieve_fn2 = _load_resources()

        from qdrant_client import QdrantClient
        from langchain_core.documents import Document
        from ingestion.embedder import get_embeddings
        from vectorstore.store import get_vectorstore
        from retrieval.hybrid import get_hybrid_retriever

        embeddings = get_embeddings()
        vectorstore = get_vectorstore(embeddings)
        client = QdrantClient(url=settings.qdrant_url)
        points = client.scroll(
            collection_name=settings.qdrant_collection,
            limit=10000,
            with_payload=True,
            with_vectors=False,
        )[0]
        documents = [
            Document(
                page_content=p.payload.get("page_content", ""),
                metadata=p.payload.get("metadata", {}),
            )
            for p in points
        ]

        retriever = get_hybrid_retriever(vectorstore, documents)

        loop = asyncio.get_event_loop()
        retrieval_metrics = await loop.run_in_executor(
            None, run_retrieval_metrics, dataset, retriever, 5
        )
        results["retrieval"] = retrieval_metrics
        yield event(f"Recall@5: {retrieval_metrics['recall@5']} | MRR: {retrieval_metrics['mrr']}", 60)

        if not retrieval_only:
            yield event("Running generation metrics (faithfulness, relevance)...", 65)
            await asyncio.sleep(0)

            from eval.metrics import run_generation_metrics
            from providers.factory import get_llm
            llm = get_llm()

            gen_metrics = await loop.run_in_executor(
                None, run_generation_metrics, dataset[:10], chain, retrieve_fn, llm
            )
            results["generation"] = gen_metrics
            yield event(f"Faithfulness: {gen_metrics['faithfulness']} | Relevance: {gen_metrics['answer_relevance']}", 90)

        import json as _json
        pathlib.Path(RESULTS_PATH).write_text(_json.dumps(results, indent=2))

        yield event("Eval complete.", 100, complete=True, results=results)

    except Exception as e:
        import traceback
        yield event(f"Error: {e}\n{traceback.format_exc()}", -1)


@router.post("/generate")
async def generate_dataset(request: GenerateRequest):
    return StreamingResponse(
        generate_stream(request.n_per_doc, request.total),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/run")
async def run_eval(request: RunRequest):
    return StreamingResponse(
        run_eval_stream(request.retrieval_only),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/dataset")
def get_dataset():
    from eval.dataset import load_eval_dataset
    return load_eval_dataset(DATASET_PATH)


@router.get("/results")
def get_results():
    p = pathlib.Path(RESULTS_PATH)
    if not p.exists():
        return {}
    return json.loads(p.read_text())