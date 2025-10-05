// Production configuration for frontend -> backend
console.log('config.js loaded');
window.__CONFIG = {
  API_BASE: "http://127.0.0.1:8080"
};
console.log('API_BASE set to:', window.__CONFIG.API_BASE);