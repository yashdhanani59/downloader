// app-universal.js - Frontend logic for Universal Media Downloader

document.addEventListener('DOMContentLoaded', () => {
  const API_BASE = window.__CONFIG?.API_BASE || 'http://127.0.0.1:8080';

  // Elements
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  const downloadForm = document.getElementById('download-form');
  const urlInput = document.getElementById('url-input');
  const clearUrlBtn = document.getElementById('clear-url-btn');
  const pasteBtn = document.getElementById('paste-btn');
  const submitBtn = document.getElementById('submit-btn');
  const progressContainer = document.getElementById('progress-container');
  const statusContainer = document.getElementById('status-container');
  const resultContainer = document.getElementById('result-container');
  const platformDetector = document.getElementById('platform-detector');
  const detectedPlatform = document.getElementById('detected-platform');
  const platformIcon = document.getElementById('platform-icon');
  const platformName = document.getElementById('platform-name');
  const logPanel = document.getElementById('log-panel');
  const toggleLogBtn = document.getElementById('toggle-log-btn');
  const logContainer = document.getElementById('log-container');
  const taskProgressContainer = document.getElementById('task-progress-container');
  const taskProgressText = document.getElementById('task-progress-text');
  const taskProgressBar = document.getElementById('task-progress-bar');

  let selectedPlatform = null;
  let detectedPlatformKey = null;

  // Platform definitions
  const platforms = [
    { key: 'youtube', name: 'YouTube', color: '#FF0000', icon: '📺' },
    { key: 'instagram', name: 'Instagram', color: '#C13584', icon: '📷' },
    { key: 'facebook', name: 'Facebook', color: '#1877F2', icon: '👥' },
    { key: 'tiktok', name: 'TikTok', color: '#00f2ea', icon: '🎵' },
    { key: 'twitter', name: 'Twitter', color: '#1DA1F2', icon: '🐦' },
    { key: 'pinterest', name: 'Pinterest', color: '#E60023', icon: '📌' },
    { key: 'snapchat', name: 'Snapchat', color: '#FFFC00', icon: '👻' },
    { key: 'linkedin', name: 'LinkedIn', color: '#0A66C2', icon: '💼' },
    { key: 'reddit', name: 'Reddit', color: '#FF4500', icon: '🟠' }
  ];



  // Update detected platform display
  function updateDetectedPlatform() {
    if (detectedPlatformKey && detectedPlatformKey !== 'unknown') {
      const platform = platforms.find(p => p.key === detectedPlatformKey);
      if (platform) {
        platformIcon.textContent = platform.icon;
        platformName.textContent = platform.name;
        detectedPlatform.classList.remove('hidden');
        document.documentElement.style.setProperty('--platform-color', platform.color);
        updateInputIcon();
      }
    } else {
      detectedPlatform.classList.add('hidden');
    }
  }

  // Function to update input icon
  function updateInputIcon() {
    const iconContainer = document.getElementById('input-icon-container');
    if (detectedPlatformKey && detectedPlatformKey !== 'unknown') {
      const platform = platforms.find(p => p.key === detectedPlatformKey);
      if (platform) {
        iconContainer.innerHTML = `<img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v10/icons/${detectedPlatformKey}.svg" alt="${platform.name}" onerror="this.style.display='none'; this.nextSibling.style.display='inline';"><span style="display:none;">${platform.icon}</span>`;
      }
    } else {
      iconContainer.innerHTML = '';
    }
  }

  // Theme toggle
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.classList.toggle('dark', savedTheme === 'dark');
  themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    themeIcon.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });

  // Log toggle
  toggleLogBtn.addEventListener('click', () => {
    const isHidden = logContainer.classList.contains('hidden');
    logContainer.classList.toggle('hidden');
    toggleLogBtn.textContent = isHidden ? 'Hide Logs ▲' : 'Show Logs ▼';
  });

  // Function to add log
  function addLog(message) {
    const time = new Date().toLocaleTimeString();
    logContainer.innerHTML += `<div>${time}: ${message}</div>`;
    logContainer.scrollTop = logContainer.scrollHeight;
    logPanel.classList.remove('hidden'); // Show panel when logs added
  }

  // URL input handling with auto-detection
  urlInput.addEventListener('input', () => {
    clearUrlBtn.classList.toggle('hidden', !urlInput.value);
    // Auto-detect platform
    const url = urlInput.value.trim();
    if (url) {
      detectedPlatformKey = detectPlatform(url);
      selectedPlatform = detectedPlatformKey;
      updateDetectedPlatform();
    } else {
      detectedPlatformKey = null;
      selectedPlatform = null;
      updateDetectedPlatform();
    }
  });

  clearUrlBtn.addEventListener('click', () => {
    urlInput.value = '';
    clearUrlBtn.classList.add('hidden');
    detectedPlatformKey = null;
    selectedPlatform = null;
    updateDetectedPlatform();
  });

  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      urlInput.value = text;
      clearUrlBtn.classList.remove('hidden');
      // Trigger auto-detection
      const url = text.trim();
      if (url) {
        detectedPlatformKey = detectPlatform(url);
        selectedPlatform = detectedPlatformKey;
        updateDetectedPlatform();
      }
    } catch (err) {
      console.error('Failed to paste:', err);
    }
  });

  // Platform detection
  function detectPlatform(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'youtube';
    if (urlLower.includes('instagram.com')) return 'instagram';
    if (urlLower.includes('facebook.com') || urlLower.includes('fb.watch')) return 'facebook';
    if (urlLower.includes('tiktok.com')) return 'tiktok';
    if (urlLower.includes('twitter.com') || urlLower.includes('x.com')) return 'twitter';
    if (urlLower.includes('pinterest.com')) return 'pinterest';
    if (urlLower.includes('snapchat.com')) return 'snapchat';
    if (urlLower.includes('linkedin.com')) return 'linkedin';
    if (urlLower.includes('reddit.com')) return 'reddit';
    return 'unknown';
  }



  // Form submission
  downloadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return;

    const platform = selectedPlatform || detectPlatform(url);
    if (platform === 'unknown') {
      statusContainer.innerHTML = `
        <div class="text-red-500 mb-3">❓ Unable to detect platform from URL. Please check the URL and try again.</div>
        <div class="text-sm text-gray-600 dark:text-gray-400">
          <strong>Supported platforms:</strong> YouTube, Instagram, Facebook, TikTok, Twitter, Pinterest, Snapchat, LinkedIn, Reddit
          <br><a href="index.html" class="text-blue-500 hover:text-blue-600 underline">Use the platform selector instead →</a>
        </div>
      `;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>🔍</span><span>Analyzing...</span>';

    statusContainer.innerHTML = '<div class="text-blue-500">Analyzing URL...</div>';
    logContainer.innerHTML = ''; // Clear previous logs
    addLog(`Analyzing URL: ${url}`);

    try {
      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, platform })
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorPayload;
        try {
          errorPayload = JSON.parse(errorText);
        } catch (_) {
          // Ignore JSON parsing errors and fall back to text
        }

        const message = errorPayload?.error || `Request failed with status ${response.status}`;
        const hint = errorPayload?.details?.hint;

        throw new Error([message, hint].filter(Boolean).join(' — '));
      }

      const result = await response.json();
      addLog('Analysis complete. Displaying results.');
      displayResult(result, platform, url);

    } catch (error) {
      statusContainer.innerHTML = `<div class="text-red-500">Error: ${error.message}</div>`;
      addLog(`Error: ${error.message}`);


    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>⬇️</span><span>Get Media</span>';
    }
  });

  // Display result
  function displayResult(result, platform, originalUrl) {
    statusContainer.innerHTML = ''; // Clear "Analyzing..." message
    resultContainer.innerHTML = '';

    if (result.media_type === 'image' && result.images?.length) {
      // Image result
      const img = result.images[0];
      resultContainer.innerHTML = `
        <div class="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
          <h3 class="text-lg font-semibold mb-2">${result.title || 'Image'}</h3>
          <img src="${img.url}" alt="Preview" class="max-w-full h-auto mb-4 rounded" style="max-height: 300px;">
          <button class="download-btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded" data-url="${img.url}" data-filename="${result.title || 'image'}.${img.ext || 'jpg'}">
            Download Image
          </button>
        </div>
      `;
    } else if (result.mp4?.length || result.mp3?.length) {
      // Video/Audio result
      let html = `<div class="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">`;

      // Add thumbnail if available
      if (result.thumbnail) {
        html += `<img src="${result.thumbnail}" alt="Thumbnail" class="w-full max-w-sm h-auto mb-4 rounded-lg mx-auto block" style="max-height: 200px;">`;
      }

      html += `<h3 class="text-lg font-semibold mb-4">${result.title || 'Media'}</h3>`;

      if (result.mp4?.length) {
        html += '<h4 class="font-semibold mb-2">Video Formats:</h4>';
        html += '<div class="grid gap-2 mb-4">';
        result.mp4.forEach(format => {
          html += `
            <button class="download-button download-video-btn" data-platform="${platform}" data-original-url="${originalUrl}" data-format='${JSON.stringify(format)}' data-filename="${result.title || 'video'}.mp4">
              <span class="download-label">${formatButtonText(format)}</span>
              <span class="download-icon">⬇ Download</span>
            </button>
          `;
        });
        html += '</div>';
      }

      if (result.mp3?.length) {
        html += '<h4 class="font-semibold mb-2">Audio Formats:</h4>';
        html += '<div class="grid gap-2">';
        result.mp3.forEach(format => {
          html += `
            <button class="download-button download-audio-btn" data-platform="${platform}" data-original-url="${originalUrl}" data-format='${JSON.stringify(format)}' data-filename="${result.title || 'audio'}.mp3">
              <span class="download-label">${formatButtonText(format)}</span>
              <span class="download-icon">⬇ Download</span>
            </button>
          `;
        });
        html += '</div>';
      }

      html += '</div>';
      resultContainer.innerHTML = html;
    } else {
      resultContainer.innerHTML = '<div class="text-yellow-500">No downloadable formats found.</div>';
    }

    // Attach download handlers
    document.querySelectorAll('.download-btn').forEach(btn => {
      btn.addEventListener('click', () => downloadImage(btn.dataset.url, btn.dataset.filename));
    });

    document.querySelectorAll('.download-video-btn').forEach(btn => {
      btn.addEventListener('click', () => handleDownloadClick(btn));
    });

    document.querySelectorAll('.download-audio-btn').forEach(btn => {
      btn.addEventListener('click', () => handleDownloadClick(btn));
    });
  }

  // Format button text helper
  function formatButtonText(format) {
    let text = '';
    if (format.height) text += `${format.height}p `;
    if (format.fps) text += `${format.fps}fps `;
    if (format.filesize) {
      const sizeMB = (format.filesize / (1024 * 1024)).toFixed(1);
      text += `${sizeMB}MB `;
    }
    if (format.ext) text += format.ext.toUpperCase();
    return text.trim() || 'Download';
  }

  // Download image helper
  function downloadImage(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Handle download click (for video/audio)
  function handleDownloadClick(btn) {
    const originalUrl = btn.dataset.originalUrl;
    const format = JSON.parse(btn.dataset.format);
    const filename = btn.dataset.filename;

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = '⏳ Processing...';

    addLog(`Starting download: ${filename}`);

    // Call the download API
    fetch(`${API_BASE}/api/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: originalUrl,
        format: format,
        platform: selectedPlatform || detectPlatform(originalUrl)
      })
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Download failed');
      }
      btn.textContent = '📥 Downloading...';
      return response.blob();
    })
    .then(blob => {
      btn.textContent = '✅ Complete!';
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      addLog(`✅ Downloaded: ${filename}`);
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    })
    .catch(error => {
      console.error('Download failed:', error);
      btn.textContent = '❌ Failed';
      addLog(`❌ Download failed: ${error.message}`);
      alert('Download failed. Please try again.');
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    });
  }

  // History management
  function loadHistory() {
    const history = JSON.parse(localStorage.getItem('downloadHistory') || '[]');
    const historyContainer = document.getElementById('history-container');
    if (history.length > 0) {
      historyContainer.innerHTML = history.map(item => `
        <div class="history-item bg-gray-100 dark:bg-gray-700 p-3 rounded flex justify-between items-center">
          <div>
            <div class="font-semibold">${item.title}</div>
            <div class="text-sm text-gray-500">${item.platform} • ${item.timestamp}</div>
          </div>
          <button class="text-blue-500 hover:text-blue-700" onclick="window.open('${item.url}', '_blank')">🔗</button>
        </div>
      `).join('');
      document.getElementById('history-panel').classList.remove('hidden');
    }
  }

  function saveToHistory(result, platform, url) {
    const history = JSON.parse(localStorage.getItem('downloadHistory') || '[]');
    history.unshift({
      title: result.title || 'Media',
      platform: platform,
      url: url,
      timestamp: new Date().toLocaleString()
    });
    // Keep only last 10 items
    if (history.length > 10) history.pop();
    localStorage.setItem('downloadHistory', JSON.stringify(history));
    loadHistory();
  }

  // Clear history
  document.getElementById('clear-history-btn')?.addEventListener('click', () => {
    localStorage.removeItem('downloadHistory');
    document.getElementById('history-container').innerHTML = '';
    document.getElementById('history-panel').classList.add('hidden');
  });

  // Load history on page load
  loadHistory();

  // Add save to history after successful display
  const originalDisplayResult = displayResult;
  displayResult = function(result, platform, url) {
    originalDisplayResult(result, platform, url);
    saveToHistory(result, platform, url);
  };
});