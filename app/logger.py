"""Structured and secure logging for Telegram Personal Downloader Bot."""

import logging
import sys
from typing import Optional


class SecretFilter(logging.Filter):
    """Filter that strips out known secrets if they happen to appear in logs."""

    def __init__(self, secrets_to_mask: Optional[list[str]] = None):
        super().__init__()
        self.secrets_to_mask = [s for s in (secrets_to_mask or []) if s and len(s) >= 4]

    def filter(self, record: logging.LogRecord) -> bool:
        msg = str(record.msg)
        for secret in self.secrets_to_mask:
            if secret in msg:
                msg = msg.replace(secret, "***MASKED***")
        record.msg = msg
        return True


def setup_logger(name: str = "telegram_downloader", level: int = logging.INFO) -> logging.Logger:
    """Configures and returns standard logger."""
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger

    logger.setLevel(level)
    handler = logging.StreamHandler(sys.stdout)
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)

    # Do not propagate to root logger multiple times
    logger.propagate = False
    return logger


logger = setup_logger()


def log_download_event(
    download_id: str,
    user_id: int,
    domain: str,
    status: str,
    file_size_bytes: Optional[int] = None,
    duration_sec: Optional[float] = None,
    error: Optional[str] = None
) -> None:
    """Structured logging for download lifecycle events."""
    size_str = f"{file_size_bytes / (1024 * 1024):.1f}MB" if file_size_bytes is not None else "N/A"
    duration_str = f"{duration_sec:.1f}s" if duration_sec is not None else "N/A"
    err_str = f" | error='{error}'" if error else ""

    msg = (
        f"[DOWNLOAD] id={download_id} | user={user_id} | domain={domain} | "
        f"status={status} | size={size_str} | duration={duration_str}{err_str}"
    )

    if status in ("FAILED", "ERROR"):
        logger.error(msg)
    elif status == "WARNING":
        logger.warning(msg)
    else:
        logger.info(msg)
