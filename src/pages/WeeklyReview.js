// ============================================
// ZENITH — Weekly Review Page
// ============================================

import store from '../store.js';
import { icons, showToast, showModal } from '../utils.js';

export function renderWeeklyReview() {
  const reviews = store.state.weeklyReviews || [];
  const deprecated = store.state.deprecatedHabits || [];
  const lastReview = reviews.length > 0 ? reviews[reviews.length - 1] : null;
  const lastDateMs = lastReview ? new Date(lastReview.date).getTime() : 0;
  
  const tasks = store.state.tasks || [];
  const completedTasks = tasks.filter(t => {
    if (!t.completedAt) return false;
    return new Date(t.completedAt).getTime() > lastDateMs;
  }).length;
  
  const prevFocus = lastReview ? (lastReview.cumulativeFocus || 0) : 0;
  const currentFocus = store.state.timer.totalFocusMinutes || 0;
  const totalMinutes = currentFocus - prevFocus;
  
  return `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-title">Weekly Review</h1>
        <p class="page-subtitle">Treat your productivity like a software project — CI/CD for life. Analyze, refine, iterate.</p>
      </div>
      
      <!-- Current Week Stats -->
      <div class="grid grid-4" style="margin-bottom:var(--space-8)">
        <div class="stat-card" style="animation:slideUp 0.3s ease 0ms both">
          <div class="stat-card-label">Tasks Completed</div>
          <div class="stat-card-value">${completedTasks}</div>
          <div class="stat-card-sub">of ${tasks.length} total</div>
        </div>
        <div class="stat-card" style="animation:slideUp 0.3s ease 60ms both">
          <div class="stat-card-label">Focus Hours</div>
          <div class="stat-card-value" style="font-family:var(--font-mono)">${(totalMinutes / 60).toFixed(1)}</div>
          <div class="stat-card-sub">deep work hours</div>
        </div>
        <div class="stat-card" style="animation:slideUp 0.3s ease 120ms both">
          <div class="stat-card-label">Current Streak</div>
          <div class="stat-card-value" style="color:var(--accent-warning)">${store.state.streaks.currentStreak}</div>
          <div class="stat-card-sub">days</div>
        </div>
        <div class="stat-card" style="animation:slideUp 0.3s ease 180ms both">
          <div class="stat-card-label">Reviews Done</div>
          <div class="stat-card-value">${reviews.length}</div>
          <div class="stat-card-sub">weekly reviews</div>
        </div>
      </div>
      
      <!-- New Review -->
      <div class="card" style="margin-bottom:var(--space-8);animation:slideUp 0.3s ease 240ms both">
        <h3 style="margin-bottom:var(--space-5)">This Week's Review</h3>
        
        <div style="margin-bottom:var(--space-5)">
          <label class="label">What went wrong this week? What low-value tasks consumed your time?</label>
          <textarea class="review-textarea" id="review-wrong" placeholder="Be honest. What distracted you? Where did you waste time?"></textarea>
        </div>
        
        <div style="margin-bottom:var(--space-5)">
          <label class="label">What will you improve next week?</label>
          <textarea class="review-textarea" id="review-improve" placeholder="Specific, actionable improvements..."></textarea>
        </div>
        
        <div style="margin-bottom:var(--space-5)">
          <label class="label">Score this week (1 = terrible, 10 = peak performance)</label>
          <div class="review-score" id="review-score">
            ${Array.from({ length: 10 }, (_, i) => `
              <button class="review-score-btn" data-score="${i + 1}">${i + 1}</button>
            `).join('')}
          </div>
        </div>
        
        <button class="btn btn-primary btn-lg" id="submit-review-btn" style="width:100%">
          ${icons.check} Submit Weekly Review
        </button>
      </div>
      
      <!-- Deprecated Habits/Tools -->
      <div class="card" style="margin-bottom:var(--space-8);animation:slideUp 0.3s ease 300ms both">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-4)">
          <h3>Deprecated Habits & Tools</h3>
          <button class="btn btn-secondary" id="add-deprecated-btn">
            ${icons.plus} Add
          </button>
        </div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-4)">
          If a tool or habit isn't serving you, "deprecate" it immediately.
        </p>
        <div id="deprecated-list">
          ${deprecated.length > 0 ? deprecated.map(h => `
            <div class="deprecated-item">
              <span class="strikethrough" style="flex:1">${h.text}</span>
              <span style="font-size:var(--text-xs);color:var(--text-tertiary)">${new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              <button class="btn btn-icon btn-ghost" data-remove-habit="${h.id}" style="width:24px;height:24px;color:var(--text-tertiary)">
                ${icons.close}
              </button>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:var(--space-6);color:var(--text-tertiary);font-size:var(--text-sm)">
              No deprecated habits yet. Identify what's not working and add it here.
            </div>
          `}
        </div>
      </div>
      
      <!-- Past Reviews -->
      ${reviews.length > 0 ? `
        <div style="animation:slideUp 0.3s ease 360ms both">
          <h3 style="margin-bottom:var(--space-4)">Past Reviews</h3>
          <div style="display:flex;flex-direction:column;gap:var(--space-3)">
            ${reviews.slice().reverse().slice(0, 10).map(r => `
              <div class="card" style="padding:var(--space-4)">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3)">
                  <span style="font-family:var(--font-mono);font-size:var(--text-sm);color:var(--text-secondary)">
                    ${new Date(r.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </span>
                  <span class="badge badge-accent" style="font-size:var(--text-sm)">${r.score}/10</span>
                </div>
                ${r.whatWentWrong ? `<div style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-2)"><strong style="color:var(--accent-danger)">Issues:</strong> ${r.whatWentWrong}</div>` : ''}
                ${r.improvements ? `<div style="font-size:var(--text-sm);color:var(--text-secondary)"><strong style="color:var(--accent-success)">Improvements:</strong> ${r.improvements}</div>` : ''}
                <div style="font-size:var(--text-xs);color:var(--text-tertiary);margin-top:var(--space-2)">
                  ${r.tasksCompleted} tasks completed • ${r.focusHours}h focused
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

export function initWeeklyReview() {
  let selectedScore = 0;
  
  // Score buttons
  document.querySelectorAll('.review-score-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedScore = parseInt(btn.dataset.score);
      document.querySelectorAll('.review-score-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });
  
  // Submit review
  document.getElementById('submit-review-btn')?.addEventListener('click', () => {
    if (selectedScore === 0) return showToast('Please select a score', 'warning');
    
    const wrong = document.getElementById('review-wrong')?.value.trim() || '';
    const improve = document.getElementById('review-improve')?.value.trim() || '';
    
    store.addWeeklyReview({
      score: selectedScore,
      whatWentWrong: wrong,
      improvements: improve,
    });
    
    showToast('Weekly review saved!', 'success');
    
    // Re-render
    const container = document.getElementById('app-content');
    if (container) {
      container.innerHTML = renderWeeklyReview();
      initWeeklyReview();
    }
  });
  
  // Add deprecated habit
  document.getElementById('add-deprecated-btn')?.addEventListener('click', () => {
    showModal({
      title: 'Deprecate a Habit or Tool',
      content: `
        <div>
          <label class="label">What habit or tool isn't serving you?</label>
          <input class="input" id="deprecated-input" placeholder="e.g. Checking email first thing in the morning" />
        </div>
      `,
      confirmText: 'Deprecate',
      onConfirm: (modal) => {
        const text = modal.querySelector('#deprecated-input').value.trim();
        if (!text) return showToast('Please enter a habit', 'warning');
        
        store.addDeprecatedHabit(text);
        showToast('Habit deprecated!', 'success');
        
        // Re-render
        const container = document.getElementById('app-content');
        if (container) {
          container.innerHTML = renderWeeklyReview();
          initWeeklyReview();
        }
      },
    });
  });
  
  // Remove deprecated habit
  document.querySelectorAll('[data-remove-habit]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.removeDeprecatedHabit(btn.dataset.removeHabit);
      
      const container = document.getElementById('app-content');
      if (container) {
        container.innerHTML = renderWeeklyReview();
        initWeeklyReview();
      }
      showToast('Habit removed', 'info');
    });
  });
}
