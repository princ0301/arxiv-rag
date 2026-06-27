from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from config.settings import settings

def _get_client() -> QdrantClient:
    return QdrantClient(url=settings.qdrant_url)

def _ensure_collection(client: QdrantClient, vector_size: int):
    existing = [c.name for c in client.get_collections().collections]
    if settings.qdrant_collection not in existing:
        client.create_collection(
            collection_name=settings.qdrant_collection,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
        )

def get_vectorstore(embeddings) -> QdrantVectorStore:
    client = _get_client()
    sample = embeddings.embed_query("test")
    _ensure_collection(client, len(sample))
    return QdrantVectorStore(
        client=client,
        collection_name=settings.qdrant_collection,
        embedding=embeddings,
    )
 
 
def ingest_documents(documents: list[Document], embeddings):
    vectorstore = get_vectorstore(embeddings)
    vectorstore.add_documents(documents)
 
 
def get_doc_count() -> int:
    try:
        client = _get_client()
        info = client.get_collection(settings.qdrant_collection)
        return info.points_count
    except Exception:
        return 0