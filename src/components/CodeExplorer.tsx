import React, { useState } from 'react';
import { FileCode, Copy, Check, Folder, ChevronRight, Download, Terminal } from 'lucide-react';

interface ProjectFile {
  path: string;
  name: string;
  description: string;
  category: 'core' | 'bot' | 'downloader' | 'storage' | 'services' | 'docker';
  code: string;
}

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'app/main.py',
    name: 'main.py',
    description: 'نقطه ورود و شروع ربات، پیکربندی Local Bot API و سرویس پاکسازی دوره‌ای',
    category: 'core',
    code: `import asyncio
import signal
import sys
from typing import Optional

from app.config import settings
from app.logger import logger
from app.services.cleanup import run_periodic_cleanup
from app.storage.r2 import R2StorageProvider

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.client.session.aiohttp import AiohttpSession
from aiogram.client.telegram import TelegramAPIServer
from aiogram.enums import ParseMode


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
    session = None
    if settings.telegram_local_api and settings.telegram_api_base:
        logger.info(f"Using Local Telegram Bot API at: {settings.telegram_api_base}")
        api_server = TelegramAPIServer.from_base(settings.telegram_api_base)
        session = AiohttpSession(api=api_server)

    bot = Bot(
        token=settings.bot_token,
        session=session,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )
    return bot


async def main():
    logger.info("Initializing Telegram Personal Downloader Bot...")
    settings.ensure_directories()

    issues = settings.validate()
    for issue in issues:
        logger.warning(f"[CONFIG WARNING] {issue}")

    bot = create_bot()
    dp = Dispatcher()

    from app.bot.handlers import commands_router, download_router, callbacks_router
    dp.include_router(commands_router)
    dp.include_router(download_router)
    dp.include_router(callbacks_router)

    storage_provider = R2StorageProvider() if settings.is_r2_configured else None
    await run_periodic_cleanup(storage_provider)

    cleanup_task = asyncio.create_task(
        periodic_cleanup_worker(storage_provider, interval_seconds=3600)
    )

    logger.info(f"Bot started successfully! Allowed User ID: {settings.allowed_user_id}")
    try:
        await dp.start_polling(bot)
    finally:
        cleanup_task.cancel()
        await bot.session.close()

if __name__ == "__main__":
    asyncio.run(main())`,
  },
  {
    path: 'app/bot/handlers/callbacks.py',
    name: 'callbacks.py',
    description: 'قلب برنامه: منطق تفکیک حجم <=50MB مستقیم و >50MB از طریق Cloudflare R2 همراه با کش و Retry',
    category: 'bot',
    code: `# بخش اصلی قانون حجم:
file_size = os.path.getsize(downloaded_path)
limit_bytes = settings.telegram_upload_limit_bytes

if file_size <= limit_bytes:
    # ─── فایلهای ۵۰ مگابایت یا کمتر: ارسال مستقیم و بدون ورود به R2 ───
    logger.info("File size <= limit: Direct Telegram upload path selected.")
    await tracker_message.edit_text("📤 Sending to Telegram...")

    await sender.send_media_direct(
        chat_id=query.message.chat.id,
        local_path=downloaded_path,
        media_type=media_type,
        title=media_info.title,
        caption=caption,
        duration=media_info.duration_seconds,
        progress_tracker=tracker,
    )
    # حذف فایل محلی موقت بلافاصله پس از موفقیت
    cleanup_local_file(downloaded_path)

else:
    # ─── فایلهای بالای ۵۰ مگابایت: عبور از Cloudflare R2 ───
    logger.info("File size > limit: Cloudflare R2 intermediate storage path selected.")

    # ۱. آپلود تکه‌تکه در R2 با گزارش پیشرفت
    await tracker_message.edit_text("☁️ Uploading to Cloudflare R2...")
    r2_object_key = f"temp/{session_id}/{downloaded_path.name}"
    r2_url = await asyncio.to_thread(r2_storage.upload_file, downloaded_path, r2_object_key)

    # ۲. ارسال از طریق R2 به تلگرام
    await tracker_message.edit_text("📤 Sending from Cloudflare R2 to Telegram...")
    try:
        await sender.send_media_from_r2(
            chat_id=query.message.chat.id,
            r2_url=r2_url,
            filename=downloaded_path.name,
            media_type=media_type,
            title=media_info.title,
            caption=caption,
            duration=media_info.duration_seconds,
            progress_tracker=tracker,
        )
        # ۳. فقط پس از موفقیت قطعی تلگرام: حذف از R2 و دیسک محلی
        r2_storage.delete_file(r2_object_key)
        cache_manager.invalidate_by_key(r2_object_key)
        cleanup_local_file(downloaded_path)

    except Exception as tg_err:
        # در صورت شکست ارسال تلگرام: فایل در R2 حفظ شده و دکمه Retry فعال می‌شود!
        logger.error(f"Telegram upload failed: {tg_err}")
        await tracker_message.edit_text(
            "❌ ارسال فایل به تلگرام با خطا مواجه شد.\\n"
            "💾 فایل با موفقیت در فضای Cloudflare R2 محفوظ است. برای تلاش مجدد نیازی به دانلود دوباره نیست.",
            reply_markup=build_retry_keyboard(session_id, format_id)
        )`,
  },
  {
    path: 'app/storage/r2.py',
    name: 'r2.py',
    description: 'ماژول اتصال به Cloudflare R2 با boto3 به شیوه استریم چانک‌ها جهت عدم بارگذاری ۱ گیگابایت در رم',
    category: 'storage',
    code: `import boto3
from botocore.client import Config
from boto3.s3.transfer import TransferConfig

class R2StorageProvider(StorageProvider):
    """Cloudflare R2 storage provider (S3-compatible, Zero Egress Fees)."""

    def upload_file(self, local_path: Path, object_key: str, content_type=None, progress_callback=None) -> str:
        client = self._get_client()

        # استفاده از چانک‌های ۸ مگابایتی برای حداقل مصرف RAM حتی در فایلهای ۱ گیگابایتی
        transfer_config = TransferConfig(
            multipart_threshold=8 * 1024 * 1024,
            max_concurrency=4,
            multipart_chunksize=8 * 1024 * 1024,
            use_threads=True,
        )

        client.upload_file(
            Filename=str(local_path),
            Bucket=self.bucket,
            Key=object_key,
            Callback=progress_callback,
            Config=transfer_config,
        )
        return self.get_file_url(object_key)

    def delete_file(self, object_key: str) -> bool:
        client = self._get_client()
        client.delete_object(Bucket=self.bucket, Key=object_key)
        return True`,
  },
  {
    path: 'app/downloader/yt_dlp.py',
    name: 'yt_dlp.py',
    description: 'استخراج متادیتا، تشخیص هوشمند کیفیت‌های موجود منبع (360p, 720p, 1080p, MP3) و هوک پیشرفت زنده',
    category: 'downloader',
    code: `import yt_dlp

class YtDlpDownloader:
    def _filter_video_formats(self, formats: List[Dict[str, Any]]) -> List[VideoFormatOption]:
        available_heights = set()
        for f in formats:
            if f.get("vcodec") != "none" and f.get("height"):
                if f.get("height") in (360, 480, 720, 1080):
                    available_heights.add(f.get("height"))

        options = []
        for h in [360, 480, 720, 1080]:
            if h in available_heights:
                options.append(VideoFormatOption(format_id=f"video_{h}p", label=f"{h}p", height=h))
        options.append(VideoFormatOption(format_id="video_best", label="Best Quality"))
        return options`,
  },
  {
    path: 'docker-compose.yml',
    name: 'docker-compose.yml',
    description: 'پیکربندی داکر همراه با سرویس کانتینری Local Telegram Bot API برای پشتیبانی تا ۲ گیگابایت',
    category: 'docker',
    code: `version: '3.8'

services:
  bot:
    build: .
    container_name: telegram_downloader_bot
    restart: unless-stopped
    env_file:
      - .env
    volumes:
      - ./downloads:/app/downloads
      - ./data:/app/data

  telegram-bot-api:
    image: aiogram/telegram-bot-api:latest
    container_name: telegram_bot_api_server
    restart: unless-stopped
    environment:
      TELEGRAM_API_ID: "\${TELEGRAM_API_ID:-}"
      TELEGRAM_API_HASH: "\${TELEGRAM_API_HASH:-}"
      TELEGRAM_LOCAL: "1"
    volumes:
      - telegram_api_data:/var/lib/telegram-bot-api
      - ./downloads:/app/downloads
    ports:
      - "8081:8081"
    profiles:
      - local-api`,
  },
];

