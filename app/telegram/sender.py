"""Telegram file sender handling Direct Local and Cloudflare R2 transfers."""

import os
from pathlib import Path
from typing import Optional

from app.config import settings
from app.logger import logger
from app.services.progress import ProgressTracker

try:
    from aiogram import Bot
    from aiogram.types import FSInputFile, URLInputFile
    AIOGRAM_AVAILABLE = True
except ImportError:
    AIOGRAM_AVAILABLE = False
    Bot = None
    FSInputFile = None
    URLInputFile = None


class TelegramSender:
    """Manages file delivery to Telegram users via direct streaming or R2 storage."""

    def __init__(self, bot: Optional[Bot] = None):
        self.bot = bot

    async def send_media_direct(
        self,
        chat_id: int,
        local_path: Path,
        media_type: str,
        title: str,
        caption: str,
        duration: Optional[int] = None,
        progress_tracker: Optional[ProgressTracker] = None,
    ) -> bool:
        """
        Sends local file directly to Telegram (for files <= 50MB, or with Local Bot API).
        Uses filesystem metadata and avoids reading entire file into RAM.
        """
        if not self.bot or not AIOGRAM_AVAILABLE:
            raise RuntimeError("aiogram or Bot instance is not available.")

        if not local_path.exists():
            raise FileNotFoundError(f"File not found: {local_path}")

        file_size = os.path.getsize(local_path)
        logger.info(
            f"Direct Telegram upload: file='{local_path.name}', size={file_size} bytes, "
            f"chat_id={chat_id}, type={media_type}"
        )

        if progress_tracker:
            await progress_tracker.report_telegram_upload(percent=50, force=True)

        input_file = FSInputFile(path=str(local_path), filename=local_path.name)

        try:
            if media_type == "video":
                await self.bot.send_video(
                    chat_id=chat_id,
                    video=input_file,
                    caption=caption,
                    duration=duration or 0,
                    supports_streaming=True,
                )
            elif media_type == "audio":
                await self.bot.send_audio(
                    chat_id=chat_id,
                    audio=input_file,
                    caption=caption,
                    title=title,
                    duration=duration or 0,
                )
            else:
                await self.bot.send_document(
                    chat_id=chat_id,
                    document=input_file,
                    caption=caption,
                )

            if progress_tracker:
                await progress_tracker.report_telegram_upload(percent=100, force=True)

            logger.info(f"Direct Telegram upload succeeded for {local_path.name}")
            return True

        except Exception as e:
            logger.error(f"Direct Telegram upload failed: {e}")
            raise

    async def send_media_from_r2(
        self,
        chat_id: int,
        r2_url: str,
        filename: str,
        media_type: str,
        title: str,
        caption: str,
        duration: Optional[int] = None,
        progress_tracker: Optional[ProgressTracker] = None,
    ) -> bool:
        """
        Sends media file to Telegram using Cloudflare R2 URL (for files > 50MB).
        Telegram servers fetch the file directly from R2.
        """
        if not self.bot or not AIOGRAM_AVAILABLE:
            raise RuntimeError("aiogram or Bot instance is not available.")

        logger.info(f"R2-to-Telegram delivery: url={r2_url[:60]}... type={media_type}")

        if progress_tracker:
            await progress_tracker.report_telegram_upload(percent=30, force=True)

        input_file = URLInputFile(url=r2_url, filename=filename)

        try:
            if media_type == "video":
                await self.bot.send_video(
                    chat_id=chat_id,
                    video=input_file,
                    caption=caption,
                    duration=duration or 0,
                    supports_streaming=True,
                )
            elif media_type == "audio":
                await self.bot.send_audio(
                    chat_id=chat_id,
                    audio=input_file,
                    caption=caption,
                    title=title,
                    duration=duration or 0,
                )
            else:
                await self.bot.send_document(
                    chat_id=chat_id,
                    document=input_file,
                    caption=caption,
                )

            if progress_tracker:
                await progress_tracker.report_telegram_upload(percent=100, force=True)

            logger.info(f"R2-to-Telegram delivery succeeded for {filename}")
            return True

        except Exception as e:
            logger.error(f"R2-to-Telegram delivery failed: {e}")
            raise
