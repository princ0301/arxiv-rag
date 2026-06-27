from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from config.settings import settings

def _base_metadata(parsed: dict) -> dict:
    return {
        "doc_id": parsed["doc_id"],
        "title": parsed["title"],
        "authors": ", ".join(parsed["authors"][:3]),
        "date": parsed["date"],
        "source": parsed["source"],
    }

def chunk_fixed(parsed: dict) -> list[Document]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ".", " "],
    )
    meta = _base_metadata(parsed)
    chunks = []

    for page in parsed["pages"]:
        splits = splitter.split_text(page["text"])
        for i, text in enumerate(splits):
            chunks.append(Document(
                page_content=text,
                metadata={**meta, "page": page["page"], "chunk_index": i}
            ))
        
    return chunks

def chunk_semantic(parsed: dict, embeddings) -> list[Document]:
    from langchain_experimental.text_splitter import SemanticChunker

    splitter = SemanticChunker(embeddings, breakpoint_threshold_type="percentile")
    meta = _base_metadata(parsed)
    docs = [Document(page_content=parsed["text"], metadata={**meta, "page": 1, "chunk_index": 0})]
    return splitter.split_documents(docs)

def chunk(parsed: dict, strategy: str = "fixed", embeddings=None) -> list[Document]:
    if strategy == "semantic":
        if embeddings is None:
            raise ValueError("embeddings required for semantic chunking")
        return chunk_semantic(parsed, embeddings)
    return chunk_fixed(parsed)
