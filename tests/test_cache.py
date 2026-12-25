"""Unit tests for cache hashing, SQLite cache and history operations."""

import tempfile
import unittest
from pathlib import Path

from app.services.cache import CacheManager, generate_cache_key


class TestCache(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "test_cache.db"
        self.cache = CacheManager(db_path=self.db_path)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_generate_cache_key_deterministic(self):
        k1 = generate_cache_key("https://example.com/video", "720p")
        k2 = generate_cache_key("https://example.com/video", "720p")
        k3 = generate_cache_key("https://example.com/video", "1080p")
        self.assertEqual(k1, k2)
        self.assertNotEqual(k1, k3)
        self.assertEqual(len(k1), 64)  # SHA-256 hex string

    def test_store_and_retrieve_cache(self):
        url = "https://example.com/v1"
        fmt = "video_720p"
        self.cache.store_cached_r2_file(
            url=url,
            format_id=fmt,
            title="Test Video",
            file_size=60 * 1024 * 1024,
            r2_key="temp/test1234/video.mp4",
            r2_url="https://r2.dev/video.mp4",
        )

        record = self.cache.get_cached_r2_file(url, fmt)
        self.assertIsNotNone(record)
        self.assertEqual(record["title"], "Test Video")
        self.assertEqual(record["r2_key"], "temp/test1234/video.mp4")

    def test_invalidate_cache(self):
        url = "https://example.com/v2"
        fmt = "audio_mp3"
        self.cache.store_cached_r2_file(
            url=url,
            format_id=fmt,
            title="Song",
            file_size=10 * 1024 * 1024,
            r2_key="temp/test1234/song.mp3",
            r2_url="https://r2.dev/song.mp3",
        )

        self.cache.invalidate_by_key("temp/test1234/song.mp3")
        record = self.cache.get_cached_r2_file(url, fmt)
        self.assertIsNone(record)

    def test_download_history(self):
        self.cache.record_history(
            download_id="dl_1",
            user_id=12345,
            domain="youtube.com",
            title="My Video",
            status="SUCCESS",
            file_size=25000000,
        )
        recent = self.cache.get_recent_history(limit=5)
        self.assertEqual(len(recent), 1)
        self.assertEqual(recent[0]["title"], "My Video")
        self.assertEqual(recent[0]["domain"], "youtube.com")


if __name__ == "__main__":
    unittest.main()
