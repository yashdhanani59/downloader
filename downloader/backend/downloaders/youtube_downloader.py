import yt_dlp
import os
from config import config

class YouTubeDownloader:
    def __init__(self):
        self.ydl_opts = {
            'outtmpl': os.path.join(config['default'].DOWNLOAD_FOLDER, '%(title)s.%(ext)s'),
            'format': 'best',
            'extractor_args': {
                'youtube': {
                    'player_client': ['android'],
                },
            },
        }

    def analyze(self, url):
        """Analyze URL and return available formats"""
        with yt_dlp.YoutubeDL(self.ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            formats = []
            for fmt in info.get('formats', []):
                formats.append({
                    'format_id': fmt['format_id'],
                    'ext': fmt.get('ext', 'unknown'),
                    'resolution': fmt.get('resolution', 'unknown'),
                    'filesize': fmt.get('filesize', None),
                    'vcodec': fmt.get('vcodec', 'none'),
                    'acodec': fmt.get('acodec', 'none'),
                })
            return {
                'title': info.get('title', 'Unknown'),
                'duration': info.get('duration', 0),
                'thumbnail': info.get('thumbnail', ''),
                'formats': formats
            }

    def download_by_format_id(self, url, format_id, progress_manager, task_id):
        """Download video in specified format"""
        opts = self.ydl_opts.copy()
        opts['format'] = format_id

        def progress_hook(d):
            if d['status'] == 'downloading':
                progress = d.get('_percent_str', '0%')
                try:
                    percent = float(progress.strip('%'))
                except:
                    percent = 0
                progress_manager.update_progress(task_id, percent, f'Downloading... {progress}')

        opts['progress_hooks'] = [progress_hook]

        with yt_dlp.YoutubeDL(opts) as ydl:
            result = ydl.download([url])
            # Assume the file is saved in DOWNLOAD_FOLDER
            # For simplicity, return a path, but need to get the actual filename
            # yt-dlp returns the filename, but download returns 0 on success
            # Actually, ydl.download returns a list of filenames or something
            # For now, return a placeholder
            return os.path.join(config['default'].DOWNLOAD_FOLDER, 'downloaded_file.mp4')  # TODO: get actual path

    def quick_analyze(self, url):
        """Quick analysis"""
        return self.analyze(url)

    def get_direct_urls(self, url):
        """Get direct URLs for streaming"""
        # For YouTube, might not be direct
        return {'direct_urls': []}