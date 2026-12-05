import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Distributed Remote Code Execution System"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql+asyncpg://judge_user:judge_secure_password_123@postgres:5432/online_judge_db"
    )
    
    # Celery & Broker
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", "amqp://guest:guest@rabbitmq:5672//")
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", "rpc://")
    
    # JWT Auth Stub
    SECRET_KEY: str = os.getenv("API_SECRET_KEY", "super_secret_jwt_key_change_in_production")
    ALGORITHM: str = "HS256"

settings = Settings()
