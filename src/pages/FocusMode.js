// ============================================
// ZENITH — Focus Mode (Pomodoro / Ultradian)
// ============================================

import store from '../store.js';
import { icons, formatTime, playTimerSound, showToast, requestNotificationPermission, sendNotification, startTitleFlash, stopTitleFlash, triggerBreaktimeMusic } from '../utils.js';

let timerInterval = null;
let currentSeconds = 0;
let targetEndTime = 0;
let isRunning = false;
let isBreak = false;

const MODES = {
  ultradian: { work: 90 * 60, break: 20 * 60, label: '90/20 Ultradian', desc: '90 min focus / 20 min break' },
  pomodoro: { work: 25 * 60, break: 5 * 60, label: '25/5 Pomodoro', desc: '25 min focus / 5 min break' },
};

export function renderFocusMode() {
  const mode = store.state.settings.timerMode || 'ultradian';
  const modeConfig = MODES[mode];
  const totalSeconds = modeConfig.work;
  const sessions = store.state.timer.sessionsToday || 0;
  const totalMinutes = store.state.timer.totalFocusMinutes || 0;
  const sessionTarget = store.state.timer.sessionTarget || 4;
  const targetReached = sessions >= sessionTarget && sessionTarget > 0;
  
  // SVG ring dimensions
  const size = 280;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  
  const displaySeconds = currentSeconds || totalSeconds;
  const progress = 1 - (displaySeconds / totalSeconds);
  const dashOffset = circumference * (1 - progress);

  // Generate Monk Beads milestone indicators
  let beadsHtml = '';
  if (sessionTarget > 0) {
    beadsHtml = '<div class="focus-beads-container" title="Monk Beads Milestone Progress">';
    for (let i = 1; i <= sessionTarget; i++) {
      let beadClass = 'focus-bead';
      if (i <= sessions) {
        beadClass += ' target-met';
      } else if (i === sessions + 1 && isRunning && !isBreak) {
        beadClass += ' active';
      }
      beadsHtml += `<div class="${beadClass}" title="Session ${i}"></div>`;
    }
    beadsHtml += '</div>';
  }
  
  let notificationBanner = '';
  if (!store.state.settings.notificationsEnabled) {
    notificationBanner = `
      <div id="desktop-notification-banner" style="background: rgba(147, 51, 234, 0.08); border: 1px solid rgba(147, 51, 234, 0.25); border-radius: var(--radius-lg); padding: var(--space-4) var(--space-5); margin: 0 auto var(--space-6) auto; max-width: 600px; display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); animation: fadeIn 0.3s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
        <div style="display: flex; align-items: center; gap: var(--space-3)">
          <span style="font-size: 22px">🔔</span>
          <div style="text-align: left">
            <div style="font-weight: 600; color: var(--text-primary); font-size: var(--text-sm)">Enable Desktop Notifications</div>
            <div style="font-size: var(--text-xs); color: var(--text-secondary)">Get native persistent alerts on Windows, macOS, Linux, and Android when your session completes.</div>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" id="enable-notifications-btn" style="white-space: nowrap; font-size: var(--text-xs); padding: var(--space-2) var(--space-3)">Enable Now</button>
      </div>
    `;
  }
  
  return `
    <div class="page-container">
      <div class="page-header" style="text-align:center">
        <h1 class="page-title">Focus Mode</h1>
        <p class="page-subtitle">Deep work requires deep focus. Eliminate all distractions.</p>
        ${sessions > 0 ? `<div style="margin-top:var(--space-2);font-size:var(--text-xs);color:${targetReached ? 'var(--accent-success)' : 'var(--text-tertiary)'}">${targetReached ? '🏆' : '⚡'} ${sessions} session${sessions !== 1 ? 's' : ''} completed today${targetReached ? ' — Target reached!' : ''}</div>` : ''}
      </div>
      
      ${notificationBanner}
      
      <!-- Mode Selector -->
      <div style="display:flex;justify-content:center;margin-bottom:var(--space-6)">
        <div class="tab-bar" id="timer-mode-tabs">
          <button class="tab-item ${mode === 'ultradian' ? 'active' : ''}" data-mode="ultradian">90/20 Ultradian</button>
          <button class="tab-item ${mode === 'pomodoro' ? 'active' : ''}" data-mode="pomodoro">25/5 Pomodoro</button>
        </div>
      </div>
      
      <div class="focus-container" id="focus-container">
        <!-- Timer Ring -->
        <div class="timer-display ${isRunning ? 'timer-active' : ''} ${isBreak ? 'timer-break' : ''}" id="timer-display">
          <div class="timer-ring-container">
            <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
              <defs>
                <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--accent-primary)" />
                  <stop offset="50%" stop-color="hsl(285, 90%, 55%)" />
                  <stop offset="100%" stop-color="hsl(265, 85%, 65%)" />
                </linearGradient>
                <linearGradient id="breakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--accent-success)" />
                  <stop offset="50%" stop-color="hsl(170, 75%, 45%)" />
                  <stop offset="100%" stop-color="hsl(145, 70%, 50%)" />
                </linearGradient>
              </defs>
              <circle class="timer-ring-bg" cx="${size/2}" cy="${size/2}" r="${radius}"/>
              <circle 
                class="timer-ring-progress" 
                id="timer-ring"
                cx="${size/2}" cy="${size/2}" r="${radius}"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${dashOffset}"
                style="stroke: ${isBreak ? 'url(#breakGradient)' : 'url(#focusGradient)'}"
              />
            </svg>
            <div class="timer-time" id="timer-time">${formatTime(displaySeconds)}</div>
          </div>
          
          <div class="timer-label" id="timer-label">
            ${isRunning ? (isBreak ? 'Break Time — Relax' : 'Focus Time — Deep Work') : `${modeConfig.desc}`}
          </div>
        </div>

        ${beadsHtml}
        
        <!-- Controls -->
        <div class="timer-controls" id="timer-controls">
          <button class="btn btn-secondary btn-lg" id="timer-reset-btn" title="Reset">
            ${icons.reset} Reset
          </button>
          <button class="btn btn-primary btn-lg" id="timer-toggle-btn" style="min-width:160px;${isRunning ? 'animation:glow 2s ease-in-out infinite' : ''}">
            ${isRunning ? icons.pause + ' Pause' : icons.play + ' Start Focus'}
          </button>
        </div>
        
        <!-- Session Target + Stats -->
        <div style="max-width:400px;margin:0 auto var(--space-4) auto">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-2)">
            <span style="font-size:var(--text-xs);color:var(--text-tertiary)">Session Target</span>
            <div style="display:flex;align-items:center;gap:var(--space-2)">
              <button class="btn btn-ghost btn-icon" id="target-dec" style="width:24px;height:24px;padding:0;font-size:16px">−</button>
              <span style="font-size:var(--text-sm);font-weight:700;color:var(--text-primary);min-width:20px;text-align:center" id="target-display">${sessionTarget}</span>
              <button class="btn btn-ghost btn-icon" id="target-inc" style="width:24px;height:24px;padding:0;font-size:16px">+</button>
            </div>
          </div>
          <div style="background:var(--bg-tertiary);border-radius:var(--radius-full);height:6px;overflow:hidden">
            <div style="height:100%;border-radius:var(--radius-full);background:${targetReached ? 'var(--accent-success)' : 'var(--accent-primary)'};width:${Math.min(100, sessionTarget > 0 ? (sessions / sessionTarget) * 100 : 0)}%;transition:width .4s ease"></div>
          </div>
          <div style="font-size:var(--text-xs);color:var(--text-tertiary);text-align:center;margin-top:var(--space-1)">${sessions} / ${sessionTarget} sessions${targetReached ? ' ✅ Target reached!' : ''}</div>
        </div>

        <div class="focus-session-info">
          <div class="focus-stat">
            <div class="focus-stat-value" id="stat-sessions">${sessions}</div>
            <div class="focus-stat-label">Sessions Today</div>
          </div>
          <div class="focus-stat">
            <div class="focus-stat-value" id="stat-minutes">${Math.round(totalMinutes)}</div>
            <div class="focus-stat-label">Minutes Focused</div>
          </div>
          <div class="focus-stat">
            <div class="focus-stat-value" id="stat-streak">${store.state.streaks.currentStreak}</div>
            <div class="focus-stat-label">Day Streak</div>
          </div>
        </div>

        <!-- Focus Protocol Reminders -->
        <div style="max-width:500px;margin:var(--space-6) auto 0 auto;padding:var(--space-4);background:var(--bg-secondary);border:1px solid var(--border-subtle);border-radius:var(--radius-lg)">
          <div style="font-size:var(--text-xs);font-weight:700;color:var(--accent-primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:var(--space-3)">⚡ Focus Protocol</div>
          <div style="display:flex;flex-direction:column;gap:var(--space-2)">
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>🎯</span> Set today's Rule of 3 outcomes</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>🐸</span> Complete your most difficult/important task first</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>🔕</span> Turn off all notifications on all devices</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>📵</span> No passive consumption — avoid social media scrolling</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>⏱️</span> Clear all 2-minute tasks immediately</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>🧠</span> Your brain is the center of computition, not memory, so pour information on second brain, think it with your brain</div>
            <div style="font-size:var(--text-xs);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-2)"><span>🧘</span> Activate Focus/DND mode on phone & computer</div>
          </div>
        </div>
        
        <!-- Monk Mode -->
        <div style="margin-top:var(--space-6);text-align:center">
          <button class="btn btn-ghost" id="monk-mode-btn" style="gap:var(--space-2)">
            ${icons.moon} Enter Monk Mode
          </button>
          <div style="font-size:var(--text-xs);color:var(--text-tertiary);margin-top:var(--space-2)">
            Dims everything except the timer. Full immersion.
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initFocusMode() {
  const mode = store.state.settings.timerMode || 'ultradian';
  const modeConfig = MODES[mode];
  
  // Stop any active title bar flashing
  stopTitleFlash();
  
  // Restore state from store
  if (store.state.timer) {
    isRunning = store.state.timer.isRunning || false;
    isBreak = store.state.timer.isBreak || false;
    targetEndTime = store.state.timer.targetEndTime || 0;
  }
  
  if (isRunning && targetEndTime > 0) {
    const remaining = Math.max(0, Math.round((targetEndTime - Date.now()) / 1000));
    currentSeconds = remaining;
  } else if (!isRunning) {
    if (store.state.timer && store.state.timer.currentSeconds > 0) {
      currentSeconds = store.state.timer.currentSeconds;
    } else if (currentSeconds === 0) {
      currentSeconds = modeConfig[isBreak ? 'break' : 'work'];
    }
  }
  
  // Mode tabs
  document.querySelectorAll('#timer-mode-tabs .tab-item').forEach(tab => {
    tab.addEventListener('click', () => {
      if (isRunning) return showToast('Stop the timer before changing modes', 'warning');
      
      const newMode = tab.dataset.mode;
      store.update('settings.timerMode', newMode);
      
      document.querySelectorAll('#timer-mode-tabs .tab-item').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      isBreak = false;
      currentSeconds = MODES[newMode].work;
      targetEndTime = 0;
      updateTimerDisplay();
    });
  });
  
  // Toggle (start/pause)
  document.getElementById('timer-toggle-btn')?.addEventListener('click', toggleTimer);
  
  // Reset
  document.getElementById('timer-reset-btn')?.addEventListener('click', resetTimer);
  
  // Monk mode
  document.getElementById('monk-mode-btn')?.addEventListener('click', enterMonkMode);

  // Session target controls
  document.getElementById('target-inc')?.addEventListener('click', () => {
    const cur = store.state.timer.sessionTarget || 4;
    store.update('timer.sessionTarget', Math.min(cur + 1, 20));
    refreshFocusMode();
  });
  document.getElementById('target-dec')?.addEventListener('click', () => {
    const cur = store.state.timer.sessionTarget || 4;
    if (cur <= 1) return;
    store.update('timer.sessionTarget', cur - 1);
    refreshFocusMode();
  });

  // Desktop Notification Banner button handler
  document.getElementById('enable-notifications-btn')?.addEventListener('click', () => {
    requestNotificationPermission(permission => {
      if (permission === 'granted') {
        store.update('settings.notificationsEnabled', true);
        showToast('Desktop notifications successfully enabled! 🔔', 'success');
        const banner = document.getElementById('desktop-notification-banner');
        if (banner) banner.remove();
        
        sendNotification(
          'Zenith Notifications Enabled! 🎉',
          'Persistent native system alerts will now fire directly on Windows, macOS, Linux, and Android when your timer runs out!'
        );
      } else {
        showToast('Notification permission was blocked or denied.', 'warning');
      }
    });
  });
  
  // If timer was running, resume display
  if (isRunning) {
    if (currentSeconds <= 0) {
      handleTimerComplete();
    } else {
      startTick();
    }
  }
  
  // Attach global keyboard shortcuts (only once)
  if (!window._focusKeydownAttached) {
    document.addEventListener('keydown', handleGlobalKeydown);
    window._focusKeydownAttached = true;
  }

  // Attach global visibility change catch-up system (only once)
  if (!window._focusVisibilityAttached) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && isRunning && targetEndTime > 0) {
        const remaining = Math.max(0, Math.round((targetEndTime - Date.now()) / 1000));
        currentSeconds = remaining;
        if (currentSeconds <= 0) {
          handleTimerComplete();
        } else {
          updateTimerDisplay();
        }
      }
    });
    window._focusVisibilityAttached = true;
  }
}

function toggleTimer() {
  if (isRunning) {
    pauseTimer();
  } else {
    if (!isBreak) {
      showStartFocusOverlay(startTimer);
    } else {
      startTimer();
    }
  }
}

function showStartFocusOverlay(onStart) {
  const existing = document.getElementById('timer-start-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'timer-start-overlay';
  overlay.style = `
    position:fixed;inset:0;background:rgba(10,10,15,0.95);backdrop-filter:blur(12px);
    z-index:99999;display:flex;align-items:center;justify-content:center;
    animation:fadeIn 0.3s ease forwards;
  `;

  overlay.innerHTML = `
    <div style="background:var(--bg-secondary);border:1px solid var(--border-subtle);border-radius:var(--radius-xl);padding:var(--space-6);max-width:440px;width:90%;box-shadow:0 20px 50px rgba(0,0,0,0.6);transform:scale(0.95);animation:modalPop 0.4s cubic-bezier(0.16,1,0.3,1) forwards;">
      <div style="font-size:var(--text-xl);font-weight:700;color:var(--text-primary);margin-bottom:var(--space-4);text-align:center;">⚡ Readiness Check</div>
      
      <div style="display:flex;flex-direction:column;gap:var(--space-3);margin-bottom:var(--space-6);">
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">🎯</span> <div>Set today's Rule of 3 outcomes</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">🐸</span> <div>Complete your most difficult/important task first</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">🔕</span> <div>Turn off all notifications on all devices</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">📵</span> <div>No passive consumption — avoid social media scrolling</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">⏱️</span> <div>Clear all 2-minute tasks immediately</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">🧠</span> <div>Your brain is the center of computition, not memory, so pour information on second brain, think it with your brain</div>
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);display:flex;align-items:flex-start;gap:var(--space-3)">
          <span style="font-size:18px">🧘</span> <div>Activate Focus/DND mode on phone & computer</div>
        </div>
      </div>

      <div style="display:flex;gap:var(--space-3)">
        <button class="btn btn-ghost" id="start-overlay-cancel" style="flex:1;">Not Ready</button>
        <button class="btn btn-primary" id="start-overlay-confirm" style="flex:2;font-weight:700;">Start Focus Session</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#start-overlay-cancel').addEventListener('click', () => {
    overlay.style.animation = 'fadeIn 0.2s ease reverse forwards';
    setTimeout(() => overlay.remove(), 200);
  });

  overlay.querySelector('#start-overlay-confirm').addEventListener('click', () => {
    overlay.style.animation = 'fadeIn 0.2s ease reverse forwards';
    setTimeout(() => {
      overlay.remove();
      onStart();
    }, 200);
  });
}

