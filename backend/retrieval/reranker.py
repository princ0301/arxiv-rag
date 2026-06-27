from langchain_core.documents import Document
from config.settings import settings


def rerank(query: str, documents: list[Document]) -> tuple[list[Document], list[float]]:
    from sentence_transformers import CrossEncoder

    model = CrossEncoder("BAAI/bge-reranker-base")
    pairs = [[query, doc.page_content] for doc in documents]
    scores = model.predict(pairs).tolist()

    scored = sorted(zip(scores, documents), key=lambda x: x[0], reverse=True)
    top = scored[: settings.rerank_top_n]

    docs = [doc for _, doc in top]
    raw_scores = [s for s, _ in top]

    min_s, max_s = min(raw_scores), max(raw_scores)
    span = max_s - min_s if max_s != min_s else 1.0
    normalized = [round((s - min_s) / span, 3) for s in raw_scores]

    return docs, normalized