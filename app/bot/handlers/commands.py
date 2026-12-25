"""Command handlers (/start, /help, /status, /cancel)."""

from typing import Optional
from app.config import settings
from app.logger import logger
from app.services.cache import cache_manager
from app.services.progress import format_bytes
from app.bot.sessions import session_manager

try:
    from aiogram import Router
    from aiogram.filters import Command
    from aiogram.types import Message
    AIOGRAM_AVAILABLE = True
    router = Router()
except ImportError:
    AIOGRAM_AVAILABLE = False
    Router = None
    Command = None
    Message = None
    router = None


def check_auth(user_id: int) -> bool:
    """Checks whether the requesting user is the authorized owner."""
    if settings.allowed_user_id is None or settings.allowed_user_id <= 0:
        return False
    return user_id == settings.allowed_user_id


if AIOGRAM_AVAILABLE and router:

    @router.message(Command("start"))
    async def cmd_start(message: Message):
        if not check_auth(message.from_user.id):
            await message.reply("⛔ دسترسی غیرمجاز: این ربات فقط برای استفاده شخصی مدیر آن است.")
            return

        text = (
            "👋 **سلام! به بات شخصی دانلودر خوش آمدید.**\n\n"
            "من برای دانلود مطمئن فایل‌ها، ویدیوها و موزیک‌ها در خدمت شما هستم.\n\n"
            "📌 **نحوه استفاده:**\n"
            "کافیست لینک ویدیو، صدا یا فایل مورد نظر را برای من ارسال کنید.\n\n"
            "⚙️ **قوانین پردازش حجم:**\n"
            f"• فایلهای **کوچکتر یا مساوی {settings.telegram_upload_limit_mb}MB** مستقیماً به تلگرام فرستاده می‌شوند.\n"
            f"• فایلهای **بزرگتر از {settings.telegram_upload_limit_mb}MB** به عنوان حافظه واسط از Cloudflare R2 عبور داده شده و سپس به تلگرام ارسال و پاکسازی می‌شوند.\n\n"
            "دستورات موجود:\n"
            "/status - مشاهده وضعیت جاری و سوابق\n"
            "/cancel - توقف دانلود فعال\n"
            "/help - راهنمای کامل"
        )
        await message.reply(text, parse_mode="Markdown")

    @router.message(Command("help"))
    async def cmd_help(message: Message):
        if not check_auth(message.from_user.id):
            await message.reply("⛔ دسترسی غیرمجاز.")
            return

        text = (
            "📖 **راهنمای استفاده از Personal Downloader Bot**\n\n"
            "1️⃣ **ارسال لینک:**\n"
            "لینک ویدیو (YouTube، Twitter/X، Vimeo و...) یا صدا (SoundCloud و...) را به چت بفرستید.\n\n"
            "2️⃣ **انتخاب کیفیت:**\n"
            "ربات اطلاعات لینک را استخراج کرده و کیفیت‌های موجود را به شما پیشنهاد می‌دهد.\n\n"
            "3️⃣ **دانلود و ارسال هوشمند:**\n"
            "پیشرفت دانلود، آپلود در R2 (در صورت نیاز) و ارسال در تلگرام را زنده مشاهده خواهید کرد.\n\n"
            "💡 در صورتی که اینترنت یا تلگرام در ارسال فایل قطع شود، فایل در فضای ابری R2 حفظ شده و می‌توانید بدون دانلود دوباره آن را ارسال نمایید."
        )
        await message.reply(text, parse_mode="Markdown")

    @router.message(Command("status"))
    async def cmd_status(message: Message):
        if not check_auth(message.from_user.id):
            await message.reply("⛔ دسترسی غیرمجاز.")
            return

        is_busy = session_manager.is_busy()
        current_status = "⏳ در حال دانلود یک فایل" if is_busy else "🟢 آماده دریافت لینک جدید"

        recent = cache_manager.get_recent_history(limit=5)
        history_lines = []
        for item in recent:
            sz = format_bytes(item.get("file_size"))
            history_lines.append(f"• {item.get('title', 'Untitled')[:30]} | {sz} | {item.get('status')}")

        history_text = "\n".join(history_lines) if history_lines else "هنوز دانلودی ثبت نشده است."

        r2_status = "✅ فعال و پیکربندی‌شده" if settings.is_r2_configured else "⚠️ پیکربندی‌نشده"
        local_api = "✅ فعال" if settings.telegram_local_api else "❌ غیرفعال"

        text = (
            f"📊 **وضعیت سیستم ربات:**\n\n"
            f"• وضعیت کاری: **{current_status}**\n"
            f"• سقف ارسال مستقیم: **{settings.telegram_upload_limit_mb} MB**\n"
            f"• سرور Local Bot API: **{local_api}**\n"
            f"• ذخیره‌ساز Cloudflare R2: **{r2_status}**\n"
            f"• همزمانی مجاز: **{settings.max_concurrent_downloads}**\n\n"
            f"📋 **آخرین دانلودها:**\n{history_text}"
        )
        await message.reply(text, parse_mode="Markdown")

    @router.message(Command("cancel"))
    async def cmd_cancel(message: Message):
        if not check_auth(message.from_user.id):
            await message.reply("⛔ دسترسی غیرمجاز.")
            return

        if not session_manager.is_busy():
            await message.reply("عملیات فعالی برای لغو وجود ندارد.")
            return

        success = session_manager.cancel_active()
        if success:
            await message.reply("🛑 درخواست لغو عملیات دانلود ارسال شد.")
        else:
            await message.reply("عملیات در مرحله‌ای است که قابل لغو نیست.")
