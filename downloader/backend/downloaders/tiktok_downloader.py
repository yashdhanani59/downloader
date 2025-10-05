import yt_dlp
import os
from config import config

class TikTokDownloader:
    def __init__(self):
        self.ydl_opts = {
            'outtmpl': os.path.join(config['default'].DOWNLOAD_FOLDER, '%(title)s.%(ext)s'),
            'format': 'best',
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
            # yt-dlp saves to the outtmpl path, but to get the exact filename, we can use the info
            # For simplicity, assuming the file is named as per outtmpl
            # But to get the actual path, perhaps extract info first
            info = ydl.extract_info(url, download=False)
            filename = ydl.prepare_filename(info)
            return filename

    def quick_analyze(self, url):
        """Quick analysis"""
        return self.analyze(url)

    def get_direct_urls(self, url):
        """Get direct URLs for streaming"""
        with yt_dlp.YoutubeDL(self.ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            urls = []
            for fmt in info.get('formats', []):
                if 'url' in fmt:
                    urls.append(fmt['url'])
            return {'direct_urls': urls}