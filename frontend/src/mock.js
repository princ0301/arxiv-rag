export const MOCK_SOURCES = [
  {
    id: "2005.11401",
    title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors: ["Patrick Lewis", "Ethan Perez", "Aleksandra Piktus"],
    date: "2020-05-22",
    page: 3,
    score: 0.94,
    chunk: "We introduce RAG models which combine pre-trained parametric and non-parametric memory for language generation. A pre-trained seq2seq model acts as parametric memory, and a dense vector index of Wikipedia acts as non-parametric memory.",
  },
  {
    id: "2312.10997",
    title: "A Survey of Retrieval-Augmented Text Generation",
    authors: ["Yucheng Li"],
    date: "2023-12-18",
    page: 7,
    score: 0.87,
    chunk: "Hybrid retrieval combines dense and sparse retrievers to leverage complementary strengths. Dense retrievers excel at semantic matching while BM25 handles exact keyword matches and rare terms.",
  },
  {
    id: "2401.15884",
    title: "Corrective Retrieval Augmented Generation",
    authors: ["Shi-Qi Yan", "Jia-Chen Gu", "Yun Zhu"],
    date: "2024-01-29",
    page: 2,
    score: 0.81,
    chunk: "CRAG introduces a retrieval evaluator to assess the quality of retrieved documents. When retrieval quality is low, the system performs web search as a fallback to obtain more relevant information.",
  },
]

export const MOCK_RESPONSE = `RAG systems improve retrieval quality through several complementary strategies.

**Hybrid retrieval** combines dense vector search with sparse BM25 to capture both semantic similarity and exact keyword matches. This typically improves recall@5 by 15–20% over dense-only retrieval on domain-specific corpora.

**Re-ranking** adds a cross-encoder pass over the top-k retrieved chunks. Unlike bi-encoders used in initial retrieval, cross-encoders jointly encode the query and document, producing more accurate relevance scores at the cost of higher latency.

**Chunking strategy** significantly affects retrieval quality. Semantic chunking, which splits on sentence boundary similarity rather than fixed token counts, preserves context better for long-form documents like research papers.

The sources above detail these approaches across the RAG literature.`

export const MOCK_HISTORY = [
  {
    id: 1,
    query: "What is retrieval augmented generation?",
    timestamp: "10:24",
  },
  {
    id: 2,
    query: "How does hybrid retrieval work?",
    timestamp: "10:31",
  },
]

export const MOCK_STATUS = {
  provider: "groq",
  model: "llama-3.1-70b-versatile",
  collection: "arxiv_papers",
  doc_count: 0,
  status: "ready",
}