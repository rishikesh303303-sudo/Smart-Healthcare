from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    cors_origins: list[str] = ["http://localhost:3000"]
    database_url: str = "sqlite:///./healthcare.db"
    fernet_key: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.6-flash"


settings = Settings()