// ============================================
// ZENITH — Sidebar Component
// ============================================

import { icons } from '../utils.js';

const navItems = [
  { id: '/dashboard', icon: icons.dashboard, label: 'Dashboard' },
  { id: '/focus', icon: icons.focus, label: 'Focus Mode' },
  { id: '/second-brain', icon: icons.brain, label: 'Second Brain' },
  { id: '/history', icon: icons.matrix, label: 'History' },
  { id: '/weekly-review', icon: icons.review, label: 'Weekly Review' },
  { id: '/settings', icon: icons.settings, label: 'Settings' },
];

export function renderSidebar() {
  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-logo">
        <div class="sidebar-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
          </svg>
        </div>
        <span class="sidebar-logo-text">Zenith</span>
      </div>
      
      <nav class="sidebar-nav">
        <div class="sidebar-section-label">Workspace</div>
        ${navItems.slice(0, 3).map(item => `
          <a class="sidebar-link" data-route="${item.id}" href="#${item.id}" id="nav-${item.id.slice(1)}">
            <span class="nav-icon">${item.icon}</span>
            <span>${item.label}</span>
          </a>
        `).join('')}
        
        <div class="sidebar-section-label" style="margin-top: var(--space-4)">System</div>
        ${navItems.slice(3).map(item => `
          <a class="sidebar-link" data-route="${item.id}" href="#${item.id}" id="nav-${item.id.slice(1)}">
            <span class="nav-icon">${item.icon}</span>
            <span>${item.label}</span>
          </a>
        `).join('')}
      </nav>
      
      <div class="sidebar-footer">
        <div style="font-size: var(--text-xs); color: var(--text-tertiary); text-align: center;">
          Zenith v1.0 — Peak Productivity
        </div>
      </div>
    </aside>
    
    <!-- Mobile hamburger -->
    <button class="btn btn-icon btn-ghost" id="mobile-menu-btn" style="position:fixed;top:12px;left:12px;z-index:250;display:none;">
      ${icons.menu}
    </button>
    
    <!-- Mobile bottom nav -->
    <nav class="mobile-nav" id="mobile-bottom-nav">
      <div class="mobile-nav-inner">
        <button class="mobile-nav-item" data-route="/dashboard">
          ${icons.dashboard}
          <span>Home</span>
        </button>
        <button class="mobile-nav-item" data-route="/focus">
          ${icons.focus}
          <span>Focus</span>
        </button>
        <button class="mobile-nav-item" data-route="/second-brain">
          ${icons.brain}
          <span>Brain</span>
        </button>
        <button class="mobile-nav-item" data-route="/settings">
          ${icons.settings}
          <span>Settings</span>
        </button>
      </div>
    </nav>
  `;
}

export function initSidebar(router) {
  // Desktop sidebar links
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const route = link.dataset.route;
      router.navigate(route);
    });
  });
  
  // Mobile bottom nav
  document.querySelectorAll('.mobile-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const route = btn.dataset.route;
      router.navigate(route);
    });
  });
  
  // Mobile hamburger
  const menuBtn = document.getElementById('mobile-menu-btn');
  const sidebar = document.getElementById('sidebar');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
  
  // Mobile: show hamburger
  const mq = window.matchMedia('(max-width: 768px)');
  function handleMQ(e) {
    if (menuBtn) menuBtn.style.display = e.matches ? 'flex' : 'none';
  }
  mq.addEventListener('change', handleMQ);
  handleMQ(mq);
  
  // Update active state
  router.onChange((route) => {
    document.querySelectorAll('.sidebar-link').forEach(l => {
      l.classList.toggle('active', l.dataset.route === route);
    });
    document.querySelectorAll('.mobile-nav-item').forEach(b => {
      b.classList.toggle('active', b.dataset.route === route);
    });
    // Close mobile sidebar
    if (sidebar) sidebar.classList.remove('open');
  });
}
