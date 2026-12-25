"""Application entry point for Telegram Personal Downloader Bot."""

import asyncio
import signal
import sys
from typing import Optional

from app.config import settings
from app.logger import logger
from app.services.cleanup import run_periodic_cleanup
from app.storage.r2 import R2StorageProvider

try:
    from aiogram import Bot, Dispatcher
    from aiogram.client.default import DefaultBotProperties
    from aiogram.client.session.aiohttp import AiohttpSession
    from aiogram.client.telegram import TelegramAPIServer
    from aiogram.enums import ParseMode
    AIOGRAM_AVAILABLE = True
except ImportError:
    AIOGRAM_AVAILABLE = False
    Bot = None
    Dispatcher = None


async def periodic_cleanup_worker(storage_provider: Optional[R2StorageProvider], interval_seconds: int = 3600):
    """Periodically triggers local and R2 TTL cleanup."""
    while True:
        try:
            await asyncio.sleep(interval_seconds)
            await run_periodic_cleanup(storage_provider)
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"Error in cleanup worker: {e}")


def create_bot() -> Bot:
    """Configures and builds aiogram Bot instance, supporting Local Bot API."""
    if settings.telegram_local_api and settings.telegram_api_base:
        logger.info(f"Using Local Telegram Bot API at: {settings.telegram_api_base}")
        api_server = TelegramAPIServer.from_base(settings.telegram_api_base)
        session = AiohttpSession(api=api_server, timeout=300)
    else:
        session = AiohttpSession(timeout=300)

    bot = Bot(
        token=settings.bot_token,
        session=session,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )
    return bot


async def main():
    """Main async bootstrap."""
    logger.info("Initializing Telegram Personal Downloader Bot...")

    # Ensure required storage paths exist
    settings.ensure_directories()

    # Configuration validation
    issues = settings.validate()
    for issue in issues:
        logger.warning(f"[CONFIG WARNING] {issue}")

    if not settings.bot_token:
        logger.critical("BOT_TOKEN is not set. Please provide it in your .env file.")
        sys.exit(1)

    if not AIOGRAM_AVAILABLE:
        logger.critical("aiogram is not installed. Please run: pip install -r requirements.txt")
        sys.exit(1)

    # Initialize Bot & Dispatcher
    bot = create_bot()
    dp = Dispatcher()

    # Register handlers
    from app.bot.handlers import commands_router, download_router, callbacks_router
    dp.include_router(commands_router)
    dp.include_router(download_router)
    dp.include_router(callbacks_router)

    # Storage provider for cleanup
    storage_provider = R2StorageProvider() if settings.is_r2_configured else None

    # Initial cleanup on startup
    await run_periodic_cleanup(storage_provider)

    # Launch background cleanup task
    cleanup_task = asyncio.create_task(
        periodic_cleanup_worker(storage_provider, interval_seconds=3600)
    )

    logger.info(f"Bot started successfully! Allowed User ID: {settings.allowed_user_id}")
    logger.info(f"Upload limit: {settings.telegram_upload_limit_mb} MB")

    try:
        await dp.start_polling(bot)
    finally:
        cleanup_task.cancel()
        await bot.session.close()
        logger.info("Bot stopped gracefully.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("Exiting application.")
