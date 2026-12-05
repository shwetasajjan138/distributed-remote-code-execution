import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys

# Ensure api models can be imported if needed, or import shared models
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "api"))
import models

def get_sync_database_url() -> str:
    url = os.getenv("DATABASE_URL", "postgresql://judge_user:judge_secure_password_123@postgres:5432/online_judge_db")
    # Convert asyncpg to psycopg2 / sync postgresql if present
    if "postgresql+asyncpg://" in url:
        url = url.replace("postgresql+asyncpg://", "postgresql://")
    return url

sync_engine = None
SyncSessionLocal = None

def init_sync_db():
    global sync_engine, SyncSessionLocal
    if sync_engine is None:
        db_url = get_sync_database_url()
        sync_engine = create_engine(db_url, pool_pre_ping=True, echo=False)
        SyncSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)
    return SyncSessionLocal

def get_sync_session():
    Session = init_sync_db()
    return Session()
