"""In-memory active download session and concurrency manager."""

import asyncio
import uuid
from typing import Dict, Any, Optional

from app.config import settings
from app.logger import logger
from app.services.progress import ProgressTracker


class SessionManager:
    """Tracks ongoing user interactions, format selections, and concurrency."""

    def __init__(self):
        self.sessions: Dict[str, Dict[str, Any]] = {}
        self.semaphore = asyncio.Semaphore(settings.max_concurrent_downloads)
        self.active_session_id: Optional[str] = None
        self.active_tracker: Optional[ProgressTracker] = None

    def create_session(self, user_id: int, url: str, media_info: Any) -> str:
        """Creates a session for media format selection."""
        session_id = uuid.uuid4().hex[:10]
        self.sessions[session_id] = {
            "session_id": session_id,
            "user_id": user_id,
            "url": url,
            "media_info": media_info,
            "status": "pending_selection",
            "tracker": None,
            "r2_key": None,
            "r2_url": None,
            "local_path": None,
        }
        return session_id

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        return self.sessions.get(session_id)

    def is_busy(self) -> bool:
        """Checks if a download is already actively executing."""
        return self.active_session_id is not None

    def set_active(self, session_id: str, tracker: ProgressTracker) -> None:
        self.active_session_id = session_id
        self.active_tracker = tracker
        if session_id in self.sessions:
            self.sessions[session_id]["tracker"] = tracker
            self.sessions[session_id]["status"] = "running"

    def release_active(self, session_id: str) -> None:
        if self.active_session_id == session_id:
            self.active_session_id = None
            self.active_tracker = None
        if session_id in self.sessions:
            self.sessions[session_id]["status"] = "completed"

    def cancel_active(self) -> bool:
        """Signals active progress tracker to abort."""
        if self.active_tracker:
            self.active_tracker.cancel()
            logger.info("Active download cancellation requested.")
            return True
        return False

    def remove_session(self, session_id: str) -> None:
        self.sessions.pop(session_id, None)


session_manager = SessionManager()
