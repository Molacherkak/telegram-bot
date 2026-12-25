"""Callback query handlers for format selection, download execution, cancel, and retry."""

import asyncio
import html
import os
import threading
import time
from pathlib import Path
from typing import Optional

from app.config import settings
from app.logger import logger, log_download_event
from app.downloader.manager import DownloadManager
from app.downloader.yt_dlp import DownloadCancelledException
from app.storage.r2 import R2StorageProvider
from app.telegram.sender import TelegramSender
from app.services.cache import cache_manager
from app.services.cleanup import cleanup_local_dir, cleanup_local_file
from app.services.progress import ProgressTracker, format_bytes
from app.bot.keyboards.formats import build_retry_keyboard
from app.bot.sessions import session_manager
from .commands import check_auth

try:
    from aiogram import Router, F
    from aiogram.types import CallbackQuery
    AIOGRAM_AVAILABLE = True
    router = Router()
except ImportError:
    AIOGRAM_AVAILABLE = False
    Router = None
    F = None
    CallbackQuery = None
    router = None


downloader = DownloadManager()
r2_storage = R2StorageProvider() if settings.is_r2_configured else None


if AIOGRAM_AVAILABLE and router:

    @router.callback_query(F.data.startswith("cancel:"))
    async def cb_cancel(query: CallbackQuery):
        if not check_auth(query.from_user.id):
            await query.answer("⛔ دسترسی غیرمجاز.", show_alert=True)
            return

        session_id = query.data.split(":", 1)[1]
        session = session_manager.get_session(session_id)
        if session and session.get("tracker"):
            session["tracker"].cancel()

        await query.answer("عملیات لغو شد.")
        try:
            await query.message.edit_text("🛑 عملیات دانلود توسط شما لغو شد.")
        except Exception:
            pass

    @router.callback_query(F.data.startswith("retry:"))
    async def cb_retry(query: CallbackQuery):
        """Retries sending to Telegram from R2 or local cache without re-downloading."""
        if not check_auth(query.from_user.id):
            await query.answer("⛔ دسترسی غیرمجاز.", show_alert=True)
            return

        parts = query.data.split(":")
        session_id = parts[1]
        format_id = parts[2]

        session = session_manager.get_session(session_id)
        if not session:
            await query.answer("اطلاعات جلسه یافت نشد.", show_alert=True)
            return

        await query.answer("در حال تلاش مجدد برای ارسال به تلگرام...")
        sender = TelegramSender(bot=query.bot)

        # Check if we have an R2 URL
        r2_url = session.get("r2_url")
        r2_key = session.get("r2_key")
        local_path = session.get("local_path")
        session_dir = session.get("session_dir")
        media_info = session.get("media_info")
        title = media_info.title if media_info else "Media"

        try:
            if r2_key and r2_storage:
                await query.message.edit_text("📤 در حال تلاش مجدد برای ارسال فایل از Cloudflare R2...")
                fresh_r2_url = await asyncio.to_thread(r2_storage.get_file_url, r2_key) or r2_url
                media_type = "audio" if format_id.startswith("audio_") else "video"
                await sender.send_media_from_r2(
                    chat_id=query.message.chat.id,
                    r2_url=fresh_r2_url,
                    filename=Path(r2_key).name,
                    media_type=media_type,
                    title=title,
                    caption=f"🎬 <b>{html.escape(title)}</b>\n⚡ ارسال مجدد از Cloudflare R2",
                    duration=media_info.duration_seconds if media_info else 0,
                )
                # Successful: delete from R2 and local
                await asyncio.to_thread(r2_storage.delete_file, r2_key)
                cache_manager.invalidate_by_key(r2_key)
                if session_dir:
                    cleanup_local_dir(session_dir)
                elif local_path:
                    cleanup_local_file(local_path)
                await query.message.edit_text("✅ فایل با موفقیت در تلگرام ارسال و از حافظه واسط حذف شد.")
            else:
                await query.message.edit_text("❌ اطلاعات فایل برای تلاش مجدد در دسترس نیست.")
        except Exception as e:
            logger.error(f"Retry upload failed: {e}")
            await query.message.edit_text(
                "❌ تلاش مجدد نیز با خطا مواجه شد. فایل در Cloudflare R2 محفوظ است.",
                reply_markup=build_retry_keyboard(session_id, format_id),
            )

    @router.callback_query(F.data.startswith("dl:"))
    async def cb_download_format(query: CallbackQuery):
        user_id = query.from_user.id
        if not check_auth(user_id):
            await query.answer("⛔ دسترسی غیرمجاز.", show_alert=True)
            return

        parts = query.data.split(":")
        session_id = parts[1]
        format_id = parts[2]

        session = session_manager.get_session(session_id)
        if not session:
            await query.answer("جلسه منقضی شده است. لطفاً لینک را دوباره بفرستید.", show_alert=True)
            return

        if session_manager.is_busy():
            await query.answer("⏳ در حال حاضر دانلود دیگری در جریان است.", show_alert=True)
            return

        await query.answer("شروع فرایند...")

        url = session["url"]
        media_info = session["media_info"]
        sender = TelegramSender(bot=query.bot)

        # 1. Check Cache first!
        cached_r2 = cache_manager.get_cached_r2_file(url, format_id)
        if cached_r2 and r2_storage:
            r2_key = cached_r2["r2_key"]
            exists = await asyncio.to_thread(r2_storage.file_exists, r2_key)
            if exists:
                logger.info(f"Cache hit! Serving {url} from existing R2 object {r2_key}")
                status_msg = await query.message.edit_text(
                    "⚡ فایل از قبل در Cloudflare R2 موجود است! در حال ارسال به تلگرام بدون دانلود مجدد..."
                )
                try:
                    media_type = "audio" if format_id.startswith("audio_") else "video"
                    cached_url = await asyncio.to_thread(r2_storage.get_file_url, r2_key)
                    cached_title = cached_r2.get("title", media_info.title)
                    await sender.send_media_from_r2(
                        chat_id=query.message.chat.id,
                        r2_url=cached_url,
                        filename=Path(r2_key).name,
                        media_type=media_type,
                        title=cached_title,
                        caption=f"🎬 <b>{html.escape(cached_title)}</b>\n⚡ ارائه‌شده از کش ابری",
                        duration=media_info.duration_seconds,
                    )
                    await status_msg.edit_text("✅ فایل با موفقیت از طریق کش به تلگرام ارسال شد.")
                    return
                except Exception as cache_send_err:
                    logger.warning(f"Failed to send cached file from R2: {cache_send_err}")
                    # Continue with fresh download if cached delivery fails

        # 2. Acquire lock and setup progress tracker
        tracker_message = await query.message.edit_text("📥 آماده‌سازی دانلود...")

        async def update_tracker_text(text: str):
            try:
                await tracker_message.edit_text(text)
            except Exception:
                pass

        tracker = ProgressTracker(update_coro=update_tracker_text, throttle_interval=2.0)
        session_manager.set_active(session_id, tracker)

        start_time = time.time()
        downloaded_path: Optional[Path] = None
        session_dir = settings.temp_dir / session_id
        session["session_dir"] = session_dir

        try:
            # 3. Download via yt-dlp into an isolated session directory
            downloaded_path = await downloader.download(
                url=url,
                format_id=format_id,
                dest_dir=session_dir,
                progress_tracker=tracker,
            )
            session["local_path"] = downloaded_path

            # 4. Check File Size using filesystem metadata (NO RAM overload)
            file_size = os.path.getsize(downloaded_path)
            limit_bytes = settings.telegram_upload_limit_bytes

            logger.info(
                f"Download finished: size={file_size} bytes ({format_bytes(file_size)}), "
                f"limit={limit_bytes} bytes ({settings.telegram_upload_limit_mb} MB)"
            )

            media_type = "audio" if format_id.startswith("audio_") else "video"
            caption = f"🎬 <b>{html.escape(media_info.title)}</b>\n📦 حجم: {format_bytes(file_size)}"

            # 5. Core Decision Logic (RULE 26 & 27)
            if file_size <= limit_bytes:
                # ─── CASE A: File <= 50MB -> Direct Telegram upload (NO R2) ───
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

                # Delete local temporary session directory immediately on success
                cleanup_local_dir(session_dir)
                await tracker_message.edit_text("✅ دانلود و ارسال با موفقیت به پایان رسید.")

                cache_manager.record_history(
                    download_id=session_id,
                    user_id=user_id,
                    domain=media_info.domain,
                    title=media_info.title,
                    status="SUCCESS (DIRECT)",
                    file_size=file_size,
                )

            else:
                # ─── CASE B: File > 50MB -> Cloudflare R2 -> Telegram -> Delete R2 & Local ───
                logger.info("File size > limit: Cloudflare R2 intermediate storage path selected.")

                if not r2_storage or not settings.is_r2_configured:
                    raise RuntimeError(
                        f"حجم فایل ({format_bytes(file_size)}) بیشتر از سقف تلگرام ({settings.telegram_upload_limit_mb}MB) است، "
                        "اما مشخصات Cloudflare R2 در تنظیمات (.env) تعریف نشده است."
                    )

                # Step 1: Upload to R2 with chunked progress
                tracker.reset_phase_timer()
                await tracker_message.edit_text("☁️ Uploading to Cloudflare R2...")

                r2_object_key = f"temp/{session_id}/{downloaded_path.name}"
                bytes_uploaded_total = 0
                progress_lock = threading.Lock()
                loop = asyncio.get_running_loop()

                def r2_callback(bytes_amount: int):
                    nonlocal bytes_uploaded_total
                    with progress_lock:
                        bytes_uploaded_total += bytes_amount
                        current_total = bytes_uploaded_total
                    if tracker.should_update():
                        asyncio.run_coroutine_threadsafe(
                            tracker.report_r2_upload(current_total, file_size),
                            loop,
                        )

                # Limited retries for R2 upload
                r2_url = None
                for attempt in range(1, 4):
                    try:
                        with progress_lock:
                            bytes_uploaded_total = 0
                        tracker.reset_phase_timer()
                        r2_url = await asyncio.to_thread(
                            r2_storage.upload_file,
                            downloaded_path,
                            r2_object_key,
                            None,
                            r2_callback,
                        )
                        break
                    except Exception as r2_err:
                        logger.warning(f"R2 upload attempt {attempt} failed: {r2_err}")
                        if attempt == 3:
                            raise RuntimeError(f"آپلود به Cloudflare R2 پس از ۳ بار تلاش با شکست مواجه شد: {r2_err}")
                        await asyncio.sleep(2)

                session["r2_key"] = r2_object_key
                session["r2_url"] = r2_url

                # Save to cache
                cache_manager.store_cached_r2_file(
                    url=url,
                    format_id=format_id,
                    title=media_info.title,
                    file_size=file_size,
                    r2_key=r2_object_key,
                    r2_url=r2_url,
                )

                # Step 2: Upload from R2 to Telegram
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

                    # Step 3: SUCCESS -> Clean up both R2 and local temporary files
                    await asyncio.to_thread(r2_storage.delete_file, r2_object_key)
                    cache_manager.invalidate_by_key(r2_object_key)
                    cleanup_local_dir(session_dir)

                    await tracker_message.edit_text("✅ فایل با موفقیت از طریق Cloudflare R2 به تلگرام ارسال شد.")

                    cache_manager.record_history(
                        download_id=session_id,
                        user_id=user_id,
                        domain=media_info.domain,
                        title=media_info.title,
                        status="SUCCESS (R2)",
                        file_size=file_size,
                    )

                except Exception as tg_err:
                    # Telegram upload failed: KEEP R2 FILE and offer retry!
                    logger.error(f"Telegram upload failed for R2 file: {tg_err}")
                    await tracker_message.edit_text(
                        f"❌ ارسال فایل به تلگرام با خطا مواجه شد.\n\n"
                        f"💾 <b>خبر خوب:</b> فایل با موفقیت در فضای Cloudflare R2 بارگذاری شده است. نیازی به دانلود مجدد {format_bytes(file_size)} از اینترنت نیست.",
                        reply_markup=build_retry_keyboard(session_id, format_id),
                        parse_mode="HTML",
                    )
                    return

            log_download_event(
                download_id=session_id,
                user_id=user_id,
                domain=media_info.domain,
                status="SUCCESS",
                file_size_bytes=file_size,
                duration_sec=time.time() - start_time,
            )

        except DownloadCancelledException:
            logger.info(f"Download cancelled for session {session_id}")
            cleanup_local_dir(session_dir)
            await tracker_message.edit_text("🛑 عملیات دانلود لغو شد.")

        except Exception as e:
            logger.error(f"Process failed for session {session_id}: {e}")
            log_download_event(
                download_id=session_id,
                user_id=user_id,
                domain=media_info.domain if media_info else "unknown",
                status="ERROR",
                error=str(e),
                duration_sec=time.time() - start_time,
            )
            await tracker_message.edit_text(f"❌ خطا: {str(e)}")

        finally:
            session_manager.release_active(session_id)
