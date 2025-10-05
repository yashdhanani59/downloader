"""Pinterest downloader module.

Currently provides a placeholder implementation so that the import used by
``app.py`` succeeds. Real download logic can be added once API details are
available.
"""

import os
from config import config


class PinterestDownloader:
    """Placeholder implementation for Pinterest downloads."""

    def analyze(self, url: str) -> dict:
        """Return a minimal analysis response for Pinterest URLs."""
        return {
            "title": "Pinterest Content",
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
        return os.path.join(config['default'].DOWNLOAD_FOLDER, "pinterest_stub.mp4")

    def quick_analyze(self, url: str) -> dict:
        """Provide an instant analysis response."""
        return self.analyze(url)

    def get_direct_urls(self, url: str) -> dict:
        """Return the direct URLs available for streaming the content."""
        return {"direct_urls": []}