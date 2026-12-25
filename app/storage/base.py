"""Abstract base class for cloud storage providers."""

from abc import ABC, abstractmethod
from pathlib import Path
from typing import Callable, Optional


class StorageProvider(ABC):
    """Abstract interface for external storage providers (Cloudflare R2, AWS S3, etc.)."""

    @abstractmethod
    def upload_file(
        self,
        local_path: Path,
        object_key: str,
        content_type: Optional[str] = None,
        progress_callback: Optional[Callable[[int], None]] = None,
    ) -> str:
        """
        Uploads a local file to cloud storage.
        Uses chunked/multipart transfer so files are never read into memory at once.
        Returns the public or presigned download URL.
        """
        pass

    @abstractmethod
    def get_file_url(self, object_key: str, expires_in: int = 86400) -> str:
        """Generates a downloadable URL (public or presigned)."""
        pass

    @abstractmethod
    def delete_file(self, object_key: str) -> bool:
        """Deletes an object from cloud storage. Returns True if deleted successfully."""
        pass

    @abstractmethod
    def file_exists(self, object_key: str) -> bool:
        """Checks if an object exists in cloud storage."""
        pass

    @abstractmethod
    def cleanup_old_files(self, max_age_hours: int) -> int:
        """Deletes files older than max_age_hours based on LastModified timestamp. Returns count of deleted files."""
        pass
