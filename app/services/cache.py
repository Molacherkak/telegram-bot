"""Lightweight SQLite-based cache and history manager using SHA-256 URL hashes."""

import hashlib
import sqlite3
import time
from pathlib import Path
from typing import Optional, Dict, Any, List

from app.config import settings
from app.logger import logger


def generate_cache_key(url: str, format_id: str) -> str:
    """Computes SHA-256 hash from normalized URL and selected format."""
    normalized = f"{url.strip()}|{format_id.strip()}".encode("utf-8")
    return hashlib.sha256(normalized).hexdigest()


class CacheManager:
    """Manages lightweight cached downloads and recent download history."""

    def __init__(self, db_path: Optional[Path] = None):
        settings.ensure_directories()
        self.db_path = db_path or (settings.data_dir / "cache.db")
        self._init_db()

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._get_connection() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA synchronous=NORMAL")
            conn.execute("""
                CREATE TABLE IF NOT EXISTS r2_cache (
                    url_hash TEXT PRIMARY KEY,
                    original_url TEXT NOT NULL,
                    format_id TEXT NOT NULL,
                    title TEXT,
                    file_size INTEGER,
                    r2_key TEXT NOT NULL,
                    r2_url TEXT,
                    created_at REAL NOT NULL
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS download_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    download_id TEXT NOT NULL,
                    user_id INTEGER NOT NULL,
                    domain TEXT,
                    title TEXT,
                    status TEXT NOT NULL,
                    file_size INTEGER,
                    created_at REAL NOT NULL
                )
            """)
            conn.commit()

    def get_cached_r2_file(self, url: str, format_id: str) -> Optional[Dict[str, Any]]:
        """Checks if URL + format exists in cache and returns record if found."""
        if not settings.cache_enabled:
            return None

        cache_key = generate_cache_key(url, format_id)
        try:
            with self._get_connection() as conn:
                cursor = conn.execute(
                    "SELECT * FROM r2_cache WHERE url_hash = ?", (cache_key,)
                )
                row = cursor.fetchone()
                if row:
                    return dict(row)
        except Exception as e:
            logger.error(f"Error reading cache: {e}")
        return None

    def store_cached_r2_file(
        self,
        url: str,
        format_id: str,
        title: str,
        file_size: int,
        r2_key: str,
        r2_url: str,
    ) -> None:
        """Stores R2 file metadata in cache."""
        if not settings.cache_enabled:
            return

        cache_key = generate_cache_key(url, format_id)
        try:
            with self._get_connection() as conn:
                conn.execute(
                    """
                    INSERT OR REPLACE INTO r2_cache
                    (url_hash, original_url, format_id, title, file_size, r2_key, r2_url, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (cache_key, url, format_id, title, file_size, r2_key, r2_url, time.time()),
                )
                conn.commit()
            logger.info(f"Stored in R2 cache: hash={cache_key[:10]}... key={r2_key}")
        except Exception as e:
            logger.error(f"Error storing cache: {e}")

    def invalidate_cached_r2_file(self, url: str, format_id: str) -> None:
        """Removes a file from cache when deleted from R2."""
        cache_key = generate_cache_key(url, format_id)
        try:
            with self._get_connection() as conn:
                conn.execute("DELETE FROM r2_cache WHERE url_hash = ?", (cache_key,))
                conn.commit()
        except Exception as e:
            logger.error(f"Error invalidating cache: {e}")

    def invalidate_by_key(self, r2_key: str) -> None:
        """Removes cache record by R2 object key."""
        try:
            with self._get_connection() as conn:
                conn.execute("DELETE FROM r2_cache WHERE r2_key = ?", (r2_key,))
                conn.commit()
        except Exception as e:
            logger.error(f"Error deleting cache key: {e}")

    def record_history(
        self,
        download_id: str,
        user_id: int,
        domain: str,
        title: str,
        status: str,
        file_size: Optional[int] = None,
    ) -> None:
        """Records a download event to local history."""
        try:
            with self._get_connection() as conn:
                conn.execute(
                    """
                    INSERT INTO download_history
                    (download_id, user_id, domain, title, status, file_size, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (download_id, user_id, domain, title, status, file_size or 0, time.time()),
                )
                conn.commit()
        except Exception as e:
            logger.error(f"Error writing history: {e}")

    def get_recent_history(self, limit: int = 5) -> List[Dict[str, Any]]:
        """Returns the most recent download history records."""
        try:
            with self._get_connection() as conn:
                cursor = conn.execute(
                    "SELECT * FROM download_history ORDER BY id DESC LIMIT ?", (limit,)
                )
                return [dict(row) for row in cursor.fetchall()]
        except Exception as e:
            logger.error(f"Error reading history: {e}")
            return []


cache_manager = CacheManager()
