from pydantic_settings import BaseSettings
from functools import lru_cache
import os


class Settings(BaseSettings):
    # App
    APP_NAME: str = "STUDYMATE AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    SECRET_KEY: str = "change-me-in-production-use-a-long-random-string"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./studymate.db"

    # IBM watsonx.ai
    WATSONX_API_KEY: str = ""
    WATSONX_PROJECT_ID: str = ""
    WATSONX_URL: str = "https://us-south.ml.cloud.ibm.com"
    WATSONX_MODEL_ID: str = "ibm/granite-13b-instruct-v2"
    WATSONX_EMBED_MODEL_ID: str = "ibm/slate-125m-english-rtrvr"

    # IBM Langflow
    LANGFLOW_URL: str = ""
    LANGFLOW_TOKEN: str = ""

    # ChromaDB
    CHROMA_PERSIST_DIR: str = "./chroma_db"

    # File uploads
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE_MB: int = 50

    # OCR
    TESSERACT_CMD: str = ""  # Path to tesseract binary if needed

    # Demo mode — activated when IBM credentials are missing
    @property
    def demo_mode(self) -> bool:
        return not (self.WATSONX_API_KEY and self.WATSONX_PROJECT_ID)

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
