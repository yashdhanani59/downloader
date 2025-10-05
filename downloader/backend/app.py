import os
import uuid
import json
import logging
from datetime import datetime, timezone
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import threading

from config import config
from utils.progress_manager import ProgressManager
from downloaders.youtube_downloader import YouTubeDownloader
from downloaders.instagram_downloader import InstagramDownloader
from downloaders.tiktok_downloader import TikTokDownloader
from downloaders.facebook_downloader import FacebookDownloader
from downloaders.twitter_downloader import TwitterDownloader
from downloaders.pinterest_downloader import PinterestDownloader
from downloaders.linkedin_downloader import LinkedInDownloader
from downloaders.reddit_downloader import RedditDownloader

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config.from_object(config['default'])

# Enable CORS
CORS(app)

# Initialize components
progress_manager = ProgressManager()

# Initialize downloaders
downloaders = {
    'youtube': YouTubeDownloader(),
    'instagram': InstagramDownloader(),
    'tiktok': TikTokDownloader(),
    'facebook': FacebookDownloader(),
    'twitter': TwitterDownloader(),
    'pinterest': PinterestDownloader(),
    'linkedin': LinkedInDownloader(),
    'reddit': RedditDownloader()
}

def get_downloader(platform):
    """Get the appropriate downloader for the platform"""
    return downloaders.get(platform)

def detect_platform(url):
    """Detect platform from URL"""
    url_lower = url.lower()
    
    if 'youtube.com' in url_lower or 'youtu.be' in url_lower:
        return 'youtube'
    elif 'instagram.com' in url_lower:
        return 'instagram'
    elif 'facebook.com' in url_lower or 'fb.watch' in url_lower:
        return 'facebook'
    elif 'tiktok.com' in url_lower:
        return 'tiktok'
    elif 'twitter.com' in url_lower or 'x.com' in url_lower:
        return 'twitter'
    elif 'pinterest.com' in url_lower:
        return 'pinterest'
    elif 'snapchat.com' in url_lower:
        return 'snapchat'
    elif 'linkedin.com' in url_lower:
        return 'linkedin'
    elif 'reddit.com' in url_lower:
        return 'reddit'
    else:
        return 'unknown'

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now(timezone.utc).isoformat()})

@app.route('/api/analyze', methods=['POST'])
def analyze_url():
    """Analyze URL and return available formats"""
    try:
        data = request.get_json()
        url = data.get('url')
        platform = data.get('platform')
        
        if not url:
            return jsonify({'error': 'URL is required'}), 400
        
        # Auto-detect platform if not provided
        if not platform or platform == 'unknown':
            platform = detect_platform(url)
            if platform == 'unknown':
                return jsonify({
                    'error': 'Unable to detect platform from URL',
                    'reason': 'analysis_failed',
                    'details': {
                        'hint': 'Please check the URL and try again',
                        'platform': 'unknown'
                    }
                }), 400
        
        downloader = get_downloader(platform)
        if not downloader:
            return jsonify({
                'error': f'Unsupported platform: {platform}',
                'reason': 'unsupported_platform'
            }), 400
        
        # Generate task ID for progress tracking
        task_id = str(uuid.uuid4())
        
        try:
            # Analyze the URL
            result = downloader.analyze(url)
            result['platform'] = platform
            result['task_id'] = task_id
            
            # Store result in progress manager for later download
            progress_manager.store_result(task_id, result)
            
            return jsonify(result)
            
        except Exception as e:
            logger.error(f"Analysis error for {platform}: {str(e)}")
            error_response = {
                'error': str(e),
                'reason': 'analysis_failed',
                'details': {
                    'platform': platform,
                    'hint': 'The URL might be invalid or the content might be restricted'
                }
            }
            return jsonify(error_response), 400
            
    except Exception as e:
        logger.error(f"Unexpected error in analyze: {str(e)}")
        return jsonify({
            'error': 'Internal server error',
            'reason': 'unexpected_error'
        }), 500

