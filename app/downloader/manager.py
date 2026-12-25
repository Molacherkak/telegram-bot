"""Download manager, URL validation, and media data models."""

import re
import socket
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional
from urllib.parse import urlparse

from app.logger import logger


@dataclass
class VideoFormatOption:
    """Represents a selectable video quality."""
    format_id: str
    label: str  # e.g. "360p", "720p", "1080p", "Best"
    resolution: Optional[str] = None
    height: Optional[int] = None
    filesize_estimate: Optional[int] = None
    ext: str = "mp4"


@dataclass
class AudioFormatOption:
    """Represents a selectable audio format."""
    format_id: str
    label: str  # e.g. "MP3", "M4A", "Original"
    codec: str  # "mp3", "m4a", "original"
    bitrate: Optional[int] = None
    filesize_estimate: Optional[int] = None
    ext: str = "mp3"


@dataclass
class MediaInfo:
    """Extracted metadata for a media link."""
    url: str
    title: str
    extractor: str
    domain: str
    duration_seconds: Optional[int] = None
    thumbnail_url: Optional[str] = None
    filesize_estimate: Optional[int] = None
    video_formats: List[VideoFormatOption] = field(default_factory=list)
    audio_formats: List[AudioFormatOption] = field(default_factory=list)
    is_live: bool = False

    @property
    def formatted_duration(self) -> str:
        """Returns duration in HH:MM:SS or MM:SS."""
        if not self.duration_seconds or self.duration_seconds <= 0:
            return "Unknown"
        h = self.duration_seconds // 3600
        m = (self.duration_seconds % 3600) // 60
        s = self.duration_seconds % 60
        if h > 0:
            return f"{h:02d}:{m:02d}:{s:02d}"
        return f"{m:02d}:{s:02d}"


def sanitize_filename(name: str, max_length: int = 80) -> str:
    """
    Sanitizes string into a safe file name, preventing path traversal
    and illegal filesystem characters.
    """
    # Replace dangerous characters with underscore
    clean = re.sub(r'[\\/*?:"<>|#%&{}\\<>*?/$!\'":@+`|=]', "_", name)
    # Remove control characters
    clean = re.sub(r'[\x00-\x1f\x7f]', "", clean)
    # Collapse multiple spaces or underscores
    clean = re.sub(r"[\s_]+", "_", clean).strip("._- ")
    if not clean:
        clean = "download"
    return clean[:max_length]


def is_safe_url(url: str) -> bool:
    """
    Validates URL scheme and protects against SSRF (Server-Side Request Forgery)
    by blocking private networks, localhost, metadata IP (169.254.169.254), etc.
    """
    try:
        parsed = urlparse(url.strip())
        if parsed.scheme not in ("http", "https"):
            return False

        hostname = parsed.hostname
        if not hostname:
            return False

        # Disallow loopback and local names
        hostname_lower = hostname.lower()
        if hostname_lower in ("localhost", "127.0.0.1", "::1", "0.0.0.0"):
            return False

        # Check if hostname is an IP address
        try:
            ip = socket.gethostbyname(hostname)
            # Check private ranges
            ip_parts = [int(p) for p in ip.split(".")]
            if len(ip_parts) == 4:
                # 127.0.0.0/8
                if ip_parts[0] == 127:
                    return False
                # 10.0.0.0/8
                if ip_parts[0] == 10:
                    return False
                # 172.16.0.0/12
                if ip_parts[0] == 172 and 16 <= ip_parts[1] <= 31:
                    return False
                # 192.168.0.0/16
                if ip_parts[0] == 192 and ip_parts[1] == 168:
                    return False
                # 169.254.0.0/16 (Link-local & cloud metadata)
                if ip_parts[0] == 169 and ip_parts[1] == 254:
                    return False
        except socket.error:
            # If DNS resolution fails during validation, it might be a normal external domain
            pass

        return True
    except Exception as e:
        logger.warning(f"URL validation error: {e}")
        return False


class DownloadManager:
    """Orchestrates metadata fetching and download execution across providers."""

    def __init__(self, downloader_impl=None):
        if downloader_impl is None:
            from .yt_dlp import YtDlpDownloader
            self.downloader = YtDlpDownloader()
        else:
            self.downloader = downloader_impl

    async def get_metadata(self, url: str) -> MediaInfo:
        """Fetches metadata for a given URL."""
        if not is_safe_url(url):
            raise ValueError("Invalid or restricted URL.")
        return await self.downloader.extract_metadata(url)

    async def download(
        self,
        url: str,
        format_id: str,
        dest_dir: Path,
        progress_tracker=None,
    ) -> Path:
        """Downloads file to dest_dir using chosen format."""
        if not is_safe_url(url):
            raise ValueError("Invalid or restricted URL.")
        return await self.downloader.download_media(url, format_id, dest_dir, progress_tracker)
