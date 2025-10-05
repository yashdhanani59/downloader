import instaloader
import os
from config import config
import re

class InstagramDownloader:
    def __init__(self):
        self.loader = instaloader.Instaloader()

    def _get_shortcode(self, url):
        """Extract shortcode from Instagram URL"""
        patterns = [
            r'instagram\.com/p/([A-Za-z0-9_-]+)',
            r'instagram\.com/reel/([A-Za-z0-9_-]+)',
            r'instagram\.com/tv/([A-Za-z0-9_-]+)'
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None

    def analyze(self, url):
        """Analyze URL and return available formats"""
        shortcode = self._get_shortcode(url)
        if not shortcode:
            raise ValueError("Invalid Instagram URL")

        try:
            post = instaloader.Post.from_shortcode(self.loader.context, shortcode)
            formats = []

            # For Instagram, formats are the media in the post
            if post.is_video:
                formats.append({
                    'format_id': 'video',
                    'ext': 'mp4',
                    'resolution': f"{post.video_height}p" if post.video_height else 'unknown',
                    'filesize': post.video_bytes if hasattr(post, 'video_bytes') else None,
                    'vcodec': 'h264',  # assuming
                    'acodec': 'aac'
                })
            else:
                # Images
                for i, node in enumerate(post.get_sidecar_nodes() if post.typename == 'GraphSidecar' else [post]):
                    formats.append({
                        'format_id': f'image_{i}',
                        'ext': 'jpg',
                        'resolution': f"{node.display_resources[-1].width}x{node.display_resources[-1].height}" if hasattr(node, 'display_resources') and node.display_resources else 'unknown',
                        'filesize': None,
                        'vcodec': 'none',
                        'acodec': 'none'
                    })

            return {
                'title': post.caption or 'Instagram Post',
                'duration': post.video_duration if post.is_video else 0,
                'thumbnail': post.url,
                'formats': formats
            }
        except Exception as e:
            raise ValueError(f"Failed to analyze Instagram post: {str(e)}")

    def download_by_format_id(self, url, format_id, progress_manager, task_id):
        """Download post in specified format"""
        shortcode = self._get_shortcode(url)
        if not shortcode:
            raise ValueError("Invalid Instagram URL")

        progress_manager.update_progress(task_id, 10, 'Fetching post...')

        try:
            post = instaloader.Post.from_shortcode(self.loader.context, shortcode)

            # Set download path
            download_path = os.path.join(config['default'].DOWNLOAD_FOLDER, shortcode)
            os.makedirs(download_path, exist_ok=True)

            progress_manager.update_progress(task_id, 50, 'Downloading...')

            # Download the post
            self.loader.download_post(post, target=download_path)

            # Find the downloaded file
            files = os.listdir(download_path)
            media_files = [f for f in files if f.endswith(('.mp4', '.jpg', '.png'))]
            if media_files:
                file_path = os.path.join(download_path, media_files[0])
            else:
                raise ValueError("No media file found after download")

            progress_manager.update_progress(task_id, 100, 'Download complete')

            return file_path

        except Exception as e:
            progress_manager.update_progress(task_id, 0, f'Error: {str(e)}', 'error')
            raise ValueError(f"Download failed: {str(e)}")

    def quick_analyze(self, url):
        """Quick analysis"""
        return self.analyze(url)

    def get_direct_urls(self, url):
        """Get direct URLs for streaming"""
        shortcode = self._get_shortcode(url)
        if not shortcode:
            return {'direct_urls': []}

        try:
            post = instaloader.Post.from_shortcode(self.loader.context, shortcode)
            urls = []
            if post.is_video:
                urls.append(post.video_url)
            else:
                urls.append(post.url)
                # For sidecar, might need more
            return {'direct_urls': urls}
        except:
            return {'direct_urls': []}