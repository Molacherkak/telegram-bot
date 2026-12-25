"""Cleanup utilities for local temporary storage and R2 TTL maintenance."""

import asyncio
import os
import shutil
import time
from pathlib import Path
from typing import Optional

from app.config import settings
from app.logger import logger
from app.storage.base import StorageProvider


def cleanup_local_file(file_path: Optional[Path]) -> bool:
    """Safely removes a local downloaded file from disk."""
    if not file_path:
        return False
    try:
        path = Path(file_path)
        if path.exists() and path.is_file():
            path.unlink()
            logger.info(f"Cleaned up local file: {path.name}")
            return True
    except Exception as e:
        logger.warning(f"Failed to cleanup local file {file_path}: {e}")
    return False


def cleanup_local_dir(dir_path: Optional[Path]) -> bool:
    """Safely removes an isolated temporary session directory and leftover artifacts."""
    if not dir_path:
        return False
    try:
        path = Path(dir_path)
        temp_root = settings.temp_dir.resolve()
        resolved = path.resolve()
        # Never delete TEMP_DIR itself or paths outside TEMP_DIR
        if resolved == temp_root or temp_root not in resolved.parents:
            return False
        if path.exists() and path.is_dir():
            shutil.rmtree(path)
            logger.info(f"Cleaned up local session directory: {path.name}")
            return True
    except Exception as e:
        logger.warning(f"Failed to cleanup local dir {dir_path}: {e}")
    return False


def cleanup_old_temp_files(max_age_hours: Optional[int] = None) -> int:
    """Scans TEMP_DIR for leftover files and session directories older than max_age_hours and removes them."""
    hours = max_age_hours or settings.file_ttl_hours
    cutoff = time.time() - (hours * 3600)
    cleaned = 0

    temp_dir = settings.temp_dir
    if not temp_dir.exists():
        return 0

    try:
        for item in temp_dir.iterdir():
            if item.name == ".gitkeep":
                continue
            try:
                if item.stat().st_mtime < cutoff:
                    if item.is_file():
                        item.unlink()
                        cleaned += 1
                        logger.info(f"Cleaned up abandoned temp file: {item.name}")
                    elif item.is_dir():
                        shutil.rmtree(item)
                        cleaned += 1
                        logger.info(f"Cleaned up abandoned temp directory: {item.name}")
            except Exception as ex:
                logger.warning(f"Could not remove {item.name}: {ex}")
    except Exception as e:
        logger.error(f"Error during local temp cleanup: {e}")

    return cleaned


async def run_periodic_cleanup(storage_provider: Optional[StorageProvider] = None) -> None:
    """Runs periodic cleanup for both local files and Cloudflare R2."""
    logger.info("Running periodic cleanup cycle...")
    local_cleaned = await asyncio.to_thread(cleanup_old_temp_files, settings.file_ttl_hours)

    r2_cleaned = 0
    if storage_provider and settings.is_r2_configured:
        try:
            r2_cleaned = await asyncio.to_thread(
                storage_provider.cleanup_old_files, settings.file_ttl_hours
            )
        except Exception as e:
            logger.warning(f"Periodic R2 cleanup skipped or failed: {e}")

    logger.info(f"Cleanup cycle completed: local={local_cleaned}, R2={r2_cleaned}")
