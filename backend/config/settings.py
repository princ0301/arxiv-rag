from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    llm_provider: str = "groq"

    groq_api_key: str = ""
    groq_model: str = "llama-3.1-70b-versatile"

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-6"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1"

    openrouter_api_key: str = ""
    openrouter_model: str = "meta-llama/llama-3.1-70b-instruct"

    embedding_model: str = "BAAI/bge-small-en-v1.5"

    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "arxiv_papers"

    chunk_size: int = 512
    chunk_overlap: int = 64
    retrieval_top_k: int = 5
    rerank_top_n: int = 3

    arxiv_max_results: int = 200
    data_dir: str = "./data/papers"

    class Config:
        env_file = ".env"


settings = Settings()