function startTimer() {
  const mode = store.state.settings.timerMode || 'ultradian';
  const modeConfig = MODES[mode];
  
  requestNotificationPermission();
  
  if (currentSeconds <= 0) {
    currentSeconds = isBreak ? modeConfig.break : modeConfig.work;
  }
  
  isRunning = true;
  store.update('timer.isRunning', true);
  store.update('timer.isBreak', isBreak);
  
  // Set real-time system clock target finish timestamp
  targetEndTime = Date.now() + currentSeconds * 1000;
  store.update('timer.targetEndTime', targetEndTime);
  
  updateToggleButton();
  startTick();
  
  const display = document.getElementById('timer-display');
  if (display) {
    display.classList.add('timer-active');
    if (isBreak) {
      display.classList.add('timer-break');
    } else {
      display.classList.remove('timer-break');
    }
  }
  
  updateTimerLabel();
}

function pauseTimer() {
  isRunning = false;
  store.update('timer.isRunning', false);
  
  // Cache exact remaining seconds based on the system target end timestamp
  if (targetEndTime > 0) {
    currentSeconds = Math.max(0, Math.round((targetEndTime - Date.now()) / 1000));
    targetEndTime = 0;
    store.update('timer.targetEndTime', 0);
  }
  
  store.update('timer.currentSeconds', currentSeconds);
  
  if (timerWorker) {
    timerWorker.postMessage('stop');
  }
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  
  updateToggleButton();
  
  const display = document.getElementById('timer-display');
  if (display) {
    display.classList.remove('timer-active');
    display.classList.remove('timer-break');
  }
}

