import pathlib
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder


def get_rag_prompt() -> ChatPromptTemplate:
    system = pathlib.Path("prompts/rag_system.txt").read_text()
    return ChatPromptTemplate.from_messages([
        ("system", system),
        MessagesPlaceholder(variable_name="history", optional=True),
        ("human", "{question}"),
    ])