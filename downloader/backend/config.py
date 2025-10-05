import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'medidown-secret-key-2024')
    MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100MB max file size
    DOWNLOAD_FOLDER = 'downloads'
    TEMP_FOLDER = 'temp'
    CACHE_TIMEOUT = 3600  # 1 hour
    
    # Rate limiting
    RATELIMIT_STORAGE_URL = "memory://"
    RATELIMIT_STRATEGY = "fixed-window"
    
    # Platform-specific settings
    YOUTUBE_DL_OPTIONS = {
        'format': 'best[height<=1080]',
        'quiet': True,
    }

class DevelopmentConfig(Config):
    DEBUG = True
    TESTING = False

class ProductionConfig(Config):
    DEBUG = False
    TESTING = False

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}