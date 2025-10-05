// app.js - Frontend logic for MediDown

document.addEventListener('DOMContentLoaded', () => {
  const apiUrlFromConfig = window.__CONFIG?.API_BASE_URL || window.__CONFIG?.API_BASE || window.__CONFIG?.apiBase;
  const API_BASE = (typeof apiUrlFromConfig === 'string' && apiUrlFromConfig.trim().length > 0)
    ? apiUrlFromConfig.replace(/\/$/, '')
    : 'http://127.0.0.1:8080';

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
  const platformSelector = document.getElementById('platform-selector');
  const logPanel = document.getElementById('log-panel');
  const toggleLogBtn = document.getElementById('toggle-log-btn');
  const logContainer = document.getElementById('log-container');
  const taskProgressContainer = document.getElementById('task-progress-container');
  const taskProgressText = document.getElementById('task-progress-text');
  const taskProgressBar = document.getElementById('task-progress-bar');

  let selectedPlatform = null;
  let defaultPlatform = 'youtube';
  let lastRequest = null;

  // Instant Downloader class for fast streaming
  class InstantDownloader {
    async quickAnalyze(url, platform) {
      const response = await fetch(`${API_BASE}/api/quick-analyze`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url, platform})
      });
      return await response.json();
    }

    async getDirectUrls(url, platform) {
      const response = await fetch(`${API_BASE}/api/instant/download`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url, platform})
      });
      return await response.json();
    }

    async downloadInstant(directUrl, filename) {
      // Create hidden iframe for direct download
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = `${API_BASE}/api/stream/${selectedPlatform}?url=${encodeURIComponent(directUrl)}&filename=${encodeURIComponent(filename)}`;
      document.body.appendChild(iframe);

      // Auto-remove after download starts
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 10000);
    }

    // Progressive enhancement: try instant first, fallback to processing
    async smartDownload(url, platform, formatId, filename) {
      try {
        // Try instant download first
        const direct = await this.getDirectUrls(url, platform);
        if (direct.instant_download && direct.formats) {
          const format = direct.formats.find(f => f.format_id === formatId);
          if (format && format.direct_url) {
            addLog('Using instant streaming download');
            return await this.downloadInstant(format.direct_url, filename);
          }
        }
      } catch (error) {
        addLog('Instant download failed, falling back to processing: ' + error.message);
      }

      // Fallback to traditional processing
      return await startBackgroundTask('/api/download', {
        url: url,
        format_id: formatId,
        platform: platform
      }, filename);
    }
  }

  const instantDownloader = new InstantDownloader();

  function setActivePlatform(platformKey) {
    const platform = platforms.find(p => p.key === platformKey);
    if (!platform) {
      return;
    }

    document.querySelectorAll('.platform-button').forEach(btn => btn.classList.remove('active'));
    const activeButton = document.querySelector(`.platform-button[data-key="${platformKey}"]`);
    if (activeButton) {
      activeButton.classList.add('active');
    }

    selectedPlatform = platformKey;
    document.documentElement.style.setProperty('--platform-color', platform.color);

    // Update input icon and placeholder
    updateInputIcon();
    updateInputPlaceholder(platformKey);
  }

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

  // Populate platform selector
  platforms.forEach(platform => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'platform-button px-4 py-2 rounded-lg font-semibold border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-100 dark:focus:ring-offset-gray-900';
    button.setAttribute('data-key', platform.key);
    button.setAttribute('data-platform', platform.key);
    button.style.borderColor = platform.color;
    button.style.color = platform.color;
    button.innerHTML = `<span>${platform.icon}</span> ${platform.name}`;
    button.addEventListener('click', () => {
      setActivePlatform(platform.key);
    });
    platformSelector.appendChild(button);
  });

  // Handle initial platform selection from URL or default
  const params = new URLSearchParams(window.location.search);
  const requestedPlatform = params.get('platform');
  if (requestedPlatform && platforms.some(p => p.key === requestedPlatform)) {
    setActivePlatform(requestedPlatform);
  } else {
    setActivePlatform(defaultPlatform);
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
  if (toggleLogBtn) {
    toggleLogBtn.addEventListener('click', () => {
      const isHidden = logContainer.classList.contains('hidden');
      logContainer.classList.toggle('hidden');
      toggleLogBtn.textContent = isHidden ? 'Hide Logs ▲' : 'Show Logs ▼';
    });
  }

  // Function to add log
  function addLog(message) {
    if (logContainer) {
      const time = new Date().toLocaleTimeString();
      logContainer.insertAdjacentHTML('beforeend', `<div>${time}: ${message}</div>`);
      logContainer.scrollTop = logContainer.scrollHeight;
    }
    if (logPanel) {
      logPanel.classList.remove('hidden'); // Show panel when logs added
    }
  }

  const errorReasonMap = {
    captcha: {
      title: 'Access Blocked',
      message: 'The platform has blocked access temporarily.',
      classes: 'bg-yellow-100 border border-yellow-300 text-yellow-800',
      icon: '⚠️',
      cta: 'Try again later or use a different URL.',
    },
    content_private: {
      title: 'Private or Restricted Content',
      message: 'The requested content is not publicly accessible.',
      classes: 'bg-gray-100 border border-gray-300 text-gray-800',
      icon: '🔒',
      cta: 'Try a different public URL.',
    },
    analysis_failed: {
      title: 'Analysis Failed',
      message: 'We could not analyze this URL.',
      classes: 'bg-orange-100 border border-orange-300 text-orange-800',
      icon: '❌',
      cta: 'Double-check the link and try again.',
    },
    unexpected_error: {
      title: 'Unexpected Error',
      message: 'Something went wrong.',
      classes: 'bg-orange-100 border border-orange-300 text-orange-800',
      icon: '❓',
      cta: 'Reload the page and retry. Contact support if this persists.',
    },
  };

  const defaultErrorBanner = {
    title: 'Error',
    message: 'An unknown error occurred.',
    classes: 'bg-red-100 border border-red-300 text-red-800',
    icon: '❌',
  };

  /**
   * Renders a styled error banner using reason codes.
   * @param {string} reason - Machine readable reason code.
   * @param {string} fallbackMessage - Fallback message when mapping lacks copy.
   * @param {{ hint?: string, platform?: string, cta?: string }} [options] - Extra display options.
   */
  function showErrorBanner(reason, fallbackMessage, options = {}) {
    const config = errorReasonMap[reason] || defaultErrorBanner;
    const description = fallbackMessage || config.message || defaultErrorBanner.message;
    const hint = options.hint || config.hint;
    const platform = options.platform || config.platform;
    const cta = options.cta || config.cta;
    const showRetry = options.showRetryButton === true;
    const retryLabel = options.retryLabel || cta || 'Retry Request';

    const banner = document.createElement('div');
    banner.className = `p-3 rounded-md flex items-start gap-3 ${config.classes}`;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.innerHTML = `
      <span class="text-xl leading-none">${config.icon}</span>
      <div class="flex-1">
        <p class="font-semibold">${config.title}</p>
        <p class="text-sm">${description}</p>
        ${hint ? `<p class="text-sm mt-1">${hint}</p>` : ''}
        ${platform ? `<p class="text-xs mt-1 opacity-75">Platform: ${platform}</p>` : ''}
        ${!showRetry && cta ? `<p class="text-sm mt-1 italic">${cta}</p>` : ''}
        ${showRetry ? `<button id="retry-btn" data-retry-label="${retryLabel}" class="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-md bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">🔄 ${retryLabel}</button>` : ''}
      </div>
    `;

    statusContainer.innerHTML = '';
    statusContainer.appendChild(banner);

    if (!showRetry) {
      return null;
    }

    const retryButton = banner.querySelector('#retry-btn');
    retryButton.innerHTML = `🔄 ${retryLabel}`;
    return retryButton;
  }

  // Function to update input icon
  function updateInputIcon() {
    const iconContainer = document.getElementById('input-icon-container');
    if (selectedPlatform) {
      const platform = platforms.find(p => p.key === selectedPlatform);
      if (platform) {
        iconContainer.innerHTML = `<img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v10/icons/${platform.key}.svg" alt="${platform.name}" onerror="this.style.display='none'; this.nextSibling.style.display='inline';"><span style="display:none;">${platform.icon}</span>`;
      }
    } else {
      iconContainer.innerHTML = '';
    }
  }

  function updateInputPlaceholder(platformKey) {
    const platform = platforms.find(p => p.key === platformKey);
    if (!platform) {
      urlInput.placeholder = 'https://www.youtube.com/watch?v=...';
      return;
    }

    const placeholderMap = {
      youtube: 'https://www.youtube.com/watch?v=...',
      instagram: 'https://www.instagram.com/p/...',
      facebook: 'https://www.facebook.com/watch/...',
      tiktok: 'https://www.tiktok.com/@username/video/...',
      twitter: 'https://twitter.com/user/status/...',
      pinterest: 'https://www.pinterest.com/pin/...',
      snapchat: 'https://www.snapchat.com/discover/...',
      linkedin: 'https://www.linkedin.com/posts/...',
      reddit: 'https://www.reddit.com/r/subreddit/comments/...'
    };

    urlInput.placeholder = placeholderMap[platformKey] || placeholderMap.youtube;
  }

  // URL input handling
  urlInput.addEventListener('input', () => {
    clearUrlBtn.classList.toggle('hidden', !urlInput.value);
    // Auto-detect platform
    const url = urlInput.value.trim();
    if (url) {
      const detected = detectPlatform(url);
      if (detected !== 'unknown') {
        setActivePlatform(detected);
      }
    }
  });

  clearUrlBtn.addEventListener('click', () => {
    urlInput.value = '';
    clearUrlBtn.classList.add('hidden');
  });

  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      urlInput.value = text;
      clearUrlBtn.classList.remove('hidden');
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

  function shouldOfferRetry(reason) {
    if (!lastRequest) {
      return false;
    }

    const retryableReasons = ['captcha', 'analysis_failed', 'unexpected_error', 'timeout'];
    return retryableReasons.includes(reason || '');
  }

  async function runAnalysisRequest({ url, platform, triggerElement = null }) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>🔍</span><span>Analyzing...</span>';

    let previousTriggerContent;
    if (triggerElement) {
      previousTriggerContent = triggerElement.innerHTML;
      triggerElement.disabled = true;
      triggerElement.classList.add('opacity-60');
      triggerElement.innerHTML = '⏳ Retrying...';
    }

    if (logContainer && !triggerElement) {
      logContainer.innerHTML = '';
    }

    statusContainer.innerHTML = '<div class="text-blue-500">Analyzing URL...</div>';
    addLog(`${triggerElement ? 'Retrying' : 'Analyzing'} URL: ${url}`);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, platform }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        let errorPayload;
        try {
          errorPayload = JSON.parse(errorText);
        } catch (_) {
          // Leave errorPayload as undefined if parsing fails
        }

        const message = errorPayload?.error || `Request failed with status ${response.status}`;
        const hint = errorPayload?.hint || errorPayload?.details?.hint;
        const reason = errorPayload?.reason;
        const errorPlatform = errorPayload?.details?.platform;
        const cta = errorPayload?.cta;

        throw {
          message,
          hint,
          reason,
          platform: errorPlatform,
          cta,
        };
      }

      const result = await response.json();
      addLog('Analysis complete. Displaying results.');
      displayResult(result, platform, url);

      document.querySelectorAll('.platform-button').forEach(b => b.classList.remove('active'));
      const usedBtn = document.querySelector(`.platform-button[data-key="${platform}"]`);
      if (usedBtn) usedBtn.classList.add('active');
    } catch (error) {
      let reason = error?.reason;
      let message = error?.message || 'An error occurred.';
      const hint = error?.hint;
      const errorPlatform = error?.platform;
      const cta = error?.cta;

      if (error.name === 'AbortError') {
        reason = 'timeout';
        message = 'Analysis timed out after 30 seconds. The URL may be slow to process or require additional verification.';
      }

      addLog(`Error: ${message}`);
      const retryButton = showErrorBanner(reason, message, {
        hint,
        platform: errorPlatform,
        showRetryButton: shouldOfferRetry(reason),
        cta,
      });

      if (retryButton) {
        retryButton.disabled = false;
        retryButton.innerHTML = '🔄 Retry';
        retryButton.addEventListener('click', async () => {
          if (!lastRequest) return;
          await runAnalysisRequest({ ...lastRequest, triggerElement: retryButton });
        });
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>⬇️</span><span>Get Media</span>';

      if (triggerElement) {
        triggerElement.disabled = false;
        triggerElement.classList.remove('opacity-60');
        triggerElement.innerHTML = previousTriggerContent || '🔄 Retry';
      }
    }
  }

  // Form submission
  downloadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return;

    const platform = selectedPlatform || detectPlatform(url);
    lastRequest = { url, platform };

    await runAnalysisRequest({ url, platform });
  });

  // Display result
  function displayResult(result, platform, originalUrl) {
    statusContainer.innerHTML = ''; // Clear "Analyzing..." message
    resultContainer.innerHTML = '';

    // Show warning if present
    if (result.warning) {
      resultContainer.innerHTML += `
        <div class="bg-yellow-100 dark:bg-yellow-900 border-l-4 border-yellow-500 text-yellow-700 dark:text-yellow-200 p-4 mb-4">
          <div class="flex">
            <div class="flex-shrink-0">
              ⚠️
            </div>
            <div class="ml-3">
              <p class="text-sm">${result.warning}</p>
            </div>
          </div>
        </div>
      `;
    }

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
      html += `<h3 class="text-lg font-semibold mb-4">${result.title || 'Media'}</h3>`;

      if (result.mp4?.length) {
        html += '<h4 class="font-semibold mb-2">Video Formats:</h4>';
        html += '<div class="grid gap-2 mb-4">';
        result.mp4.forEach(format => {
          html += `
            <button class="download-video-btn bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-left" data-original-url="${originalUrl}" data-platform="${platform}" data-format='${JSON.stringify(format)}' data-filename="${result.title || 'video'}.mp4">
              ${formatButtonText(format)}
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
            <button class="download-audio-btn bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded text-left" data-original-url="${originalUrl}" data-platform="${platform}" data-format='${JSON.stringify(format)}' data-filename="${result.title || 'audio'}.mp3">
              ${formatButtonText(format)}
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

  /**
   * Formats the text for a download button based on the format's properties.
   * @param {object} format - The format object from the backend.
   * @returns {string} The formatted button text.
   */
  function formatButtonText(format) {
    const qualityRaw = format.quality || 'Unknown Quality';
    const quality = qualityRaw
      .replace(/\b(mute|muted)\b/gi, '')
      .replace(/\(.*?no audio.*?\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || 'Unknown Quality';
    const ext = (format.ext || 'mp4').toUpperCase();
    const size = format.filesize_mb ? `${format.filesize_mb}MB` : 'UnknownMB';

    return `${quality} ${ext} - ${size}`;
  }

  async function handleDownloadClick(button) {
    const format = JSON.parse(button.dataset.format);
    const filename = button.dataset.filename;
    const originalUrl = button.dataset.originalUrl;
    const platform = button.dataset.platform || selectedPlatform || detectPlatform(originalUrl);

    // Handle external download formats (alternative method)
    if (format.external_download && format.external_url) {
      const confirmed = confirm(`This format requires an external downloader due to current platform limitations.\n\nWould you like to open the video page in a new tab where you can use a browser extension or external tool to download it?\n\nVideo URL: ${format.external_url}`);
      if (confirmed) {
        window.open(format.external_url, '_blank');
        addLog('Opened video in new tab for external download');
      }
      return;
    }

    // Instagram items sometimes pass through simple items without full format payloads.
    if (format.url && !format.direct_url && !format.format_id) {
      const icon = format.media_type === 'image' ? '🖼️' : '🎬';
      addLog(`${icon} Routing through API passthrough for ${filename}`);
      downloadImage(format.url, filename);
      return;
    }

    if (format.direct_url && format.is_progressive !== false) {
      // Progressive (video+audio) or audio-only formats can download directly
      console.log('Starting direct download...');
      const link = document.createElement('a');
      link.href = format.direct_url;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // Fallback to server-side task for formats that require processing (e.g., merged streams)
    const formatId = format.format_id;
    if (!formatId) {
      alert('Download link unavailable for this format. Please choose another quality.');
      addLog('No direct URL, raw URL, or format_id available for download.');
      return;
    }

    // Use smart download for YouTube to try instant streaming first
    if (platform === 'youtube') {
      addLog(`Attempting instant download for YouTube format ${formatId}...`);
      await instantDownloader.smartDownload(originalUrl, platform, formatId, filename);
    } else {
      addLog(`Starting background task for format ${formatId}...`);
      await startBackgroundTask('/api/download', {
        url: originalUrl,
        format_id: formatId,
        platform: platform
      }, filename);
    }
  }

  async function startBackgroundTask(endpoint, payload, filename) {
    // Show progress bar
    if (taskProgressContainer) taskProgressContainer.classList.remove('hidden');
    if (taskProgressText) taskProgressText.textContent = 'Starting task...';
    if (taskProgressBar) taskProgressBar.style.width = '0%';

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start task.');
      }

      const data = await response.json();
      console.log(`Task ${data.task_id} started. Polling for progress...`);
      pollForProgress(data.task_id, filename);

    } catch (error) {
      console.error('Error starting download task:', error);
      if (taskProgressText) taskProgressText.textContent = `Error: ${error.message}`;
      if (taskProgressBar) taskProgressBar.classList.add('bg-red-500');
    }
  }

  function pollForProgress(taskId, filename) {
    const intervalId = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE}/api/progress/${taskId}`);
        if (!response.ok) {
          throw new Error('Task not found or polling failed.');
        }

        const data = await response.json();
        if (taskProgressText) taskProgressText.textContent = `Status: ${data.status} | ${data.percentage}% | Speed: ${data.speed} | ETA: ${data.eta}`;
        if (taskProgressBar) taskProgressBar.style.width = `${data.percentage}%`;

        if (data.status === 'finished') {
          clearInterval(intervalId);
          if (taskProgressText) taskProgressText.textContent = 'Download ready! Starting download...';
          setTimeout(() => {
            window.location.href = `${API_BASE}${data.url}`;
            // Hide progress bar after a delay
            setTimeout(() => {
              if (taskProgressContainer) taskProgressContainer.classList.add('hidden');
              if (taskProgressBar) taskProgressBar.classList.remove('bg-red-500');
            }, 3000);
          }, 1000);
        } else if (data.status === 'error') {
          clearInterval(intervalId);
          if (taskProgressText) taskProgressText.textContent = `Error: ${data.error_message}`;
          if (taskProgressBar) taskProgressBar.classList.add('bg-red-500');
          console.error(`Task failed: ${data.error_message}`);
        }
      } catch (error) {
        clearInterval(intervalId);
        if (taskProgressText) taskProgressText.textContent = `Polling Error: ${error.message}`;
        if (taskProgressBar) taskProgressBar.classList.add('bg-red-500');
        console.error('Polling error:', error);
      }
    }, 2000); // Poll every 2 seconds
  }

  // Download image via backend proxy
  function downloadImage(url, filename) {
    const passthroughUrl = `${API_BASE}/api/passthrough?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
    window.location.href = passthroughUrl;
  }

  // Initialize platform selector
  platformSelector.innerHTML = `
    <button class="platform-button active" data-key="youtube"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/youtube.svg" alt="YouTube"> YouTube</button>
    <button class="platform-button" data-key="instagram"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/instagram.svg" alt="Instagram"> Instagram</button>
    <button class="platform-button" data-key="facebook"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/facebook.svg" alt="Facebook"> Facebook</button>
    <button class="platform-button" data-key="tiktok"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/tiktok.svg" alt="TikTok"> TikTok</button>
    <button class="platform-button" data-key="twitter"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/twitter.svg" alt="Twitter"> Twitter</button>
    <button class="platform-button" data-key="pinterest"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/pinterest.svg" alt="Pinterest"> Pinterest</button>
    <button class="platform-button" data-key="snapchat"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/snapchat.svg" alt="Snapchat"> Snapchat</button>
    <button class="platform-button" data-key="linkedin"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/linkedin.svg" alt="LinkedIn"> LinkedIn</button>
    <button class="platform-button" data-key="reddit"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons@v9/icons/reddit.svg" alt="Reddit"> Reddit</button>
  `;

  // Platform button handlers
  document.querySelectorAll('.platform-button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.platform-button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPlatform = btn.dataset.key;
    });
  });

  // Set initial active platform button
  if (selectedPlatform) {
    const initialBtn = document.querySelector(`.platform-button[data-key="${selectedPlatform}"]`);
    if (initialBtn) {
      document.querySelectorAll('.platform-button').forEach(b => b.classList.remove('active'));
      initialBtn.classList.add('active');
    }
  }
});