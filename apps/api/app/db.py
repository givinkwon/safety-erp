from __future__ import annotations

from pymongo import MongoClient
from pymongo.collection import Collection
from pymongo.database import Database

from app.config import settings


class MongoManager:
    def __init__(self) -> None:
        self.client: MongoClient | None = None
        self.database: Database | None = None
        self.error: str | None = None

    def connect(self) -> None:
        try:
            self.client = MongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=3000)
            self.client.admin.command("ping")
            self.database = self.client[settings.mongodb_db_name]
            self.error = None
        except Exception as exc:  # pragma: no cover - env dependent
            self.client = None
            self.database = None
            self.error = str(exc)

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
        self.client = None
        self.database = None

    def get_collection(self, name: str) -> Collection:
        if self.database is None:
            raise RuntimeError(self.error or "MongoDB is not connected")
        return self.database[name]


mongo = MongoManager()