function resetTimer() {
  pauseTimer();
  
  const mode = store.state.settings.timerMode || 'ultradian';
  isBreak = false;
  currentSeconds = MODES[mode].work;
  targetEndTime = 0;
  store.update('timer.isBreak', false);
  store.update('timer.currentSeconds', currentSeconds);
  store.update('timer.targetEndTime', 0);
  
  updateTimerDisplay();
  updateTimerLabel();
}

let timerWorker = null;

function getTimerWorker() {
  if (timerWorker) return timerWorker;
  const blob = new Blob([`
    let interval = null;
    self.onmessage = function(e) {
      if (e.data === 'start') {
        if (interval) clearInterval(interval);
        interval = setInterval(() => self.postMessage('tick'), 1000);
      } else if (e.data === 'stop') {
        if (interval) clearInterval(interval);
        interval = null;
      }
    }
  `], { type: 'application/javascript' });
  timerWorker = new Worker(URL.createObjectURL(blob));
  
  timerWorker.onmessage = () => {
    if (!isRunning) return;
    
    // Sync exact remaining seconds compared with standard OS millisecond clock
    const remaining = Math.max(0, Math.round((targetEndTime - Date.now()) / 1000));
    currentSeconds = remaining;
    
    if (currentSeconds <= 0) {
      handleTimerComplete();
    } else {
      updateTimerDisplay();
    }
  };
  return timerWorker;
}

