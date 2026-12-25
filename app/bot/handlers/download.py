"""URL link handler and metadata presentation."""

from urllib.parse import urlparse
from app.config import settings
from app.logger import logger, log_download_event
from app.downloader.manager import DownloadManager, is_safe_url
from app.services.progress import format_bytes
from app.bot.keyboards.formats import build_formats_keyboard
from app.bot.sessions import session_manager
from .commands import check_auth

try:
    from aiogram import Router, F
    from aiogram.types import Message
    AIOGRAM_AVAILABLE = True
    router = Router()
except ImportError:
    AIOGRAM_AVAILABLE = False
    Router = None
    F = None
    Message = None
    router = None


downloader = DownloadManager()

if AIOGRAM_AVAILABLE and router:

    @router.message(F.text)
    async def handle_url(message: Message):
        user_id = message.from_user.id

        # 1. Authorization check
        if not check_auth(user_id):
            await message.reply("⛔ دسترسی غیرمجاز: این ربات فقط برای استفاده شخصی مدیر آن است.")
            return

        text = message.text.strip()

        # Check if text is a URL
        parsed = urlparse(text)
        if not parsed.scheme or parsed.scheme not in ("http", "https"):
            await message.reply("لطفاً یک لینک معتبر ویدیو، صدا یا فایل (با http یا https) ارسال کنید.")
            return

        # 2. Security validation
        if not is_safe_url(text):
            await message.reply("❌ لینک ارسال‌شده نامعتبر یا غیرمجاز است.")
            return

        # 3. Concurrency check
        if session_manager.is_busy():
            await message.reply("⏳ در حال حاضر یک دانلود دیگر در حال انجام است. لطفاً تا اتمام آن صبر کنید.")
            return

        status_msg = await message.reply("🔎 Checking link...")

        try:
            # 4. Extract metadata via yt-dlp
            media_info = await downloader.get_metadata(text)

            session_id = session_manager.create_session(user_id, text, media_info)

            # 5. Format info card
            size_str = format_bytes(media_info.filesize_estimate) if media_info.filesize_estimate else "تخمینی / متغیر بر اساس کیفیت"
            caption_text = (
                f"🎬 **{media_info.title}**\n\n"
                f"⏱ **مدت زمان:** {media_info.formatted_duration}\n"
                f"📦 **حجم تخمینی:** {size_str}\n"
                f"🌐 **منبع:** {media_info.extractor} ({media_info.domain})\n\n"
                "👇 لطفاً کیفیت یا فرمت مورد نظر را انتخاب کنید:"
            )

            keyboard = build_formats_keyboard(session_id, media_info)

            # Send with thumbnail if present
            if media_info.thumbnail_url:
                try:
                    await message.reply_photo(
                        photo=media_info.thumbnail_url,
                        caption=caption_text,
                        reply_markup=keyboard,
                        parse_mode="Markdown",
                    )
                    await status_msg.delete()
                    return
                except Exception as ex:
                    logger.warning(f"Could not send thumbnail photo: {ex}")

            # Fallback to editing the text message
            await status_msg.edit_text(
                text=caption_text,
                reply_markup=keyboard,
                parse_mode="Markdown",
            )

        except Exception as e:
            logger.error(f"Failed to check link '{text}': {e}")
            log_download_event(
                download_id="N/A",
                user_id=user_id,
                domain=parsed.netloc,
                status="FAILED",
                error=str(e),
            )
            await status_msg.edit_text("❌ منبع این لینک پشتیبانی نمی‌شود یا دریافت اطلاعات آن با خطا مواجه شد.")
