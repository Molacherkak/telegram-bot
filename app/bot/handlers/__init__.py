"""Bot handlers package."""

from .commands import router as commands_router
from .download import router as download_router
from .callbacks import router as callbacks_router

__all__ = ["commands_router", "download_router", "callbacks_router"]
