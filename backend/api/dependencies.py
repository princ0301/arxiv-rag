from functools import lru_cache
from config.settings import settings


@lru_cache(maxsize=1)
def _load_resources():
    from ingestion.embedder import get_embeddings
    from vectorstore.store import get_vectorstore, get_doc_count
    from qdrant_client import QdrantClient
    from providers.factory import get_llm
    from generation.prompt import get_rag_prompt
    from generation.chain import build_chain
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

    from langchain_core.documents import Document
    documents = [
        Document(
            page_content=p.payload.get("page_content", ""),
            metadata=p.payload.get("metadata", {}),
        )
        for p in points
    ]

    retriever = get_hybrid_retriever(vectorstore, documents)
    llm = get_llm()
    prompt = get_rag_prompt()

    from retrieval.reranker import rerank
    chain, retrieve_fn = build_chain(retriever, rerank, llm, prompt)

    return chain, retrieve_fn


def get_chain_and_retriever():
    return _load_resources()


def get_status():
    from vectorstore.store import get_doc_count
    return {
        "provider": settings.llm_provider,
        "model": getattr(settings, f"{settings.llm_provider}_model", "unknown"),
        "collection": settings.qdrant_collection,
        "doc_count": get_doc_count(),
        "status": "ready",
    }