function startTick() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  
  // Initialize target end time relative to exact seconds if not already set
  if (!targetEndTime || targetEndTime <= Date.now()) {
    targetEndTime = Date.now() + currentSeconds * 1000;
  }
  
  const worker = getTimerWorker();
  worker.postMessage('start');
}

function handleTimerComplete() {
  const mode = store.state.settings.timerMode || 'ultradian';
  const modeConfig = MODES[mode];
  
  if (!isBreak) {
    // Work session completed
    store.addFocusSession(modeConfig.work / 60);
    const sessions = store.state.timer.sessionsToday || 0;
    const totalMin = store.state.timer.totalFocusMinutes || 0;
    
    // Switch to break
    isBreak = true;
    currentSeconds = modeConfig.break;
    store.update('timer.isBreak', true);
    store.update('timer.currentSeconds', currentSeconds);

    // Trigger Breaktime Music
    triggerBreaktimeMusic();

    // Trigger OS title flashing
    startTitleFlash('🔔 WORK SESSION COMPLETED! — Zenith');

    const sessionTarget = store.state.timer.sessionTarget || 4;
    const targetReached = sessions >= sessionTarget && sessionTarget > 0;

    // Break reminders message
    const breakReminders = `
      <div style="text-align:left;margin:var(--space-4) 0;padding:var(--space-3);background:var(--bg-tertiary);border-radius:var(--radius-md)">
        <div style="font-size:11px;font-weight:700;color:var(--accent-success);text-transform:uppercase;letter-spacing:1px;margin-bottom:var(--space-2)">☕ Break Protocol</div>
        <div style="font-size:12px;color:var(--text-secondary);display:flex;flex-direction:column;gap:6px">
          <div>🏃 Physical movement during breaks (walk, stretch, exercise)</div>
          <div>📵 No passive consumption — avoid social media scrolling</div>
        </div>
      </div>`;

    // Send native notification
    sendNotification('Focus Session Complete! 🎉', `Session ${sessions}/${sessionTarget} done! Time for a ${modeConfig.break / 60} minute break.`);
    
    // Show overlay with break reminders
    showTimerCompleteOverlay(
      `Focus Session Complete! 🎉`,
      `Session <strong>${sessions}</strong> of <strong>${sessionTarget}</strong> done! Take a well-deserved ${modeConfig.break / 60}-minute break.${breakReminders}`,
      'Start Break Time',
      () => {
        // Check if target reached — show shutdown ritual
        if (targetReached) {
          setTimeout(() => showShutdownRitualOverlay(sessions, sessionTarget), 600);
        }
        if (window.location.hash === '#/focus') {
          refreshFocusMode();
        }
      }
    );
    
    // Update stats display
    const sessionsEl = document.getElementById('stat-sessions');
    const minutesEl = document.getElementById('stat-minutes');
    if (sessionsEl) sessionsEl.textContent = sessions;
    if (minutesEl) minutesEl.textContent = Math.round(totalMin);
    
  } else {
    // Break completed
    isBreak = false;
    currentSeconds = modeConfig.work;
    store.update('timer.isBreak', false);
    store.update('timer.currentSeconds', currentSeconds);

    // Trigger OS title flashing to distract user
    startTitleFlash('⚡ BREAK IS COMPLETED! — Zenith');

    // Send native desktop browser notification
    sendNotification('Break Over! ⚡', 'Ready to focus? Remember: most important task first.');
    
    const focusReminders = `
      <div style="text-align:left;margin:var(--space-4) 0;padding:var(--space-3);background:var(--bg-tertiary);border-radius:var(--radius-md)">
        <div style="font-size:11px;font-weight:700;color:var(--accent-primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:var(--space-2)">⚡ Before You Start</div>
        <div style="font-size:12px;color:var(--text-secondary);display:flex;flex-direction:column;gap:6px">
          <div>🎯 Set today's Rule of 3 outcomes</div>
          <div>🐸 Complete your most difficult/important task first</div>
          <div>🔕 Turn off all notifications on all devices</div>
          <div>📵 No passive consumption — avoid social media scrolling</div>
          <div>⏱️ Clear all 2-minute tasks immediately</div>
          <div>🧠 Your brain is the center of computition, not memory, so pour information on second brain, think it with your brain</div>
          <div>🧘 Activate Focus/DND mode on phone & computer</div>
        </div>
      </div>`;

    // Show beautiful in-app fullscreen notification overlay
    showTimerCompleteOverlay(
      'Break Completed! ⚡',
      `Your recovery period has finished. Ready to return to deep flow?${focusReminders}`,
      'Begin Focus Session',
      () => {
        // Redraw page if active to update ring color & controls
        if (window.location.hash === '#/focus') {
          refreshFocusMode();
        }
      }
    );
  }
  
  // Set real target end time for next session segment
  targetEndTime = Date.now() + currentSeconds * 1000;
  store.update('timer.targetEndTime', targetEndTime);
  
  updateTimerDisplay();
  updateTimerLabel();
  
  // Auto-continue
  startTick();
}

