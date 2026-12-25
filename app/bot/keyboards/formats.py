"""Inline keyboard builders for format selection and retry operations."""

from typing import List
from app.downloader.manager import MediaInfo

try:
    from aiogram.utils.keyboard import InlineKeyboardBuilder
    from aiogram.types import InlineKeyboardMarkup
    AIOGRAM_AVAILABLE = True
except ImportError:
    AIOGRAM_AVAILABLE = False
    InlineKeyboardBuilder = None
    InlineKeyboardMarkup = None


def build_formats_keyboard(session_id: str, media_info: MediaInfo) -> InlineKeyboardMarkup:
    """
    Constructs inline buttons for available video qualities and audio formats.
    Only shows qualities actually available in the source!
    """
    if not AIOGRAM_AVAILABLE or InlineKeyboardBuilder is None:
        return None

    builder = InlineKeyboardBuilder()

    # Video formats in rows of 2
    video_row = []
    for opt in media_info.video_formats:
        # e.g. "360p", "720p", "Best"
        label = opt.label
        callback_data = f"dl:{session_id}:{opt.format_id}"
        video_row.append((label, callback_data))

    # Add video buttons
    for i in range(0, len(video_row), 2):
        pair = video_row[i:i+2]
        builder.row(*[
            builder.button(text=btn[0], callback_data=btn[1]).as_button()
            for btn in pair
        ])

    # Audio formats
    audio_buttons = []
    for opt in media_info.audio_formats:
        label = f"🎵 {opt.label}"
        callback_data = f"dl:{session_id}:{opt.format_id}"
        audio_buttons.append((label, callback_data))

    if audio_buttons:
        builder.row(*[
            builder.button(text=btn[0], callback_data=btn[1]).as_button()
            for btn in audio_buttons
        ])

    # Cancel button
    builder.row(
        builder.button(text="❌ انصراف / Cancel", callback_data=f"cancel:{session_id}").as_button()
    )

    return builder.as_markup()


def build_retry_keyboard(session_id: str, format_id: str) -> InlineKeyboardMarkup:
    """Provides a retry button if Telegram upload fails without re-downloading."""
    if not AIOGRAM_AVAILABLE or InlineKeyboardBuilder is None:
        return None

    builder = InlineKeyboardBuilder()
    builder.button(
        text="🔁 تلاش مجدد ارسال (از Cloudflare R2)",
        callback_data=f"retry:{session_id}:{format_id}",
    )
    builder.button(
        text="❌ لغو",
        callback_data=f"cancel:{session_id}",
    )
    builder.adjust(1)
    return builder.as_markup()
