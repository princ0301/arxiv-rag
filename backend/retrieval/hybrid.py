from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
from retrieval.dense import get_dense_retriever
from retrieval.sparse import get_sparse_retriever


def _reciprocal_rank_fusion(results: list[list[Document]], k: int = 60) -> list[Document]:
    scores: dict[str, float] = {}
    doc_map: dict[str, Document] = {}

    for result in results:
        for rank, doc in enumerate(result):
            key = doc.page_content[:100]
            scores[key] = scores.get(key, 0) + 1 / (k + rank + 1)
            doc_map[key] = doc

    ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return [doc_map[key] for key, _ in ranked]


def get_hybrid_retriever(vectorstore: QdrantVectorStore, documents: list[Document]):
    dense = get_dense_retriever(vectorstore)
    has_sparse = len(documents) > 0
    sparse = get_sparse_retriever(documents) if has_sparse else None

    class HybridRetriever:
        def invoke(self, query: str) -> list[Document]:
            dense_results = dense.invoke(query)
            if sparse is None:
                return dense_results
            sparse_results = sparse.invoke(query)
            return _reciprocal_rank_fusion([dense_results, sparse_results])

    return HybridRetriever()