from config import config
import os


class FacebookDownloader:
    """Placeholder implementation for Facebook downloads."""

    def analyze(self, url: str) -> dict:
        """Inspect the URL and describe available formats."""
        return {
            "title": "Facebook Content",
            "duration": 0,
            "thumbnail": "",
            "formats": []
        }

    def download_by_format_id(self, url: str, format_id: str, progress_manager, task_id: str) -> str:
        """Download selected format and report progress (stub)."""
        progress_manager.update_progress(task_id, 100, "Download complete (stub)")
        return os.path.join(config['default'].DOWNLOAD_FOLDER, "facebook_stub.mp4")

    def quick_analyze(self, url: str) -> dict:
        """Return a fast analysis result."""
        return self.analyze(url)

    def get_direct_urls(self, url: str) -> dict:
        """Return direct URLs suitable for streaming."""
        return {"direct_urls": []}