"""Unit tests for StorageProvider abstraction and mock implementation."""

import unittest
from pathlib import Path
from typing import Optional, Callable
from app.storage.base import StorageProvider


class MockStorageProvider(StorageProvider):
    """In-memory mock storage provider for testing."""

    def __init__(self):
        self.files = {}
        self.deleted = []

    def upload_file(
        self,
        local_path: Path,
        object_key: str,
        content_type: Optional[str] = None,
        progress_callback: Optional[Callable[[int], None]] = None,
    ) -> str:
        self.files[object_key] = "uploaded_content"
        if progress_callback:
            progress_callback(1024)
        return f"https://mock-storage.test/{object_key}"

    def get_file_url(self, object_key: str, expires_in: int = 86400) -> str:
        return f"https://mock-storage.test/{object_key}"

    def delete_file(self, object_key: str) -> bool:
        if object_key in self.files:
            del self.files[object_key]
            self.deleted.append(object_key)
            return True
        return False

    def file_exists(self, object_key: str) -> bool:
        return object_key in self.files

    def cleanup_old_files(self, max_age_hours: int) -> int:
        count = len(self.files)
        self.files.clear()
        return count


class TestStorage(unittest.TestCase):
    def test_mock_storage_workflow(self):
        provider = MockStorageProvider()
        test_file = Path("/tmp/mock_video.mp4")

        # Upload
        url = provider.upload_file(test_file, "videos/v1.mp4")
        self.assertTrue(provider.file_exists("videos/v1.mp4"))
        self.assertEqual(url, "https://mock-storage.test/videos/v1.mp4")

        # Delete
        success = provider.delete_file("videos/v1.mp4")
        self.assertTrue(success)
        self.assertFalse(provider.file_exists("videos/v1.mp4"))
        self.assertIn("videos/v1.mp4", provider.deleted)


if __name__ == "__main__":
    unittest.main()
