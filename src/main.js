// ============================================
// ZENITH — Main Application Entry Point
// ============================================

import './styles/index.css';
import './styles/components.css';
import './styles/pages.css';

import { router } from './router.js';
import { renderSidebar, initSidebar } from './components/Sidebar.js';
import { renderDashboard, initDashboard } from './pages/Dashboard.js';
import { renderFocusMode, initFocusMode } from './pages/FocusMode.js';
import { renderWeeklyReview, initWeeklyReview } from './pages/WeeklyReview.js';
import { renderSettings, initSettings } from './pages/Settings.js';
import { renderSecondBrain, initSecondBrain } from './pages/SecondBrain.js';
import { renderHistory, initHistory } from './pages/History.js';
import store from './store.js';

// Initialize app
function initApp() {
  const app = document.getElementById('app');
  
  // Render layout
  app.innerHTML = `
    ${renderSidebar()}
    <main class="main-content" id="app-content" style="transition: opacity 0.15s ease, transform 0.15s ease;">
    </main>
  `;
  
  // Set up container
  const content = document.getElementById('app-content');
  router.setContainer(content);
  
  // Register routes
  router.routeWithInit('/dashboard', renderDashboard, initDashboard);
  router.routeWithInit('/focus', renderFocusMode, initFocusMode);
  router.routeWithInit('/second-brain', renderSecondBrain, initSecondBrain);
  router.routeWithInit('/weekly-review', renderWeeklyReview, initWeeklyReview);
  router.routeWithInit('/settings', renderSettings, initSettings);
  router.routeWithInit('/history', renderHistory, initHistory);
  
  // Initialize sidebar
  initSidebar(router);
  
  // Start router
  router.start();
  
  // Handle daily resets and check background timer on boot, then start interval
  store.checkDailyResets();
  store.checkBackgroundTimer();
  setInterval(() => {
    store.checkDailyResets();
    store.checkBackgroundTimer();
  }, 10000); // Check every 10 seconds for great background timer responsiveness!

  // Register service worker for PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // SW not available in dev mode
    });
  }
}

// Boot
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
