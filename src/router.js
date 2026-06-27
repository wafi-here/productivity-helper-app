// ============================================
// ZENITH — Hash-Based SPA Router
// ============================================

import store from './store.js';

class Router {
  constructor() {
    this._routes = {};
    this._currentRoute = null;
    this._container = null;
    this._onRouteChange = null;
    
    window.addEventListener('hashchange', () => this._handleRoute());
  }
  
  // Register a route
  route(path, handler) {
    this._routes[path] = handler;
    return this;
  }
  
  // Set container element
  setContainer(el) {
    this._container = el;
    return this;
  }
  
  // Set callback for route changes (for sidebar highlight)
  onChange(fn) {
    this._onRouteChange = fn;
    return this;
  }
  
  // Navigate to a route
  navigate(path) {
    window.location.hash = path;
  }
  
  // Get current route
  getCurrentRoute() {
    return this._currentRoute;
  }
  
  // Handle route change
  _handleRoute() {
    let hash = window.location.hash.slice(1);
    
    // Always land on the dashboard when opening the app
    if (!hash) {
      hash = '/dashboard';
      window.location.hash = hash;
    }
    
    const route = hash.split('?')[0];
    
    if (this._routes[route]) {
      this._currentRoute = route;
      
      if (this._container) {
        // Fade out
        this._container.style.opacity = '0';
        this._container.style.transform = 'translateY(8px)';
        
        setTimeout(() => {
          this._container.innerHTML = '';
          const page = this._routes[route]();
          if (typeof page === 'string') {
            this._container.innerHTML = page;
          } else if (page instanceof HTMLElement) {
            this._container.appendChild(page);
          }
          
          // Fade in
          requestAnimationFrame(() => {
            this._container.style.opacity = '1';
            this._container.style.transform = 'translateY(0)';
          });
          
          // Initialize page-specific JS
          if (this._routes[route + ':init']) {
            this._routes[route + ':init']();
          }
          
          if (this._onRouteChange) {
            this._onRouteChange(route);
          }
        }, 150);
      }
    } else {
      // Default to dashboard
      this.navigate('/dashboard');
    }
  }
  
  // Register route with init function
  routeWithInit(path, renderFn, initFn) {
    this._routes[path] = renderFn;
    this._routes[path + ':init'] = initFn;
    return this;
  }
  
  // Start the router
  start() {
    this._handleRoute();
    return this;
  }
}

export const router = new Router();
export default router;