function showTimerCompleteOverlay(title, message, btnText, onConfirm) {
  // Clear any existing timer overlays
  const existing = document.getElementById('timer-complete-overlay');
  if (existing) existing.remove();
  
  const overlay = document.createElement('div');
  overlay.id = 'timer-complete-overlay';
  overlay.style = `
    position: fixed;
    inset: 0;
    background: rgba(10, 10, 15, 0.95);
    backdrop-filter: blur(12px);
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  `;
  
  overlay.innerHTML = `
    <div style="background: var(--bg-secondary); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: var(--space-8); max-width: 440px; width: 90%; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.6); transform: scale(0.9) translateY(20px); animation: modalPop 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;">
      <div style="width: 80px; height: 80px; border-radius: var(--radius-full); background: var(--accent-primary-dim); color: var(--accent-primary); display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-6) auto; font-size: 36px; box-shadow: 0 0 30px hsla(265, 85%, 65%, 0.25);">
        🔔
      </div>
      <h2 style="font-size: var(--text-2xl); font-weight: 700; margin-bottom: var(--space-3); color: var(--text-primary); font-family: var(--font-display);">${title}</h2>
      <p style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.6; margin-bottom: var(--space-6);">${message}</p>
      <button class="btn btn-primary btn-lg" id="timer-complete-ok" style="width: 100%; font-size: var(--text-base); padding: var(--space-4); font-weight: 600;">
        ${btnText}
      </button>
    </div>
  `;
  
  if (!document.getElementById('timer-modal-styles')) {
    const style = document.createElement('style');
    style.id = 'timer-modal-styles';
    style.innerHTML = `
      @keyframes modalPop {
        to {
          transform: scale(1) translateY(0);
          opacity: 1;
        }
      }
    `;
    document.head.appendChild(style);
  }
  
  document.body.appendChild(overlay);
  
  // Play chime sound multiple times to capture attention
  let chimeCount = 0;
  const chimeInterval = setInterval(() => {
    if (chimeCount >= 4 || !document.getElementById('timer-complete-overlay')) {
      clearInterval(chimeInterval);
      return;
    }
    playTimerSound();
    chimeCount++;
  }, 750);
  
  overlay.querySelector('#timer-complete-ok').addEventListener('click', () => {
    // Stop title flashing when the user acknowledges the notification
    stopTitleFlash();
    
    overlay.style.animation = 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
    setTimeout(() => {
      overlay.remove();
      if (onConfirm) onConfirm();
    }, 300);
  });
}

