"""Reddit downloader module.

Provides a stub implementation to satisfy imports while full Reddit
support is being built.
"""

import os
from config import config


class RedditDownloader:
    """Placeholder implementation for Reddit downloads."""

    def analyze(self, url: str) -> dict:
        """Return a minimal analysis response for Reddit URLs."""
        return {
            "title": "Reddit Content",
            "duration": 0,
            "thumbnail": "",
            "formats": []
        }

    def download_by_format_id(
        self,
        url: str,
        format_id: str,
        progress_manager,
        task_id: str
    ) -> str:
        """Return a dummy file path while reporting fake progress."""
        progress_manager.update_progress(task_id, 100, "Download complete (stub)")
        return os.path.join(config['default'].DOWNLOAD_FOLDER, "reddit_stub.mp4")

    def quick_analyze(self, url: str) -> dict:
        """Provide an instant analysis response."""
        return self.analyze(url)

    def get_direct_urls(self, url: str) -> dict:
        """Return the direct URLs available for streaming the content."""
        return {"direct_urls": []}