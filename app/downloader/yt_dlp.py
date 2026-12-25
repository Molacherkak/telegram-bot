"""yt-dlp integration for video and audio extraction."""

import asyncio
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from app.downloader.manager import (
    AudioFormatOption,
    MediaInfo,
    VideoFormatOption,
    sanitize_filename,
)
from app.logger import logger
from app.services.progress import ProgressTracker

try:
    import yt_dlp
    YT_DLP_AVAILABLE = True
except ImportError:
    yt_dlp = None
    YT_DLP_AVAILABLE = False


class DownloadCancelledException(Exception):
    """Raised when user cancels active download."""
    pass


class YtDlpDownloader:
    """Downloader implementation wrapping yt-dlp."""

    def __init__(self):
        if not YT_DLP_AVAILABLE:
            logger.warning("yt-dlp is not installed in the current environment.")

    def _get_base_ydl_opts(self) -> Dict[str, Any]:
        return {
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
            "extract_flat": False,
            "retries": 3,
            "fragment_retries": 3,
            "concurrent_fragment_downloads": 4,
            "socket_timeout": 30,
        }

    async def extract_metadata(self, url: str) -> MediaInfo:
        """Extracts media metadata without downloading the file."""
        if not YT_DLP_AVAILABLE:
            raise RuntimeError("yt-dlp is not available.")

        def _extract() -> Dict[str, Any]:
            opts = self._get_base_ydl_opts()
            with yt_dlp.YoutubeDL(opts) as ydl:
                return ydl.extract_info(url, download=False)

        info = await asyncio.to_thread(_extract)
        if not info:
            raise ValueError("No media information could be extracted.")

        if info.get("is_live"):
            raise ValueError("Live streams cannot be downloaded.")

        title = info.get("title", "Untitled")
        duration = info.get("duration")
        thumbnail = info.get("thumbnail")
        extractor = info.get("extractor", "Generic")
        parsed_url = urlparse(url)
        domain = parsed_url.netloc or extractor

        # Extract available video formats
        raw_formats = info.get("formats", [])
        video_opts = self._filter_video_formats(raw_formats)
        audio_opts = self._filter_audio_formats(raw_formats)

        estimated_size = info.get("filesize") or info.get("filesize_approx")

        return MediaInfo(
            url=url,
            title=title,
            extractor=extractor,
            domain=domain,
            duration_seconds=duration,
            thumbnail_url=thumbnail,
            filesize_estimate=estimated_size,
            video_formats=video_opts,
            audio_formats=audio_opts,
            is_live=bool(info.get("is_live")),
        )

    def _filter_video_formats(self, formats: List[Dict[str, Any]]) -> List[VideoFormatOption]:
        """
        Discovers supported video resolutions from raw formats:
        360p, 480p, 720p, 1080p, and Best.
        Only includes resolutions present in the source!
        """
        available_heights = set()
        for f in formats:
            # Must have video codec
            if f.get("vcodec") != "none" and f.get("height"):
                height = f.get("height")
                if height in (360, 480, 720, 1080):
                    available_heights.add(height)

        options: List[VideoFormatOption] = []

        # Standard requested targets
        for h in [360, 480, 720, 1080]:
            if h in available_heights:
                options.append(
                    VideoFormatOption(
                        format_id=f"video_{h}p",
                        label=f"{h}p",
                        height=h,
                        ext="mp4",
                    )
                )

        # Always include Best Quality option
        options.append(
            VideoFormatOption(
                format_id="video_best",
                label="Best Quality",
                ext="mp4",
            )
        )

        return options

    def _filter_audio_formats(self, formats: List[Dict[str, Any]]) -> List[AudioFormatOption]:
        """Audio formats requested: MP3, M4A, Original."""
        return [
            AudioFormatOption(
                format_id="audio_mp3",
                label="MP3",
                codec="mp3",
                ext="mp3",
            ),
            AudioFormatOption(
                format_id="audio_m4a",
                label="M4A",
                codec="m4a",
                ext="m4a",
            ),
            AudioFormatOption(
                format_id="audio_original",
                label="Original Audio",
                codec="original",
                ext="m4a",
            ),
        ]

    async def download_media(
        self,
        url: str,
        format_id: str,
        dest_dir: Path,
        progress_tracker: Optional[ProgressTracker] = None,
    ) -> Path:
        """Downloads media using yt-dlp with realtime progress and cancellation checks."""
        if not YT_DLP_AVAILABLE:
            raise RuntimeError("yt-dlp is not available.")

        dest_dir.mkdir(parents=True, exist_ok=True)
        loop = asyncio.get_running_loop()

        # Build format selection string for yt-dlp
        ydl_opts = self._get_base_ydl_opts()

        clean_out_template = str(dest_dir / "%(title).80s_%(id)s.%(ext)s")

        if format_id.startswith("video_"):
            height_str = format_id.replace("video_", "").replace("p", "")
            if height_str == "best":
                ydl_opts["format"] = "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best"
            else:
                h = int(height_str)
                ydl_opts["format"] = (
                    f"bestvideo[height<={h}][ext=mp4]+bestaudio[ext=m4a]/"
                    f"best[height<={h}][ext=mp4]/best"
                )
            ydl_opts["merge_output_format"] = "mp4"

        elif format_id.startswith("audio_"):
            codec = format_id.replace("audio_", "")
            if codec == "m4a":
                ydl_opts["format"] = "bestaudio[ext=m4a]/bestaudio/best"
                ydl_opts["postprocessors"] = [
                    {
                        "key": "FFmpegExtractAudio",
                        "preferredcodec": "m4a",
                    }
                ]
            elif codec == "mp3":
                ydl_opts["format"] = "bestaudio/best"
                ydl_opts["postprocessors"] = [
                    {
                        "key": "FFmpegExtractAudio",
                        "preferredcodec": "mp3",
                        "preferredquality": "192",
                    }
                ]
            else:
                ydl_opts["format"] = "bestaudio/best"
        else:
            ydl_opts["format"] = "best"

        ydl_opts["outtmpl"] = clean_out_template

        downloaded_file: Dict[str, Any] = {"path": None}

        def progress_hook(d: Dict[str, Any]) -> None:
            if progress_tracker and progress_tracker.is_cancelled():
                raise DownloadCancelledException("Download cancelled by user.")

            status = d.get("status")
            if status == "downloading" and progress_tracker:
                if not progress_tracker.should_update():
                    return

                downloaded = d.get("downloaded_bytes", 0)
                total = d.get("total_bytes") or d.get("total_bytes_estimate")
                speed = d.get("speed")
                eta = d.get("eta")

                # Schedule async progress update on the event loop
                asyncio.run_coroutine_threadsafe(
                    progress_tracker.report_download(downloaded, total, speed, eta),
                    loop,
                )

            elif status == "finished":
                filename = d.get("filename")
                if filename:
                    downloaded_file["path"] = Path(filename)

        ydl_opts["progress_hooks"] = [progress_hook]

        def _execute_download() -> Path:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=True)
                # Determine final file path
                if downloaded_file["path"] and downloaded_file["path"].exists():
                    return downloaded_file["path"]

                # Fallback to standard filename resolution
                target_path = Path(ydl.prepare_filename(info))
                # Check for merged mp4 extension
                if not target_path.exists():
                    mp4_alt = target_path.with_suffix(".mp4")
                    if mp4_alt.exists():
                        return mp4_alt
                    mp3_alt = target_path.with_suffix(".mp3")
                    if mp3_alt.exists():
                        return mp3_alt
                    m4a_alt = target_path.with_suffix(".m4a")
                    if m4a_alt.exists():
                        return m4a_alt

                return target_path

        try:
            final_path = await asyncio.to_thread(_execute_download)
            if not final_path.exists():
                # Search dest_dir for the most recently created file if needed
                files = [f for f in dest_dir.glob("*") if f.is_file() and f.name != ".gitkeep"]
                if files:
                    final_path = max(files, key=lambda f: f.stat().st_mtime)

            logger.info(f"Downloaded file ready: {final_path.name} ({final_path.stat().st_size} bytes)")
            return final_path

        except DownloadCancelledException:
            logger.info("yt-dlp download cancelled.")
            raise
        except Exception as e:
            logger.error(f"yt-dlp download failed: {e}")
            raise