export const CodeExplorer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<ProjectFile>(PROJECT_FILES[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-lg font-bold text-white mb-1">کاوشگر سورس‌کد پروژه پایتون (Source Code Explorer)</h2>
        <p className="text-xs text-slate-400">
          تمام فایل‌های سورس‌کد به صورت ماژولار، استاندارد و تمیز پیاده‌سازی شده‌اند. می‌توانید کدهای هر بخش را مشاهده و مستقیماً کپی کنید:
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* File List */}
        <div className="lg:col-span-4 space-y-2">
          {PROJECT_FILES.map((file) => {
            const isSelected = selectedFile.path === file.path;
            return (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file)}
                className={`w-full p-3.5 rounded-xl border text-right transition flex items-start justify-between ${
                  isSelected
                    ? 'bg-sky-600/10 border-sky-500/50 text-white shadow-lg'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                } cursor-pointer`}
              >
                <div className="flex items-start gap-2.5">
                  <div className={`p-1.5 rounded-lg mt-0.5 ${isSelected ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-800 text-slate-400'}`}>
                    <FileCode size={16} />
                  </div>
                  <div>
                    <div className="font-mono text-xs font-bold">{file.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">{file.path}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{file.description}</div>
                  </div>
                </div>
                <ChevronRight size={14} className={`mt-1.5 transition-transform ${isSelected ? 'text-sky-400 rotate-180' : 'text-slate-600'}`} />
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[580px] shadow-2xl">
          {/* Header */}
          <div className="bg-slate-900/90 border-b border-slate-800 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-sky-400">{selectedFile.path}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                {selectedFile.category}
              </span>
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-emerald-400" />
                  <span className="text-emerald-400">کپی شد!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>کپی کد</span>
                </>
              )}
            </button>
          </div>

          {/* Code Content */}
          <div className="flex-1 overflow-auto p-5 font-mono text-xs text-slate-300 leading-relaxed select-text" dir="ltr">
            <pre className="whitespace-pre">{selectedFile.code}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
