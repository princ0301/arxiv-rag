from langchain_community.retrievers import BM25Retriever
from langchain_core.documents import Document
from config.settings import settings

def get_sparse_retriever(documents: list[Document]):
    retriever = BM25Retriever.from_documents(documents)
    retriever.k = settings.retrieval_top_k
    return retriever