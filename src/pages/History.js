// ============================================
// ZENITH — History Page
// Displays tasks completed on previous days
// ============================================

import store from '../store.js';
import { icons, formatDate, getLocalDateString } from '../utils.js';

export function renderHistory() {
  const history = store.state.taskHistory || [];
  
  // Group history by date completed
  const grouped = {};
  history.forEach(t => {
    const date = t.completedAt ? getLocalDateString(t.completedAt) : 'Unknown';
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(t);
  });
  
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
  
  return `
    <div class="page-container" style="max-width:880px;margin:0 auto; animation: slideUp .3s ease both;">
      
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-6)">
        <div>
          <h1 class="page-title" style="margin-bottom:var(--space-1)">Task History</h1>
          <p class="page-subtitle">Your completed demands from the past 3 days.</p>
        </div>
        ${history.length > 0 ? `
          <button class="btn btn-secondary btn-sm" id="clear-history-btn" style="color:var(--accent-danger);border-color:var(--accent-danger)">
            ${icons.trash} Clear All
          </button>
        ` : ''}
      </div>

      ${history.length === 0 ? `
        <div class="glass-card" style="text-align:center;padding:var(--space-8)">
          <div style="font-size:48px;margin-bottom:var(--space-4);opacity:0.5">🕰️</div>
          <h3 style="font-size:var(--text-lg);color:var(--text-primary);margin-bottom:var(--space-2)">No History Yet</h3>
          <p style="color:var(--text-secondary);font-size:var(--text-sm)">Tasks completed yesterday will appear here.</p>
        </div>
      ` : ''}

      ${dates.map(date => {
        const tasks = grouped[date];
        const dateObj = new Date(date);
        const dateStr = isNaN(dateObj.getTime()) ? date : formatDate(dateObj);
        
        return `
          <div style="margin-bottom:var(--space-6)">
            <h3 style="font-size:var(--text-sm);font-weight:700;color:var(--text-tertiary);margin-bottom:var(--space-3);border-bottom:1px solid var(--border-subtle);padding-bottom:var(--space-2)">
              ${dateStr}
            </h3>
            <div style="display:flex;flex-direction:column;gap:var(--space-2)">
              ${tasks.map(t => `
                <div class="glass-card" style="padding:var(--space-3);display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="display:flex;align-items:center;gap:var(--space-2);margin-bottom:2px">
                      <span style="font-size:var(--text-sm);font-weight:600;color:var(--text-primary);text-decoration:line-through;opacity:0.8">${t.title}</span>
                      ${t.pillar ? `<span style="font-size:10px" title="Life Pillar: ${t.pillar}">${t.pillar === 'creative' ? '🎨' : t.pillar === 'experiential' ? '🌿' : '🏔️'}</span>` : ''}
                      ${t.isRuleOfThree ? `<span style="font-size:9px;font-weight:600;padding:2px 6px;border-radius:var(--radius-sm);border:1px solid var(--accent-primary);color:var(--accent-primary)">🎯 R3</span>` : ''}
                    </div>
                    ${t.description ? `<div style="font-size:var(--text-xs);color:var(--text-secondary)">${t.description}</div>` : ''}
                  </div>
                  <button class="btn btn-icon btn-ghost history-del-btn" data-id="${t.id}" style="color:var(--text-tertiary)" title="Delete from history">
                    ${icons.trash}
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function initHistory() {
  document.querySelectorAll('.history-del-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.deleteHistoryTask(id);
      refreshHistory();
    });
  });

  const clearBtn = document.getElementById('clear-history-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to delete all historical tasks?')) {
        store.clearTaskHistory();
        refreshHistory();
      }
    });
  }
}

function refreshHistory() {
  const c = document.getElementById('app-content');
  if (c) { 
    c.innerHTML = renderHistory(); 
    initHistory(); 
  }
}