function showShutdownRitualOverlay(sessions, target) {
  const existing = document.getElementById('timer-complete-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'timer-complete-overlay';
  overlay.style = `
    position:fixed;inset:0;background:rgba(10,10,15,0.95);backdrop-filter:blur(12px);
    z-index:99999;display:flex;align-items:center;justify-content:center;
    animation:fadeIn 0.4s cubic-bezier(0.16,1,0.3,1) forwards;
  `;

  overlay.innerHTML = `
    <div style="background:var(--bg-secondary);border:1px solid var(--border-subtle);border-radius:var(--radius-xl);padding:var(--space-8);max-width:480px;width:90%;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.6);transform:scale(0.9) translateY(20px);animation:modalPop 0.5s cubic-bezier(0.16,1,0.3,1) forwards;">
      <div style="width:80px;height:80px;border-radius:var(--radius-full);background:rgba(16,185,129,0.12);color:var(--accent-success);display:flex;align-items:center;justify-content:center;margin:0 auto var(--space-5) auto;font-size:36px">🏆</div>
      <h2 style="font-size:var(--text-2xl);font-weight:700;margin-bottom:var(--space-2);color:var(--text-primary);font-family:var(--font-display)">Target Reached! 🎉</h2>
      <p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-5)">You completed <strong>${sessions}</strong> of <strong>${target}</strong> sessions today. Outstanding work!</p>
      
      <div style="text-align:left;padding:var(--space-4);background:var(--bg-tertiary);border-radius:var(--radius-md);margin-bottom:var(--space-5)">
        <div style="font-size:11px;font-weight:700;color:var(--accent-warning);text-transform:uppercase;letter-spacing:1px;margin-bottom:var(--space-3)">🌙 Shutdown Ritual</div>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--text-secondary)">
          <div>📝 Clear the "Open Loops" — write down top 3 tasks for tomorrow</div>
          <div>🎯 Review today's Rule of 3 completion</div>
          <div>🧠 Brain dump any lingering thoughts into Second Brain</div>
          <div>📵 Begin digital wind-down — no screens 30 min before bed</div>
        </div>
      </div>

      <button class="btn btn-primary btn-lg" id="timer-complete-ok" style="width:100%;font-size:var(--text-base);padding:var(--space-4);font-weight:600">
        Complete Day ✓
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  playTimerSound();

  sendNotification('🏆 Session Target Reached!', `${sessions}/${target} sessions done. Time for your shutdown ritual.`);

  overlay.querySelector('#timer-complete-ok').addEventListener('click', () => {
    stopTitleFlash();
    overlay.style.animation = 'fadeIn 0.3s cubic-bezier(0.16,1,0.3,1) reverse forwards';
    setTimeout(() => overlay.remove(), 300);
  });
}

function updateTimerDisplay() {
  const mode = store.state.settings.timerMode || 'ultradian';
  const modeConfig = MODES[mode];
  const totalSeconds = isBreak ? modeConfig.break : modeConfig.work;
  
  // Update time text
  const timeEl = document.getElementById('timer-time');
  if (timeEl) timeEl.textContent = formatTime(currentSeconds);
  
  // Update SVG ring
  const ring = document.getElementById('timer-ring');
  if (ring) {
    const size = 280;
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = 1 - (currentSeconds / totalSeconds);
    const offset = circumference * (1 - progress);
    
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = offset;
    ring.style.stroke = isBreak ? 'url(#breakGradient)' : 'url(#focusGradient)';
  }
}

function updateToggleButton() {
  const btn = document.getElementById('timer-toggle-btn');
  if (!btn) return;
  
  if (isRunning) {
    btn.innerHTML = `${icons.pause} Pause`;
    btn.style.animation = 'glow 2s ease-in-out infinite';
  } else {
    btn.innerHTML = `${icons.play} Start Focus`;
    btn.style.animation = 'none';
  }
}

function updateTimerLabel() {
  const label = document.getElementById('timer-label');
  if (!label) return;
  
  if (isRunning) {
    label.textContent = isBreak ? 'Break Time — Relax & Recharge' : 'Focus Time — Deep Work Active';
  } else {
    const mode = store.state.settings.timerMode || 'ultradian';
    label.textContent = isBreak ? 'Break paused' : MODES[mode].desc;
  }
}

function enterMonkMode() {
  if (!isRunning) {
    showToast('Start a focus session first', 'warning');
    return;
  }
  
  const overlay = document.createElement('div');
  overlay.className = 'monk-mode-active';
  overlay.id = 'monk-mode-overlay';
  overlay.style.animation = 'fadeIn 0.5s ease';
  
  overlay.innerHTML = `
    <div style="text-align:center">
      <div style="font-size:var(--text-sm);color:var(--text-tertiary);margin-bottom:var(--space-6);text-transform:uppercase;letter-spacing:2px">
        Monk Mode Active
      </div>
      <div class="timer-display timer-active">
        <div style="font-family:var(--font-mono);font-size:var(--text-6xl);font-weight:600;color:var(--text-primary);letter-spacing:4px" id="monk-timer-time">
          ${formatTime(currentSeconds)}
        </div>
        <div style="font-size:var(--text-base);color:var(--text-secondary);margin-top:var(--space-4)">
          ${isBreak ? 'Break' : 'Deep Focus'}
        </div>
      </div>
      <button class="btn btn-ghost" id="exit-monk-mode" style="margin-top:var(--space-10);color:var(--text-tertiary)">
        Press ESC or click to exit
      </button>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  // Update monk mode timer
  const monkInterval = setInterval(() => {
    const monkTime = document.getElementById('monk-timer-time');
    if (monkTime) {
      monkTime.textContent = formatTime(currentSeconds);
    } else {
      clearInterval(monkInterval);
    }
  }, 1000);
  
  // Exit monk mode
  const exitFn = () => {
    overlay.style.animation = 'fadeIn 0.3s ease reverse';
    setTimeout(() => overlay.remove(), 300);
    clearInterval(monkInterval);
  };
  
  overlay.querySelector('#exit-monk-mode').addEventListener('click', exitFn);
  
  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') {
      exitFn();
      document.removeEventListener('keydown', escHandler);
    }
  });
}

// Keyboard shortcut handler
function handleGlobalKeydown(e) {
  // Only handle shortcuts if we're on the focus page
  if (window.location.hash !== '#/focus') return;
  
  // Ignore if typing in an input/textarea
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  
  if (e.code === 'Space') {
    e.preventDefault(); // Prevent scrolling
    toggleTimer();
  }
}

// Cleanup on page navigation
export function cleanupFocusMode() {
  document.removeEventListener('keydown', handleGlobalKeydown);
  // Don't clear interval — timer continues in background
}

export function refreshFocusMode() {
  const container = document.getElementById('app-content');
  if (container) {
    container.innerHTML = renderFocusMode();
    initFocusMode();
  }
}


