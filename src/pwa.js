// ECLIPSE Progressive Web App service-worker registration.
// Import this file once from src/main.jsx.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => console.info('ECLIPSE offline support ready:', registration.scope))
      .catch(error => console.warn('ECLIPSE service worker registration failed:', error));
  });
}
