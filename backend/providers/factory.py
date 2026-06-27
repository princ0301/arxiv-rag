from config.settings import settings


def get_llm():
    p = settings.llm_provider

    if p == "groq":
        from langchain_groq import ChatGroq
        return ChatGroq(api_key=settings.groq_api_key, model=settings.groq_model)

    if p == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(api_key=settings.openai_api_key, model=settings.openai_model)

    if p == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(api_key=settings.anthropic_api_key, model=settings.anthropic_model)

    if p == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(api_key=settings.gemini_api_key, model=settings.gemini_model)

    if p == "ollama":
        from langchain_ollama import ChatOllama
        return ChatOllama(base_url=settings.ollama_base_url, model=settings.ollama_model)

    if p == "openrouter":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            api_key=settings.openrouter_api_key,
            base_url="https://openrouter.ai/api/v1",
            model=settings.openrouter_model,
        )

    raise ValueError(f"Unknown provider: {p}")