@app.route('/api/download', methods=['POST'])
def download_media():
    """Download media in specified format"""
    try:
        data = request.get_json()
        url = data.get('url')
        platform = data.get('platform')
        format_id = data.get('format_id')
        
        if not url or not platform:
            return jsonify({'error': 'URL and platform are required'}), 400
        
        downloader = get_downloader(platform)
        if not downloader:
            return jsonify({'error': f'Unsupported platform: {platform}'}), 400
        
        task_id = str(uuid.uuid4())
        
        # Start download in background thread
        def download_task():
            try:
                progress_manager.update_progress(task_id, 0, 'Starting download...')
                
                file_path = downloader.download_by_format_id(
                    url, format_id, progress_manager, task_id
                )
                
                progress_manager.update_progress(task_id, 100, 'Download complete')
                progress_manager.store_download_result(task_id, {
                    'file_path': file_path,
                    'status': 'finished',
                    'download_url': f'/api/download-file/{task_id}'
                })
                
            except Exception as e:
                logger.error(f"Download error: {str(e)}")
                progress_manager.update_progress(task_id, 0, f'Error: {str(e)}', 'error')
        
        # Start background thread
        thread = threading.Thread(target=download_task)
        thread.daemon = True
        thread.start()
        
        return jsonify({
            'task_id': task_id,
            'status': 'started',
            'message': 'Download started'
        })
        
    except Exception as e:
        logger.error(f"Download request error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/progress/<task_id>', methods=['GET'])
def get_progress(task_id):
    """Get progress for a task"""
    progress = progress_manager.get_progress(task_id)
    if progress:
        return jsonify(progress)
    else:
        return jsonify({'error': 'Task not found'}), 404

@app.route('/api/download-file/<task_id>', methods=['GET'])
def download_file(task_id):
    """Download completed file"""
    try:
        result = progress_manager.get_result(task_id)
        if not result or result['type'] != 'download':
            return jsonify({'error': 'File not found'}), 404
        
        file_path = result['data']['file_path']
        if not os.path.exists(file_path):
            return jsonify({'error': 'File no longer exists'}), 404
        
        return send_file(file_path, as_attachment=True)
        
    except Exception as e:
        logger.error(f"Download file error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/quick-analyze', methods=['POST'])
def quick_analyze():
    """Quick analysis for instant downloads"""
    try:
        data = request.get_json()
        url = data.get('url')
        platform = data.get('platform')
        
        if not url:
            return jsonify({'error': 'URL is required'}), 400
        
        downloader = get_downloader(platform or detect_platform(url))
        if not downloader:
            return jsonify({'error': 'Unsupported platform'}), 400
        
        result = downloader.quick_analyze(url)
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Quick analyze error: {str(e)}")
        return jsonify({'error': str(e)}), 400

@app.route('/api/instant/download', methods=['POST'])
def instant_download():
    """Get direct URLs for instant streaming"""
    try:
        data = request.get_json()
        url = data.get('url')
        platform = data.get('platform')
        
        if not url:
            return jsonify({'error': 'URL is required'}), 400
        
        downloader = get_downloader(platform or detect_platform(url))
        if not downloader:
            return jsonify({'error': 'Unsupported platform'}), 400
        
        result = downloader.get_direct_urls(url)
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Instant download error: {str(e)}")
        return jsonify({'error': str(e)}), 400

@app.route('/api/passthrough', methods=['GET'])
def passthrough_download():
    """Proxy download for external URLs"""
    try:
        url = request.args.get('url')
        filename = request.args.get('filename', 'download')
        
        if not url:
            return jsonify({'error': 'URL parameter is required'}), 400
        
        import requests
        from io import BytesIO
        
        response = requests.get(url, stream=True)
        response.raise_for_status()
        
        file_data = BytesIO()
        for chunk in response.iter_content(chunk_size=8192):
            file_data.write(chunk)
        
        file_data.seek(0)
        
        return send_file(
            file_data,
            as_attachment=True,
            download_name=filename,
            mimetype=response.headers.get('content-type', 'application/octet-stream')
        )
        
    except Exception as e:
        logger.error(f"Passthrough error: {str(e)}")
        return jsonify({'error': str(e)}), 400

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

@app.errorhandler(413)
def too_large(error):
    return jsonify({'error': 'File too large'}), 413

if __name__ == '__main__':
    # Create necessary directories
    os.makedirs(app.config['DOWNLOAD_FOLDER'], exist_ok=True)
    os.makedirs(app.config['TEMP_FOLDER'], exist_ok=True)
    
    print("Starting MediDown Backend Server...")
    print("API Base URL: http://127.0.0.1:8080")
    print("Health Check: http://127.0.0.1:8080/health")
    
    app.run(host='0.0.0.0', port=8080, debug=app.config['DEBUG'])