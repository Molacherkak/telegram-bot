"""Progress tracking, formatting, and throttled UI updates for Telegram."""

import time
from typing import Callable, Coroutine, Optional, Any


def format_bytes(size_bytes: Optional[int]) -> str:
    """Formats bytes into human-readable string."""
    if size_bytes is None or size_bytes < 0:
        return "Unknown"
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.2f} GB"


def format_speed(bytes_per_sec: Optional[float]) -> str:
    """Formats transfer speed into human-readable string."""
    if bytes_per_sec is None or bytes_per_sec <= 0:
        return "N/A"
    return f"{format_bytes(int(bytes_per_sec))}/s"


def format_eta(seconds: Optional[int]) -> str:
    """Formats ETA seconds into MM:SS or HH:MM:SS."""
    if seconds is None or seconds < 0:
        return "N/A"
    if seconds >= 3600:
        hours = seconds // 3600
        minutes = (seconds % 3600) // 60
        secs = seconds % 60
        return f"{hours:02d}:{minutes:02d}:{secs:02d}"
    minutes = seconds // 60
    secs = seconds % 60
    return f"{minutes:02d}:{secs:02d}"


def generate_progress_bar(percent: float, length: int = 10) -> str:
    """
    Renders visual bar: ████████░░ 80%
    Clamps percent between 0 and 100.
    """
    clamped = max(0.0, min(100.0, percent))
    filled_len = int(round(length * (clamped / 100.0)))
    empty_len = length - filled_len
    bar = "█" * filled_len + "░" * empty_len
    return f"{bar} {int(clamped)}%"


class ProgressTracker:
    """
    Throttled progress tracker to safely update Telegram messages without hit FloodWait limits.
    Telegram allows editing messages approximately once every 1.5 - 2 seconds.
    """

    def __init__(
        self,
        update_coro: Optional[Callable[[str], Coroutine[Any, Any, None]]] = None,
        throttle_interval: float = 2.0,
    ):
        self.update_coro = update_coro
        self.throttle_interval = throttle_interval
        self.last_update_time = 0.0
        self.start_time = time.monotonic()
        self.last_bytes = 0
        self.cancelled = False

    def reset_phase_timer(self) -> None:
        """Resets timer when transitioning to a new transfer phase (e.g., R2 upload)."""
        self.start_time = time.monotonic()
        self.last_update_time = 0.0
        self.last_bytes = 0

    def should_update(self, force: bool = False) -> bool:
        """Fast thread-safe check to avoid scheduling unnecessary event-loop tasks."""
        if force:
            return True
        if self.last_update_time == 0.0:
            return True
        return (time.monotonic() - self.last_update_time) >= self.throttle_interval

    def cancel(self) -> None:
        """Flags current operation as cancelled."""
        self.cancelled = True

    def is_cancelled(self) -> bool:
        return self.cancelled

    async def report_download(
        self,
        downloaded_bytes: int,
        total_bytes: Optional[int],
        speed: Optional[float] = None,
        eta: Optional[int] = None,
        force: bool = False,
    ) -> None:
        """Renders download progress text and updates message if throttle interval passed."""
        if not self.should_update(force=force):
            return

        self.last_update_time = time.monotonic()

        if total_bytes and total_bytes > 0:
            percent = (downloaded_bytes / total_bytes) * 100.0
            bar = generate_progress_bar(percent)
            size_line = f"Size: {format_bytes(downloaded_bytes)} / {format_bytes(total_bytes)}"
        else:
            bar = None
            size_line = f"Downloaded: {format_bytes(downloaded_bytes)}"

        lines = ["📥 Downloading..."]
        if bar:
            lines.append("")
            lines.append(bar)
            lines.append("")
        else:
            lines.append("")

        lines.append(size_line)
        if speed and speed > 0:
            lines.append(f"Speed: {format_speed(speed)}")
        if eta is not None and eta > 0:
            lines.append(f"ETA: {format_eta(eta)}")

        text = "\n".join(lines)
        if self.update_coro:
            try:
                await self.update_coro(text)
            except Exception:
                pass

    async def report_r2_upload(
        self,
        uploaded_bytes: int,
        total_bytes: int,
        force: bool = False,
    ) -> None:
        """Renders Cloudflare R2 upload progress."""
        if not self.should_update(force=force):
            return

        now = time.monotonic()
        self.last_update_time = now
        elapsed = max(0.1, now - self.start_time)
        speed = uploaded_bytes / elapsed

        percent = (uploaded_bytes / total_bytes) * 100.0 if total_bytes > 0 else 0.0
        bar = generate_progress_bar(percent)

        eta = int((total_bytes - uploaded_bytes) / speed) if speed > 0 and total_bytes > uploaded_bytes else 0

        lines = [
            "☁️ Uploading to Cloudflare R2...",
            "",
            bar,
            "",
            f"Uploaded: {format_bytes(uploaded_bytes)} / {format_bytes(total_bytes)}",
            f"Speed: {format_speed(speed)}",
            f"ETA: {format_eta(eta)}",
        ]

        text = "\n".join(lines)
        if self.update_coro:
            try:
                await self.update_coro(text)
            except Exception:
                pass

    async def report_telegram_upload(
        self,
        percent: Optional[float] = None,
        force: bool = False,
    ) -> None:
        """Renders Telegram upload progress."""
        if not self.should_update(force=force):
            return

        self.last_update_time = time.monotonic()
        lines = ["📤 Sending to Telegram..."]

        if percent is not None and percent >= 0:
            lines.append("")
            lines.append(generate_progress_bar(percent))

        text = "\n".join(lines)
        if self.update_coro:
            try:
                await self.update_coro(text)
            except Exception:
                pass
