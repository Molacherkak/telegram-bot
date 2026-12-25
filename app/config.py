"""Configuration management for Telegram Personal Downloader Bot."""

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

# Optional dotenv support
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


def _get_bool(key: str, default: bool = False) -> bool:
    val = os.getenv(key)
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "y", "on"}


def _get_int(key: str, default: int) -> int:
    val = os.getenv(key)
    if val is None:
        return default
    try:
        return int(val.strip())
    except ValueError:
        return default


@dataclass
class Settings:
    # Telegram Bot
    bot_token: str = field(default_factory=lambda: os.getenv("BOT_TOKEN", "").strip())
    allowed_user_id: Optional[int] = field(
        default_factory=lambda: int(os.getenv("ALLOWED_USER_ID", "0").strip())
        if os.getenv("ALLOWED_USER_ID", "").strip().isdigit()
        else None
    )

    # Size threshold
    telegram_upload_limit_mb: int = field(
        default_factory=lambda: _get_int("TELEGRAM_UPLOAD_LIMIT_MB", 50)
    )

    # Local Bot API
    telegram_local_api: bool = field(
        default_factory=lambda: _get_bool("TELEGRAM_LOCAL_API", False)
    )
    telegram_api_base: str = field(
        default_factory=lambda: os.getenv("TELEGRAM_API_BASE", "").strip()
    )

    # Cloudflare R2
    r2_endpoint: str = field(default_factory=lambda: os.getenv("R2_ENDPOINT", "").strip())
    r2_access_key: str = field(default_factory=lambda: os.getenv("R2_ACCESS_KEY", "").strip())
    r2_secret_key: str = field(default_factory=lambda: os.getenv("R2_SECRET_KEY", "").strip())
    r2_bucket: str = field(default_factory=lambda: os.getenv("R2_BUCKET", "").strip())
    r2_public_base_url: str = field(
        default_factory=lambda: os.getenv("R2_PUBLIC_BASE_URL", "").strip().rstrip("/")
    )

    # Operations & Limits
    max_concurrent_downloads: int = field(
        default_factory=lambda: max(1, _get_int("MAX_CONCURRENT_DOWNLOADS", 1))
    )
    download_timeout: int = field(
        default_factory=lambda: _get_int("DOWNLOAD_TIMEOUT", 3600)
    )
    file_ttl_hours: int = field(
        default_factory=lambda: _get_int("FILE_TTL_HOURS", 24)
    )
    cache_enabled: bool = field(
        default_factory=lambda: _get_bool("CACHE_ENABLED", True)
    )

    # Directories
    temp_dir: Path = field(
        default_factory=lambda: Path(os.getenv("TEMP_DIR", "./downloads")).resolve()
    )
    data_dir: Path = field(
        default_factory=lambda: Path(os.getenv("DATA_DIR", "./data")).resolve()
    )

    @property
    def telegram_upload_limit_bytes(self) -> int:
        """Returns the size limit in bytes."""
        return self.telegram_upload_limit_mb * 1024 * 1024

    @property
    def is_r2_configured(self) -> bool:
        """Checks whether Cloudflare R2 credentials are completely provided."""
        return bool(
            self.r2_endpoint
            and self.r2_access_key
            and self.r2_secret_key
            and self.r2_bucket
        )

    def validate(self) -> list[str]:
        """Validates configuration and returns a list of warning/error messages."""
        issues = []
        if not self.bot_token:
            issues.append("BOT_TOKEN is missing or empty.")
        if self.allowed_user_id is None or self.allowed_user_id <= 0:
            issues.append("ALLOWED_USER_ID is not configured. Bot will reject all requests.")
        if not self.is_r2_configured:
            issues.append(
                "Cloudflare R2 is not fully configured. Files larger than "
                f"{self.telegram_upload_limit_mb}MB will not be processable via R2."
            )
        return issues

    def ensure_directories(self) -> None:
        """Ensures that required local storage directories exist."""
        self.temp_dir.mkdir(parents=True, exist_ok=True)
        self.data_dir.mkdir(parents=True, exist_ok=True)

    def __repr__(self) -> str:
        """Safe representation without exposing secrets in logs."""
        masked_token = f"{self.bot_token[:4]}...{self.bot_token[-4:]}" if len(self.bot_token) > 8 else "***"
        masked_key = f"{self.r2_access_key[:4]}...{self.r2_access_key[-4:]}" if len(self.r2_access_key) > 8 else "***"
        return (
            f"Settings("
            f"bot_token='{masked_token}', "
            f"allowed_user_id={self.allowed_user_id}, "
            f"upload_limit={self.telegram_upload_limit_mb}MB, "
            f"r2_configured={self.is_r2_configured}, "
            f"r2_bucket='{self.r2_bucket}', "
            f"r2_access_key='{masked_key}', "
            f"local_api={self.telegram_local_api}, "
            f"max_concurrent={self.max_concurrent_downloads})"
        )


# Global settings singleton
settings = Settings()
