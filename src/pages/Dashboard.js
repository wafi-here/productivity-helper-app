// ============================================
// ZENITH — Dashboard: Notepad-Style All-in-One
// Read + Write everything. No page switching.
// ============================================

import store from '../store.js';
import { icons, formatDate, getGreeting, quotes, formatHourMinute, getPeakHours, showToast, getToday, getLocalDateString } from '../utils.js';

let currentQuoteIndex = -1;
let autoSlideTimer = null;
let isInitialRender = true;
const expandedTasks = new Set();
let currentDateOffset = 0; // 0 = today, 1 = tomorrow, -1 = yesterday

export function renderDashboard(isInitialRender = true) {
  const todayStr = getToday();
  
  const viewDateObj = new Date();
  viewDateObj.setDate(viewDateObj.getDate() + currentDateOffset);
  const viewDateStr = getLocalDateString(viewDateObj);

  let rawTasks = [];
  if (currentDateOffset < 0) {
    // Past: Fetch from history
    const history = store.state.taskHistory || [];
    rawTasks = history.filter(t => t.completedAt && getLocalDateString(t.completedAt) === viewDateStr);
  } else if (currentDateOffset === 0) {
    // Today: active tasks whose target is today or past (roll-over), or undefined
    rawTasks = (store.state.tasks || []).filter(t => !t.targetDate || t.targetDate <= todayStr);
  } else {
    // Future: active tasks specifically for this date
    rawTasks = (store.state.tasks || []).filter(t => t.targetDate === viewDateStr);
  }

  const tasks = rawTasks;
  const ruleOfThreeTasks = tasks.filter(t => t.isRuleOfThree);
  const timeBlockTasks = tasks.filter(t => t.timeBlock).sort((a, b) => {
    const at = (a.timeBlock.startHour * 60) + a.timeBlock.startMinute;
    const bt = (b.timeBlock.startHour * 60) + b.timeBlock.startMinute;
    return at - bt;
  });
  
  const settings = store.state.settings;
  const peak = getPeakHours(settings.chronotype);
  const secondBrain = (store.state.secondBrain || []).filter(t => !t.processed);
  const quickNotes = store.state.quickNotes || [];
  const protocol = store.getProtocolProgress(viewDateStr);
  const focusStats = store.getFocusStats(viewDateStr);

  const franklQuotes = [
    { text: "Those who have a 'why' to live, can bear with almost any 'how'.", author: "Viktor E. Frankl" },
    { text: "Life is never made unbearable by circumstances, but only by lack of meaning and purpose.", author: "Viktor E. Frankl" },
    { text: "Ultimately, man should not ask what the meaning of his life is, but rather he must realize that it is he who is asked.", author: "Viktor E. Frankl" },
    { text: "Everything can be taken from a man but one thing: the last of the human freedoms—to choose one's attitude in any given set of circumstances.", author: "Viktor E. Frankl" },
    { text: "When we are no longer able to change a situation, we are challenged to change ourselves.", author: "Viktor E. Frankl" },
    { text: "For the meaning of life differs from man to man, from day to day and from hour to hour.", author: "Viktor E. Frankl" }
  ];
  const franklQuote = franklQuotes[Math.floor(Math.random() * franklQuotes.length)];

  const creativeDemands = tasks.filter(d => d.pillar === 'creative');
  const experientialDemands = tasks.filter(d => d.pillar === 'experiential');
  const attitudinalDemands = tasks.filter(d => d.pillar === 'attitudinal');
  
  const getPillarStats = (pillarList) => {
    if (pillarList.length === 0) return { total: 0, completed: 0, pct: 0 };
    let totalActions = 0, completedActions = 0;
    pillarList.forEach(d => {
      if (d.subtasks && d.subtasks.length > 0) {
        totalActions += d.subtasks.length;
        completedActions += d.subtasks.filter(a => a.done).length;
      } else {
        totalActions += 1;
        if (d.progress >= 100) completedActions += 1;
      }
    });
    return { total: totalActions, completed: completedActions, pct: totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0 };
  };
  
  const creativeStats = getPillarStats(creativeDemands);
  const experientialStats = getPillarStats(experientialDemands);
  const attitudinalStats = getPillarStats(attitudinalDemands);

  const renderDemandCard = (d, accentColor) => {
    const isReadOnly = currentDateOffset < 0;
    const totalActions = d.subtasks ? d.subtasks.length : 0;
    const completedActions = d.subtasks ? d.subtasks.filter(a => a.done).length : 0;
    const pct = totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;
    
    // Create badges html
    let badgesHtml = '';
    if (d.quadrant) {
      const qColor = d.quadrant === 'q1' ? 'var(--q1-color)' : d.quadrant === 'q2' ? 'var(--q2-color)' : d.quadrant === 'q3' ? 'var(--q3-color)' : 'var(--q4-color)';
      const qLabel = d.quadrant === 'q1' ? '🔴 DO FIRST' : d.quadrant === 'q2' ? '🟢 SCHEDULE' : d.quadrant === 'q3' ? '🟡 DELEGATE' : '⚪ ELIMINATE';
      badgesHtml += `<span style="font-size:9px; font-weight:600; padding:2px 6px; border-radius:var(--radius-sm); border:1px solid ${qColor}; color:${qColor}">${qLabel}</span>`;
    }
    if (d.isRuleOfThree) {
      badgesHtml += `<span style="font-size:9px; font-weight:600; padding:2px 6px; border-radius:var(--radius-sm); border:1px solid var(--accent-primary); color:var(--accent-primary)">🎯 R3</span>`;
    }
    if (d.timeBlock) {
      badgesHtml += `<span style="font-size:9px; font-weight:600; padding:2px 6px; border-radius:var(--radius-sm); border:1px solid ${d.timeBlock.color || 'var(--text-secondary)'}; color:${d.timeBlock.color || 'var(--text-secondary)'}">📅 ${formatHourMinute(d.timeBlock.startHour, d.timeBlock.startMinute)} - ${formatHourMinute(d.timeBlock.endHour, d.timeBlock.endMinute)}</span>`;
    }

    return `
      <div class="card life-demand-card" style="border-left: 4px solid ${accentColor}; margin-bottom: var(--space-4); animation: slideUp 0.3s ease forwards;" data-id="${d.id}" data-completed="${d.progress >= 100}">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:var(--space-3)">
          <div style="flex:1">
            <h4 style="font-size:var(--text-base); font-weight:600; color:var(--text-primary); margin-bottom:var(--space-1); ${d.progress >= 100 ? 'text-decoration:line-through; opacity:0.6' : ''}">
              <div class="checkbox ${!isReadOnly ? 'db-task-chk' : ''} ${d.progress >= 100 ? 'checked' : ''}" data-tid="${d.id}" style="display:inline-flex; vertical-align:middle; margin-right:6px; margin-top:-2px; cursor:${!isReadOnly ? 'pointer' : 'default'};">
                ${d.progress >= 100 ? icons.check : ''}
              </div>
              ${d.title}
            </h4>
            ${d.description ? `<p style="font-size:var(--text-xs); color:var(--text-secondary); margin-bottom:var(--space-2)">${d.description}</p>` : ''}
            ${badgesHtml ? `<div style="display:flex; gap:4px; margin-bottom:var(--space-2); flex-wrap:wrap; margin-top:var(--space-2)">${badgesHtml}</div>` : ''}
          </div>
          ${!isReadOnly ? `
          <div style="display:flex; align-items:center; gap:2px; margin-top:-4px;">
            <button class="btn btn-icon btn-ghost db-task-del" data-tid="${d.id}" style="color:var(--accent-danger); padding:var(--space-1);" title="Remove Task">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </div>
          ` : ''}
        </div>
        
        <div class="demand-actions-list" style="margin-top: var(--space-2); border-top: 1px solid var(--border-subtle); padding-top: var(--space-3)">
          ${(d.subtasks || []).map(a => `
            <div class="checkbox-wrapper" style="padding:var(--space-1) var(--space-2); margin-bottom: 2px; display:flex; align-items:center; justify-content:space-between;" data-action-id="${a.id}">
              <div style="display:flex; align-items:center; gap:var(--space-3); flex:1;">
                <div class="checkbox ${!isReadOnly ? 'db-subtask-chk' : ''} ${a.done ? 'checked' : ''}" data-tid="${d.id}" data-stid="${a.id}" style="cursor:${!isReadOnly ? 'pointer' : 'default'};">
                  ${a.done ? `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                </div>
                <span class="checkbox-label ${a.done ? 'completed' : ''}" style="font-size:var(--text-sm);">${a.text}</span>
              </div>
              ${!isReadOnly ? `
              <button class="btn btn-icon btn-ghost db-subtask-del" data-tid="${d.id}" data-stid="${a.id}" style="color:var(--text-tertiary); padding:var(--space-1);" title="Delete subtask">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
              ` : ''}
            </div>
          `).join('')}
          ${!isReadOnly ? `
          <div style="display:flex; gap:var(--space-2); margin-top:var(--space-3);">
            <input type="text" class="input db-add-subtask-input" data-tid="${d.id}" placeholder="Add micro-step..." style="font-size:var(--text-xs); padding:var(--space-2) var(--space-3); flex:1;" />
            <button class="btn btn-secondary btn-icon db-add-subtask-btn" data-tid="${d.id}" style="padding:var(--space-2);" title="Add micro-step">${icons.plus}</button>
          </div>
          ` : ''}
        </div>
        
        ${totalActions > 0 ? `
          <div style="margin-top:var(--space-3);">
            <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-secondary); margin-bottom:2px">
              <span>Path Progress</span><span>${completedActions}/${totalActions} complete (${pct}%)</span>
            </div>
            <div class="rule-progress-bar"><div class="rule-progress-fill" style="width: ${pct}%; background: ${accentColor}"></div></div>
          </div>
        ` : ''}
        
        <!-- Quadrant swift shift panel -->
        ${!isReadOnly ? `
        <div class="task-quick-quad-panel">
          <div class="task-quick-quad-dot ${d.quadrant === 'q1' ? 'active' : ''}" 
               style="background: var(--q1-color); --dot-glow-color: hsla(0, 85%, 60%, 0.4)" 
               data-tid="${d.id}" data-target-q="q1" title="Move to Do First (Q1)"></div>
          <div class="task-quick-quad-dot ${d.quadrant === 'q2' ? 'active' : ''}" 
               style="background: var(--q2-color); --dot-glow-color: hsla(145, 70%, 50%, 0.4)" 
               data-tid="${d.id}" data-target-q="q2" title="Move to Schedule (Q2)"></div>
          <div class="task-quick-quad-dot ${d.quadrant === 'q3' ? 'active' : ''}" 
               style="background: var(--q3-color); --dot-glow-color: hsla(200, 90%, 55%, 0.4)" 
               data-tid="${d.id}" data-target-q="q3" title="Move to Delegate (Q3)"></div>
          <div class="task-quick-quad-dot ${d.quadrant === 'q4' ? 'active' : ''}" 
               style="background: var(--q4-color); --dot-glow-color: hsla(215, 10%, 42%, 0.4)" 
               data-tid="${d.id}" data-target-q="q4" title="Move to Eliminate (Q4)"></div>
        </div>
        ` : ''}
      </div>
    `;
  };

  const allQuotes = [...quotes, ...(store.state.customQuotes || [])];
  if (currentQuoteIndex < 0 || currentQuoteIndex >= allQuotes.length) {
    currentQuoteIndex = Math.floor(Math.random() * allQuotes.length);
  }
  const quote = allQuotes[currentQuoteIndex];

  return `
    <div class="page-container" style="max-width:880px;margin:0 auto;">

      <!-- Header -->
      <div style="margin-bottom:var(--space-5)${isInitialRender ? ';animation:slideUp .3s ease both;' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--space-3)">
          <div>
            <h1 class="page-title" style="font-size:var(--text-2xl);margin-bottom:2px">${currentDateOffset === 0 ? getGreeting() : 'Hello'}, Creator</h1>
            <div style="display:flex;align-items:center;gap:var(--space-2);font-size:var(--text-xs);color:var(--text-tertiary);margin-top:var(--space-1)">
              <button class="btn btn-icon btn-ghost db-date-prev" style="width:20px;height:20px;padding:0;color:var(--text-secondary)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <span style="font-weight:600;color:var(--text-primary)">
                ${formatDate(viewDateObj)} ${currentDateOffset === 0 ? '(Today)' : currentDateOffset === 1 ? '(Tomorrow)' : currentDateOffset === -1 ? '(Yesterday)' : ''}
              </span>
              <button class="btn btn-icon btn-ghost db-date-next" style="width:20px;height:20px;padding:0;color:var(--text-secondary)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <span style="margin-left:8px">
                — Protocol: ${protocol.percent}% 
                ${focusStats.sessions > 0 ? `| Focus: ${focusStats.sessions} session${focusStats.sessions !== 1 ? 's' : ''} (${Math.round(focusStats.minutes)}m)` : ''}
                ${currentDateOffset === 0 ? `| Peak: ${peak.label}` : ''}
              </span>
            </div>
          </div>
          <a href="#/focus" class="btn btn-primary" style="font-size:var(--text-xs);padding:var(--space-2) var(--space-4)">
            ${icons.zap} Focus Session
          </a>
        </div>
      </div>

      <!-- 📊 PILLAR PERFORMANCE WIDGETS -->
      <div class="pillar-perf-container"${isInitialRender ? ' style="animation:slideUp .3s ease 100ms both"' : ''}>
        <!-- Creative -->
        <div class="pillar-perf-card" 
             style="--hover-glow-color: var(--accent-primary); --hover-border-color: var(--accent-primary); --hover-glow-shadow: var(--accent-primary-glow);"
             data-pillar-link="creative">
          <div class="progress-ring-small" style="width:44px; height:44px;">
            <svg class="perf-ring-svg" width="44" height="44">
              <circle class="perf-ring-bg" cx="22" cy="22" r="18"/>
              <circle class="perf-ring-fill" cx="22" cy="22" r="18"
                      stroke="var(--accent-primary)"
                      stroke-dasharray="113.1"
                      stroke-dashoffset="${113.1 * (1 - creativeStats.pct / 100)}"
                      style="filter: drop-shadow(0 0 4px var(--accent-primary-glow))" />
            </svg>
            <div class="ring-text" style="color: var(--text-primary); font-size: 10px; font-weight: 700; font-family: var(--font-mono);">${creativeStats.pct}%</div>
          </div>
          <div>
            <div style="font-size: 9px; color: var(--text-tertiary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px">Pillar</div>
            <div style="font-size: 13px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 4px;">🎨 Creative</div>
          </div>
        </div>

        <!-- Experiential -->
        <div class="pillar-perf-card" 
             style="--hover-glow-color: var(--accent-success); --hover-border-color: var(--accent-success); --hover-glow-shadow: hsla(145, 70%, 50%, 0.3);"
             data-pillar-link="experiential">
          <div class="progress-ring-small" style="width:44px; height:44px;">
            <svg class="perf-ring-svg" width="44" height="44">
              <circle class="perf-ring-bg" cx="22" cy="22" r="18"/>
              <circle class="perf-ring-fill" cx="22" cy="22" r="18"
                      stroke="var(--accent-success)"
                      stroke-dasharray="113.1"
                      stroke-dashoffset="${113.1 * (1 - experientialStats.pct / 100)}"
                      style="filter: drop-shadow(0 0 4px hsla(145, 70%, 50%, 0.4))" />
            </svg>
            <div class="ring-text" style="color: var(--text-primary); font-size: 10px; font-weight: 700; font-family: var(--font-mono);">${experientialStats.pct}%</div>
          </div>
          <div>
            <div style="font-size: 9px; color: var(--text-tertiary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px">Pillar</div>
            <div style="font-size: 13px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 4px;">🌿 Experiential</div>
          </div>
        </div>

        <!-- Attitudinal -->
        <div class="pillar-perf-card" 
             style="--hover-glow-color: var(--accent-warning); --hover-border-color: var(--accent-warning); --hover-glow-shadow: hsla(35, 95%, 60%, 0.3);"
             data-pillar-link="attitudinal">
          <div class="progress-ring-small" style="width:44px; height:44px;">
            <svg class="perf-ring-svg" width="44" height="44">
              <circle class="perf-ring-bg" cx="22" cy="22" r="18"/>
              <circle class="perf-ring-fill" cx="22" cy="22" r="18"
                      stroke="var(--accent-warning)"
                      stroke-dasharray="113.1"
                      stroke-dashoffset="${113.1 * (1 - attitudinalStats.pct / 100)}"
                      style="filter: drop-shadow(0 0 4px hsla(35, 95%, 60%, 0.4))" />
            </svg>
            <div class="ring-text" style="color: var(--text-primary); font-size: 10px; font-weight: 700; font-family: var(--font-mono);">${attitudinalStats.pct}%</div>
          </div>
          <div>
            <div style="font-size: 9px; color: var(--text-tertiary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px">Pillar</div>
            <div style="font-size: 13px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 4px;">🏔️ Attitudinal</div>
          </div>
        </div>
      </div>

      <!-- ══════════════════════════════════════ -->
      <!-- FULL LIFE DEMANDS MODULE -->
      <!-- ══════════════════════════════════════ -->
      <div class="glass-card" style="margin-bottom:var(--space-4)${isInitialRender ? ';animation:slideUp .3s ease 200ms both' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-3); flex-wrap:wrap; gap:var(--space-2)">
          <h2 style="font-size:var(--text-sm);font-weight:700;display:flex;align-items:center;gap:var(--space-2)">🌱 Life Demands</h2>
          <div style="display:flex; gap:var(--space-2)">
            <button class="btn btn-ghost" id="db-copy-routine-btn" style="font-size:var(--text-xs); padding:var(--space-1) var(--space-2)" title="Copy all demands from this date">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              Copy Routine
            </button>
            <button class="btn btn-ghost" id="db-paste-routine-btn" style="font-size:var(--text-xs); padding:var(--space-1) var(--space-2); opacity: ${store.state.clipboardTasks && store.state.clipboardTasks.length > 0 ? '1' : '0.5'}" title="Paste demands to this date" ${(!store.state.clipboardTasks || store.state.clipboardTasks.length === 0) ? 'disabled' : ''}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
              Paste Routine
            </button>
          </div>
        </div>
        
        <!-- Frankl Quote Card -->
        <div style="padding: var(--space-4); background: linear-gradient(135deg, var(--bg-secondary) 60%, var(--accent-primary-dim) 100%); border-left: 3px solid var(--accent-primary); border-radius:var(--radius-md); margin-bottom: var(--space-4); display: flex; flex-direction: column; gap: var(--space-1); position: relative; overflow: hidden;">
          <blockquote style="font-size: var(--text-sm); font-style: italic; font-weight: 500; color: var(--text-primary); line-height: 1.5; max-width: 90%;">
            "${franklQuote.text}"
          </blockquote>
          <cite style="font-size: 10px; color: var(--accent-primary); font-weight: 600; font-style: normal;">— ${franklQuote.author}</cite>
        </div>

        <!-- Create New Demand -->
        ${currentDateOffset >= 0 ? `
        <div style="padding: var(--space-4); background:var(--bg-tertiary); border-radius:var(--radius-md); margin-bottom: var(--space-4);">
          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            <div style="display:flex; gap:var(--space-2); flex-wrap:wrap; align-items:flex-start">
              <div style="flex:1; min-width:200px; display:flex; flex-direction:column; gap:var(--space-2)">
                <input type="text" id="new-demand-title" class="input" placeholder="What is life asking of you right now?" style="width:100%;" value="${(store.state.drafts && store.state.drafts.demandTitle) ? store.state.drafts.demandTitle.replace(/"/g, '&quot;') : ''}" />
                <textarea class="input" id="new-demand-desc" placeholder="Add micro-tasks or context (optional, one per line)" style="font-size:var(--text-xs);padding:var(--space-2) var(--space-3);background:var(--bg-secondary);border:1px solid var(--border-subtle);resize:vertical;min-height:60px;font-family:inherit;width:100%;">${(store.state.drafts && store.state.drafts.demandDesc) ? store.state.drafts.demandDesc : ''}</textarea>
              </div>
              
              <div style="display:flex;flex-direction:column;gap:var(--space-2); min-width:180px;">
                <select id="new-demand-quadrant" class="input" style="width:100%;font-size:var(--text-xs);padding:var(--space-2) var(--space-3);background:var(--bg-secondary);border:1px solid var(--border-subtle)">
                  <option value="q1">🔴 Do First</option>
                  <option value="q2" selected>🟢 Schedule</option>
                  <option value="q3">🟡 Delegate</option>
                  <option value="q4">⚪ Eliminate</option>
                </select>
                
                <div style="display:flex;align-items:center;gap:var(--space-2);font-size:var(--text-xs);cursor:pointer;background:var(--bg-secondary);padding:var(--space-2);border-radius:var(--radius-sm);border:1px solid var(--border-subtle)">
                  <input type="checkbox" id="new-demand-r3" style="width:14px;height:14px;accent-color:var(--accent-primary)">
                  <label for="new-demand-r3" style="cursor:pointer;flex:1">🎯 Rule of 3</label>
                </div>
                
                <div style="display:flex;align-items:center;gap:var(--space-2);font-size:var(--text-xs);cursor:pointer;background:var(--bg-secondary);padding:var(--space-2);border-radius:var(--radius-sm);border:1px solid var(--border-subtle)">
                  <input type="checkbox" id="new-demand-time-toggle" style="width:14px;height:14px;accent-color:var(--accent-primary)">
                  <label for="new-demand-time-toggle" style="cursor:pointer;flex:1">📅 Time Block</label>
                </div>
              </div>
            </div>
            
            <div id="new-demand-time-inputs" style="display:none;align-items:center;gap:var(--space-2);background:var(--bg-secondary);padding:var(--space-2);border-radius:var(--radius-sm);border:1px solid var(--border-subtle);width:fit-content;margin-left:auto">
              <input class="input" type="time" id="new-demand-start" value="09:00" style="font-size:var(--text-xs);padding:var(--space-1) var(--space-2);background:var(--bg-tertiary);border:1px solid var(--border-subtle)"/>
              <span style="font-size:var(--text-xs)">to</span>
              <input class="input" type="time" id="new-demand-end" value="10:00" style="font-size:var(--text-xs);padding:var(--space-1) var(--space-2);background:var(--bg-tertiary);border:1px solid var(--border-subtle)"/>
            </div>
            
            <div style="display: flex; gap: var(--space-2); align-items: center; justify-content:space-between; flex-wrap:wrap; margin-top:var(--space-2)">
              <div style="display:flex; gap:var(--space-2); align-items:center; overflow-x:auto; padding-bottom:2px">
                <span style="font-size: 10px; color: var(--text-secondary); text-transform:uppercase; font-weight:700">Pillar:</span>
                <button class="btn btn-secondary pillar-pill active" data-pillar="creative" style="padding: var(--space-1) var(--space-3); font-size: 11px; border-radius: var(--radius-full); border: 1px solid var(--accent-primary);">
                  🎨 Creative
                </button>
                <button class="btn btn-secondary pillar-pill" data-pillar="experiential" style="padding: var(--space-1) var(--space-3); font-size: 11px; border-radius: var(--radius-full); border: 1px solid transparent;">
                  🌿 Experiential
                </button>
                <button class="btn btn-secondary pillar-pill" data-pillar="attitudinal" style="padding: var(--space-1) var(--space-3); font-size: 11px; border-radius: var(--radius-full); border: 1px solid transparent;">
                  🏔️ Attitudinal
                </button>
              </div>
              <button class="btn btn-primary" id="add-demand-btn" style="padding: var(--space-2) var(--space-4); font-size:var(--text-xs); font-weight: 600;">
                + Add Demand
              </button>
            </div>
          </div>
        </div>
        ` : `<div style="padding:var(--space-3);text-align:center;color:var(--text-tertiary);font-size:var(--text-sm);margin-bottom:var(--space-4)">You are viewing history. Cannot add new demands here.</div>`}

        <!-- The 3 Pillars Columns -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: var(--space-4);">
          
          <!-- Creative Column -->
          <div class="pillar-column pillar-col-creative" style="display: flex; flex-direction: column;">
            <div style="padding: var(--space-3); border-top: 3px solid var(--accent-primary); background: hsla(265, 85%, 65%, 0.03); margin-bottom: var(--space-3); border-radius:var(--radius-md);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3 style="font-size: var(--text-sm); font-weight: 600; color: var(--text-primary);">🎨 Creative</h3>
                <span class="sidebar-badge" style="background:var(--accent-primary-dim); color:var(--accent-primary); font-size:10px;">${creativeStats.pct}%</span>
              </div>
            </div>
            <div class="demands-list-container" id="demands-creative-list">
              ${creativeDemands.map(d => renderDemandCard(d, 'var(--accent-primary)')).join('')}
              ${creativeDemands.length === 0 ? `<div style="text-align: center; color: var(--text-tertiary); font-size: var(--text-xs); padding:var(--space-4);">No active creative demands.</div>` : ''}
            </div>
          </div>

          <!-- Experiential Column -->
          <div class="pillar-column pillar-col-experiential" style="display: flex; flex-direction: column;">
            <div style="padding: var(--space-3); border-top: 3px solid var(--accent-success); background: hsla(145, 80%, 50%, 0.03); margin-bottom: var(--space-3); border-radius:var(--radius-md);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3 style="font-size: var(--text-sm); font-weight: 600; color: var(--text-primary);">🌿 Experiential</h3>
                <span class="sidebar-badge" style="background:var(--accent-success-dim); color:var(--accent-success); font-size:10px;">${experientialStats.pct}%</span>
              </div>
            </div>
            <div class="demands-list-container" id="demands-experiential-list">
              ${experientialDemands.map(d => renderDemandCard(d, 'var(--accent-success)')).join('')}
              ${experientialDemands.length === 0 ? `<div style="text-align: center; color: var(--text-tertiary); font-size: var(--text-xs); padding:var(--space-4);">No active experiential demands.</div>` : ''}
            </div>
          </div>

          <!-- Attitudinal Column -->
          <div class="pillar-column pillar-col-attitudinal" style="display: flex; flex-direction: column;">
            <div style="padding: var(--space-3); border-top: 3px solid var(--accent-warning); background: hsla(35, 90%, 55%, 0.03); margin-bottom: var(--space-3); border-radius:var(--radius-md);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3 style="font-size: var(--text-sm); font-weight: 600; color: var(--text-primary);">🏔️ Attitudinal</h3>
                <span class="sidebar-badge" style="background:var(--accent-warning-dim); color:var(--accent-warning); font-size:10px;">${attitudinalStats.pct}%</span>
              </div>
            </div>
            <div class="demands-list-container" id="demands-attitudinal-list">
              ${attitudinalDemands.map(d => renderDemandCard(d, 'var(--accent-warning)')).join('')}
              ${attitudinalDemands.length === 0 ? `<div style="text-align: center; color: var(--text-tertiary); font-size: var(--text-xs); padding:var(--space-4);">No active attitudinal demands.</div>` : ''}
            </div>
          </div>
        </div>
      </div>

      <!-- ══════════════════════════════════════ -->
      <!-- BRAIN DUMP: Quick offload -->
      <!-- ══════════════════════════════════════ -->
      <div class="glass-card" style="margin-bottom:var(--space-4)${isInitialRender ? ';animation:slideUp .3s ease 160ms both' : ''}">
        <h2 style="font-size:var(--text-sm);font-weight:700;margin-bottom:var(--space-3);display:flex;align-items:center;gap:var(--space-2)">🧠 Brain Dump</h2>
        <div style="display:flex;gap:var(--space-2);margin-bottom:var(--space-3)">
          <input class="input" id="db-brain-input" placeholder="Dump a thought, distraction, or idea..." style="flex:1;font-size:var(--text-sm);padding:var(--space-2) var(--space-3);background:var(--bg-secondary);border:1px solid var(--border-subtle)" value="${(store.state.drafts && store.state.drafts.dashboardBrain) ? store.state.drafts.dashboardBrain.replace(/"/g, '&quot;') : ''}"/>
          <button class="btn btn-primary" id="db-brain-btn" style="font-size:var(--text-xs);padding:var(--space-2) var(--space-3)">Offload</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:var(--space-2)" id="db-brain-list">
          ${secondBrain.length > 0 ? secondBrain.slice(0,5).map(t => {
            const ic = {idea:'💡',question:'❓',distraction:'⚠️',note:'📝'};
            return `
              <div style="display:flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);background:var(--bg-secondary);border-radius:var(--radius-sm);font-size:var(--text-xs);color:var(--text-secondary)">
                <span>${ic[t.category]||'📝'}</span>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.text}</span>
                <button class="btn btn-icon btn-ghost db-brain-archive" data-id="${t.id}" style="width:18px;height:18px;padding:0;color:var(--text-tertiary)" title="Done">${icons.check}</button>
              </div>`;
          }).join('') : '<div style="text-align:center;padding:var(--space-2);color:var(--text-tertiary);font-size:var(--text-xs)">💆 Mind is clear.</div>'}
        </div>
      </div>

      <!-- ══════════════════════════════════════ -->
      <!-- QUICK NOTES -->
      <!-- ══════════════════════════════════════ -->
      <div class="glass-card" style="margin-bottom:var(--space-4)${isInitialRender ? ';animation:slideUp .3s ease 180ms both' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-3)">
          <h2 style="font-size:var(--text-sm);font-weight:700;display:flex;align-items:center;gap:var(--space-2)">📝 Quick Notes</h2>
          <button class="btn btn-ghost" id="db-add-note-btn" style="font-size:var(--text-xs)">+ Add Note</button>
        </div>
        
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(240px, 1fr));gap:var(--space-3)">
          ${quickNotes.map(note => `
            <div style="background:var(--bg-secondary);border:1px solid var(--border-subtle);border-radius:var(--radius-md);display:flex;flex-direction:column;overflow:hidden">
              <div style="display:flex;align-items:center;justify-content:space-between;background:var(--bg-tertiary);padding:var(--space-1) var(--space-2);border-bottom:1px solid var(--border-subtle)">
                <input class="input db-note-title" data-id="${note.id}" value="${note.title}" style="flex:1;background:transparent;border:none;font-size:var(--text-xs);font-weight:600;color:var(--text-primary);padding:2px" />
                <button class="btn btn-icon btn-ghost db-note-del" data-id="${note.id}" style="width:20px;height:20px;padding:0;color:var(--text-tertiary)" title="Delete Note">${icons.trash}</button>
              </div>
              <textarea class="input db-note-text" data-id="${note.id}" style="flex:1;background:transparent;border:none;resize:none;min-height:120px;padding:var(--space-2);font-size:var(--text-xs);color:var(--text-secondary);line-height:1.5" placeholder="Type your note here... Autosaves automatically.">${note.text}</textarea>
            </div>
          `).join('')}
        </div>
        ${quickNotes.length === 0 ? '<div style="text-align:center;padding:var(--space-3);color:var(--text-tertiary);font-size:var(--text-xs)">No notes yet. Click + Add Note to start.</div>' : ''}
      </div>

      <!-- ══════════════════════════════════════ -->
      <!-- QUOTE -->
      <!-- ══════════════════════════════════════ -->
      <div class="glass-card" style="text-align:center;position:relative;padding:var(--space-5)${isInitialRender ? ';animation:slideUp .3s ease 240ms both' : ''}">
        <button class="btn btn-icon btn-ghost" id="quote-prev" style="position:absolute;left:var(--space-2);top:50%;transform:translateY(-50%);width:28px;height:28px">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div id="quote-content" style="transition:opacity .2s ease">
          <div style="font-size:var(--text-base);font-style:italic;color:var(--text-secondary);line-height:1.6;max-width:500px;margin:0 auto">"${quote.text}"</div>
          <div style="margin-top:var(--space-2);font-size:var(--text-xs);color:var(--text-tertiary)">— ${quote.author}</div>
        </div>
        <button class="btn btn-icon btn-ghost" id="quote-next" style="position:absolute;right:var(--space-2);top:50%;transform:translateY(-50%);width:28px;height:28px">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>

    </div>
  `;
}

function renderTaskGroup(label, tasks, color) {
  if (tasks.length === 0) return '';
  return `
    <div style="margin-bottom:var(--space-3)">
      <div style="font-size:var(--text-xs);font-weight:600;color:var(--text-tertiary);margin-bottom:var(--space-1)">${label}</div>
      ${tasks.map(t => {
        const hasSubtasks = t.subtasks && t.subtasks.length > 0;
        return `
        <div style="background:var(--bg-secondary);border-radius:var(--radius-md);border-left:3px solid ${color};margin-bottom:4px;overflow:hidden;">
          <div style="display:flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);">
            <div class="checkbox db-task-chk ${t.progress>=100?'checked':''}" data-tid="${t.id}" style="width:16px;height:16px;min-width:16px;cursor:pointer">${t.progress>=100?icons.check:''}</div>
            ${t.pillar ? `<span style="font-size:12px;margin-right:4px;" title="Life Pillar: ${t.pillar}">${t.pillar === 'creative' ? '🎨' : t.pillar === 'experiential' ? '🌿' : '🏔️'}</span>` : ''}
            <span style="font-size:var(--text-sm);color:var(--text-primary);flex:1;${t.progress>=100?'text-decoration:line-through;opacity:.5':''}">${t.title}</span>
            <button class="btn btn-icon btn-ghost db-task-expand" data-tid="${t.id}" style="width:18px;height:18px;padding:0;color:var(--text-tertiary)" title="Subtasks">
              ${expandedTasks.has(t.id) ? 
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>' :
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>'}
            </button>
            <button class="btn btn-icon btn-ghost db-task-del" data-tid="${t.id}" style="width:18px;height:18px;padding:0;color:var(--text-tertiary)" title="Delete">${icons.trash}</button>
          </div>
          
          <div class="task-subtasks-container" id="subtasks-${t.id}" style="display:${expandedTasks.has(t.id) ? 'block' : 'none'}; padding: 0 var(--space-3) var(--space-2) 34px;">
            ${hasSubtasks ? t.subtasks.map(st => `
              <div style="display:flex;align-items:center;gap:var(--space-2);margin-bottom:4px">
                <div class="checkbox db-subtask-chk ${st.done?'checked':''}" data-tid="${t.id}" data-stid="${st.id}" style="width:12px;height:12px;min-width:12px;cursor:pointer">${st.done?icons.check:''}</div>
                <span style="font-size:var(--text-xs);color:var(--text-secondary);flex:1;${st.done?'text-decoration:line-through;opacity:.5':''}">${st.text}</span>
                <button class="btn btn-icon btn-ghost db-subtask-del" data-tid="${t.id}" data-stid="${st.id}" style="width:14px;height:14px;padding:0;color:var(--text-tertiary)">${icons.trash}</button>
              </div>
            `).join('') : ''}
            
            <div style="display:flex; gap:var(--space-2); align-items:center; margin-top:var(--space-1)">
              <input type="text" class="input db-add-subtask-input" data-tid="${t.id}" placeholder="Add micro-task..." style="font-size:var(--text-xs); padding:4px 8px; flex:1; background:var(--bg-primary); border:1px solid var(--border-subtle)" />
              <button class="btn btn-secondary btn-icon db-add-subtask-btn" data-tid="${t.id}" style="padding:4px;width:24px;height:24px;">${icons.plus}</button>
            </div>
            
            ${hasSubtasks ? `
            <div style="margin-top:var(--space-2);">
              <div class="rule-progress-bar" style="height:3px"><div class="rule-progress-fill" style="width: ${t.progress}%; background: ${color}"></div></div>
            </div>
            ` : ''}
          </div>
        </div>
      `;
      }).join('')}
    </div>
  `;
}

export function initDashboard() {
  if (autoSlideTimer) { clearInterval(autoSlideTimer); autoSlideTimer = null; }

  // ── Global Event Delegation ──
  const appContent = document.getElementById('app-content');
  if (appContent && !appContent.dataset.dashboardEventsBound) {
    appContent.dataset.dashboardEventsBound = "true";
    
    appContent.addEventListener('click', (e) => {
      if (e.target.closest('.db-date-prev')) {
        currentDateOffset--;
        refreshDashboard();
      }

      if (e.target.closest('.db-date-next')) {
        currentDateOffset++;
        refreshDashboard();
      }

      // Task Checkbox Toggle
      if (e.target.closest('.db-task-chk')) {
        const chk = e.target.closest('.db-task-chk');
        const id = chk.dataset.tid;
        const t = store.state.tasks.find(x => x.id === id);
        if (!t) return;
        const newProgress = t.progress >= 100 ? 0 : 100;
        if (t.subtasks && t.subtasks.length > 0) {
          t.subtasks.forEach(st => st.done = (newProgress === 100));
        }
        store.updateTask(id, { progress: newProgress });
        refreshDashboard();
      }
      
      // Task Delete
      if (e.target.closest('.db-task-del')) {
        const btn = e.target.closest('.db-task-del');
        store.deleteTask(btn.dataset.tid);
        showToast('Task removed', 'success');
        refreshDashboard();
      }

      // Task Expand
      if (e.target.closest('.db-task-expand')) {
        const btn = e.target.closest('.db-task-expand');
        const tid = btn.dataset.tid;
        if (expandedTasks.has(tid)) {
          expandedTasks.delete(tid);
        } else {
          expandedTasks.add(tid);
        }
        refreshDashboard();
      }

      // Subtask Checkbox Toggle
      if (e.target.closest('.db-subtask-chk')) {
        const chk = e.target.closest('.db-subtask-chk');
        store.toggleSubtask(chk.dataset.tid, chk.dataset.stid);
        refreshDashboard();
      }

      // Subtask Delete
      if (e.target.closest('.db-subtask-del')) {
        const btn = e.target.closest('.db-subtask-del');
        store.deleteSubtask(btn.dataset.tid, btn.dataset.stid);
        refreshDashboard();
      }

      // Add Subtask
      if (e.target.closest('.db-add-subtask-btn')) {
        const btn = e.target.closest('.db-add-subtask-btn');
        const tid = btn.dataset.tid;
        const input = document.querySelector(`.db-add-subtask-input[data-tid="${tid}"]`);
        if (input && input.value.trim()) {
          store.addSubtask(tid, input.value.trim());
          refreshDashboard();
        }
      }

      // Move quadrant quick dots
      if (e.target.closest('.task-quick-quad-dot')) {
        const dot = e.target.closest('.task-quick-quad-dot');
        const tid = dot.dataset.tid;
        const targetQ = dot.dataset.targetQ;
        const card = dot.closest('.life-demand-card');
        if (card) {
          card.style.animation = 'slideOutLeft 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards';
          setTimeout(() => {
            store.updateTask(tid, { quadrant: targetQ });
            refreshDashboard();
          }, 200);
        } else {
          store.updateTask(tid, { quadrant: targetQ });
          refreshDashboard();
        }
      }
    });

    // Highlighting columns based on performance ring hover
    appContent.addEventListener('mouseover', (e) => {
      const card = e.target.closest('.pillar-perf-card');
      if (card) {
        const pillar = card.dataset.pillarLink;
        const col = document.querySelector(`.pillar-col-${pillar}`);
        if (col) {
          col.classList.add(`highlight-${pillar}`);
        }
      }
    });

    appContent.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.pillar-perf-card');
      if (card) {
        const pillar = card.dataset.pillarLink;
        const col = document.querySelector(`.pillar-col-${pillar}`);
        if (col) {
          col.classList.remove(`highlight-${pillar}`);
        }
      }
    });

    appContent.addEventListener('keypress', (e) => {
      if (e.target.classList.contains('db-add-subtask-input') && e.key === 'Enter') {
        e.preventDefault();
        const tid = e.target.dataset.tid;
        if (e.target.value.trim()) {
          store.addSubtask(tid, e.target.value.trim());
          refreshDashboard();
        }
      }
    });
  }

  // ── Brain dump ──
  const brainInput = document.getElementById('db-brain-input');
  const brainBtn = document.getElementById('db-brain-btn');
  const offload = () => {
    const text = brainInput?.value.trim();
    if (!text) return showToast('Type something first', 'error');
    store.addBrainDump({ text, category: 'note' });
    if (brainInput) brainInput.value = '';
    store.updateDraft('dashboardBrain', '');
    showToast('Offloaded ✓', 'success');
    refreshDashboard();
  };
  brainBtn?.addEventListener('click', offload);
  brainInput?.addEventListener('keypress', e => { if (e.key === 'Enter') { e.preventDefault(); offload(); } });
  brainInput?.addEventListener('input', e => {
    store.updateDraft('dashboardBrain', e.target.value);
  });

  document.querySelectorAll('.db-brain-archive').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      store.updateBrainDump(btn.dataset.id, { processed: true });
      showToast('Cleared ✓', 'success');
      refreshDashboard();
    });
  });

  // ── Quick Notes ──
  document.getElementById('db-add-note-btn')?.addEventListener('click', () => {
    store.addQuickNote();
    refreshDashboard();
  });
  
  document.querySelectorAll('.db-note-del').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      store.deleteQuickNote(btn.dataset.id);
      refreshDashboard();
    });
  });

  document.querySelectorAll('.db-note-title').forEach(inp => {
    const saveTitle = () => store.updateQuickNote(inp.dataset.id, { title: inp.value.trim() });
    inp.addEventListener('change', saveTitle);
    inp.addEventListener('blur', saveTitle);
    inp.addEventListener('keypress', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  });

  document.querySelectorAll('.db-note-text').forEach(txt => {
    // Autosave on input (debounced)
    let debounceTimer;
    txt.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        store.updateQuickNote(txt.dataset.id, { text: txt.value });
      }, 500);
    });
    // Autosave on blur (immediate)
    txt.addEventListener('blur', () => {
      store.updateQuickNote(txt.dataset.id, { text: txt.value });
    });
  });

  // ── Add Demand / Task Full Logic ──
  const demandToggleTime = document.getElementById('new-demand-time-toggle');
  const demandTimeInputs = document.getElementById('new-demand-time-inputs');
  if (demandToggleTime) {
    demandToggleTime.addEventListener('change', (e) => {
      demandTimeInputs.style.display = e.target.checked ? 'flex' : 'none';
    });
  }

  let selectedPillar = 'creative';
  document.querySelectorAll('.pillar-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.pillar-pill').forEach(p => { p.classList.remove('active'); p.style.borderColor = 'transparent'; });
      pill.classList.add('active');
      selectedPillar = pill.dataset.pillar;
      pill.style.borderColor = selectedPillar === 'creative' ? 'var(--accent-primary)' : selectedPillar === 'experiential' ? 'var(--accent-success)' : 'var(--accent-warning)';
    });
  });

  const addDemandBtn = document.getElementById('add-demand-btn');
  const demandTitleInput = document.getElementById('new-demand-title');
  const demandDescInput = document.getElementById('new-demand-desc');
  
  demandTitleInput?.addEventListener('input', e => store.updateDraft('demandTitle', e.target.value));
  demandDescInput?.addEventListener('input', e => store.updateDraft('demandDesc', e.target.value));

  const addDemandTask = () => {
    const title = demandTitleInput?.value.trim();
    if (!title) return showToast('Please capture what life is asking of you', 'error');

    const descriptionText = document.getElementById('new-demand-desc')?.value.trim();
    
    const quadrant = document.getElementById('new-demand-quadrant')?.value || 'q2';
    const isRuleOfThree = document.getElementById('new-demand-r3')?.checked || false;
    
    const todayStr = getToday();
    const viewDateObj = new Date();
    viewDateObj.setDate(viewDateObj.getDate() + currentDateOffset);
    const viewDateStr = getLocalDateString(viewDateObj);

    // Check if Rule of 3 is full
    if (isRuleOfThree) {
      const currentR3Count = store.state.tasks.filter(t => {
        if (!t.isRuleOfThree) return false;
        if (currentDateOffset === 0) return !t.targetDate || t.targetDate <= todayStr;
        return t.targetDate === viewDateStr;
      }).length;
      
      if (currentR3Count >= 3) {
        return showToast('You already have 3 Rule of 3 outcomes set for this date!', 'warning');
      }
    }

    let timeBlock = null;
    if (demandToggleTime?.checked) {
      const s = document.getElementById('new-demand-start')?.value || '09:00';
      const e = document.getElementById('new-demand-end')?.value || '10:00';
      const [sh, sm] = s.split(':').map(Number);
      const [eh, em] = e.split(':').map(Number);
      const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];
      timeBlock = {
        startHour: sh, startMinute: sm,
        endHour: eh, endMinute: em,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
    }

    const subtasks = descriptionText 
      ? descriptionText.split('\n').map(line => line.trim()).filter(line => line).map(text => ({ id: crypto.randomUUID(), text, done: false }))
      : [];

    store.addTask({ title, pillar: selectedPillar, quadrant, isRuleOfThree, timeBlock, subtasks, targetDate: viewDateStr });
    
    if (demandTitleInput) demandTitleInput.value = '';
    if (document.getElementById('new-demand-desc')) document.getElementById('new-demand-desc').value = '';
    if (document.getElementById('new-demand-r3')) document.getElementById('new-demand-r3').checked = false;
    if (demandToggleTime) { demandToggleTime.checked = false; demandTimeInputs.style.display = 'none'; }
    
    showToast('Life Demand recorded', 'success');
    refreshDashboard();
  };

  addDemandBtn?.addEventListener('click', addDemandTask);
  demandTitleInput?.addEventListener('keypress', e => { if (e.key === 'Enter') { e.preventDefault(); addDemandTask(); } });

  // ── Copy / Paste Routine ──
  document.getElementById('db-copy-routine-btn')?.addEventListener('click', () => {
    const todayStr = getToday();
    const viewDateObj = new Date();
    viewDateObj.setDate(viewDateObj.getDate() + currentDateOffset);
    const viewDateStr = getLocalDateString(viewDateObj);
    
    let rawTasks = [];
    if (currentDateOffset < 0) {
      const history = store.state.taskHistory || [];
      rawTasks = history.filter(t => t.completedAt && t.completedAt.split('T')[0] === viewDateStr);
    } else if (currentDateOffset === 0) {
      rawTasks = (store.state.tasks || []).filter(t => !t.targetDate || t.targetDate <= todayStr);
    } else {
      rawTasks = (store.state.tasks || []).filter(t => t.targetDate === viewDateStr);
    }

    if (rawTasks.length === 0) {
      return showToast('No demands to copy on this date.', 'warning');
    }

    store.copyRoutine(rawTasks);
    showToast(`Copied ${rawTasks.length} demands to clipboard.`, 'success');
    refreshDashboard(); // To enable the paste button
  });

  document.getElementById('db-paste-routine-btn')?.addEventListener('click', () => {
    if (currentDateOffset < 0) {
      return showToast('Cannot paste into historical dates.', 'error');
    }

    const overlay = document.createElement('div');
    overlay.style = `
      position:fixed;inset:0;background:rgba(10,10,15,0.9);backdrop-filter:blur(8px);
      z-index:99999;display:flex;align-items:center;justify-content:center;
      animation:fadeIn 0.2s ease forwards;
    `;
    overlay.innerHTML = `
      <div style="background:var(--bg-secondary);border:1px solid var(--border-subtle);border-radius:var(--radius-xl);padding:var(--space-6);max-width:400px;width:90%;box-shadow:0 20px 50px rgba(0,0,0,0.6);">
        <h2 style="font-size:var(--text-xl);font-weight:700;color:var(--text-primary);margin-bottom:var(--space-2);text-align:center;">📋 Paste Routine</h2>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-6);text-align:center;line-height:1.5;">How would you like to paste the <strong>${store.state.clipboardTasks.length}</strong> copied tasks?</p>
        
        <div style="display:flex;flex-direction:column;gap:var(--space-3)">
          <button class="btn btn-primary" id="paste-merge-btn" style="padding:var(--space-3);justify-content:flex-start">
            <div style="text-align:left">
              <div style="font-weight:600">Merge Tasks</div>
              <div style="font-size:10px;opacity:0.8;font-weight:400">Add missing tasks, skip duplicates based on title.</div>
            </div>
          </button>
          <button class="btn btn-secondary" id="paste-replace-btn" style="padding:var(--space-3);justify-content:flex-start;border-color:var(--accent-danger);color:var(--accent-danger)">
            <div style="text-align:left">
              <div style="font-weight:600">Replace Entire Day</div>
              <div style="font-size:10px;opacity:0.8;font-weight:400">Delete all existing active tasks for this date, then paste.</div>
            </div>
          </button>
          <button class="btn btn-ghost" id="paste-cancel-btn" style="margin-top:var(--space-2)">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const closeOverlay = () => {
      overlay.style.animation = 'fadeIn 0.2s ease reverse forwards';
      setTimeout(() => overlay.remove(), 200);
    };

    overlay.querySelector('#paste-cancel-btn').addEventListener('click', closeOverlay);
    
    const viewDateObj = new Date();
    viewDateObj.setDate(viewDateObj.getDate() + currentDateOffset);
    const viewDateStr = getLocalDateString(viewDateObj);

    overlay.querySelector('#paste-merge-btn').addEventListener('click', () => {
      store.pasteRoutine(viewDateStr, 'merge');
      showToast('Routine merged successfully.', 'success');
      closeOverlay();
      refreshDashboard();
    });

    overlay.querySelector('#paste-replace-btn').addEventListener('click', () => {
      store.pasteRoutine(viewDateStr, 'replace');
      showToast('Routine replaced successfully.', 'success');
      closeOverlay();
      refreshDashboard();
    });
  });

  // ── Quote slider ──
  const allQuotes = [...quotes, ...(store.state.customQuotes || [])];
  const prevBtn = document.getElementById('quote-prev');
  const nextBtn = document.getElementById('quote-next');
  const contentEl = document.getElementById('quote-content');
  if (prevBtn && nextBtn && contentEl) {
    const updateQ = () => {
      contentEl.style.opacity = '0';
      setTimeout(() => {
        const q = allQuotes[currentQuoteIndex];
        contentEl.innerHTML = `<div style="font-size:var(--text-base);font-style:italic;color:var(--text-secondary);line-height:1.6;max-width:500px;margin:0 auto">"${q.text}"</div><div style="margin-top:var(--space-2);font-size:var(--text-xs);color:var(--text-tertiary)">— ${q.author}</div>`;
        contentEl.style.opacity = '1';
      }, 200);
    };
    const startSlide = () => { if (autoSlideTimer) clearInterval(autoSlideTimer); autoSlideTimer = setInterval(() => { currentQuoteIndex = (currentQuoteIndex+1)%allQuotes.length; updateQ(); }, 6000); };
    prevBtn.addEventListener('click', () => { currentQuoteIndex = currentQuoteIndex-1<0 ? allQuotes.length-1 : currentQuoteIndex-1; updateQ(); startSlide(); });
    nextBtn.addEventListener('click', () => { currentQuoteIndex = (currentQuoteIndex+1)%allQuotes.length; updateQ(); startSlide(); });
    startSlide();
  }
}

function refreshDashboard() {
  const c = document.getElementById('app-content');
  if (c) { 
    // Save active element and selection to prevent focus loss during full re-render
    const activeEl = document.activeElement;
    const activeId = activeEl ? (activeEl.id || activeEl.dataset.id) : null;
    const isNote = activeEl && activeEl.classList.contains('db-note-text');
    const selStart = activeEl ? activeEl.selectionStart : null;
    const selEnd = activeEl ? activeEl.selectionEnd : null;

    c.innerHTML = renderDashboard(false); 
    initDashboard(); 

    // Restore focus
    if (activeId) {
      let el = null;
      if (activeEl.id) el = document.getElementById(activeId);
      else if (isNote) el = document.querySelector(`.db-note-text[data-id="${activeId}"]`);
      else el = document.querySelector(`[data-id="${activeId}"]`);
      
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try { el.setSelectionRange(selStart, selEnd); } catch(e){}
        }
      }
    }
  }
}
