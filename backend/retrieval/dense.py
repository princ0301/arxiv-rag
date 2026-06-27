from langchain_qdrant import QdrantVectorStore
from config.settings import settings

def get_dense_retriever(vectorstore: QdrantVectorStore):
    return vectorstore.as_retriever(
        search_type="similarity",
        search_kwargs={"k": settings.retrieval_top_k},
    )