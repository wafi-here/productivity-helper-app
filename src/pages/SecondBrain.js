// ============================================
// ZENITH — Second Brain (Cognitive Offloader)
// ============================================

import store from '../store.js';
import { icons, showToast, showModal } from '../utils.js';

export function renderSecondBrain() {
  const thoughts = store.state.secondBrain || [];
  const activeThoughts = thoughts.filter(t => !t.processed);
  const processedThoughts = thoughts.filter(t => t.processed);
  
  // Category colors and icons
  const categories = {
    idea: { label: 'Idea', color: 'var(--accent-primary)', icon: '💡', bg: 'rgba(124, 77, 255, 0.08)' },
    question: { label: 'Question', color: 'var(--accent-success)', icon: '❓', bg: 'rgba(0, 230, 118, 0.08)' },
    distraction: { label: 'Distraction', color: 'var(--accent-danger)', icon: '⚠️', bg: 'rgba(255, 23, 68, 0.08)' },
    note: { label: 'Quick Note', color: 'var(--accent-warning)', icon: '📝', bg: 'rgba(255, 145, 0, 0.08)' },
  };

  return `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-title">Second Brain</h1>
        <p class="page-subtitle">Your mind is for having ideas, not holding them. Dump distractions, questions, and off-topic thoughts immediately to protect your working memory.</p>
      </div>
      
      <!-- Quick Cognitive Offloader Form -->
      <div class="card" style="margin-bottom: var(--space-8); animation: slideUp 0.3s ease 0ms both;">
        <h3 style="margin-bottom: var(--space-4); display: flex; align-items: center; gap: 8px;">
          ${icons.brain} Cognitive Offloader
        </h3>
        <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-5);">
          Got a random idea, a sudden question, or a distraction that's off-topic from your current task? Dump it here to clear your mental bandwidth.
        </p>
        
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          <div>
            <textarea class="input" id="new-thought-text" placeholder="What is distracting or occupying your mind right now?" style="width: 100%; min-height: 80px; padding: var(--space-3); border-radius: var(--radius-md); font-family: inherit; font-size: var(--text-sm); resize: vertical;">${(store.state.drafts && store.state.drafts.secondBrain) ? store.state.drafts.secondBrain : ''}</textarea>
          </div>
          
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-4);">
            <!-- Category Selectors -->
            <div style="display: flex; gap: var(--space-2);" id="category-selector-group">
              <button class="btn btn-secondary category-select-btn active" data-category="note" style="border-color: var(--accent-warning); color: var(--accent-warning); display: flex; align-items: center; gap: 6px;">
                <span>📝</span> Quick Note
              </button>
              <button class="btn btn-secondary category-select-btn" data-category="idea" style="border-color: transparent; display: flex; align-items: center; gap: 6px;">
                <span>💡</span> Idea
              </button>
              <button class="btn btn-secondary category-select-btn" data-category="question" style="border-color: transparent; display: flex; align-items: center; gap: 6px;">
                <span>❓</span> Question
              </button>
              <button class="btn btn-secondary category-select-btn" data-category="distraction" style="border-color: transparent; display: flex; align-items: center; gap: 6px;">
                <span>⚠️</span> Distraction
              </button>
            </div>
            
            <button class="btn btn-primary" id="offload-thought-btn" style="min-width: 140px;">
              ${icons.zap} Offload Mind
            </button>
          </div>
        </div>
      </div>
      
      <!-- Unresolved Inbox -->
      <div style="animation: slideUp 0.3s ease 100ms both;">
        <h3 style="margin-bottom: var(--space-4);">Inbox (${activeThoughts.length})</h3>
        
        <div style="display: flex; flex-direction: column; gap: var(--space-4);" id="inbox-thoughts-list">
          ${activeThoughts.length > 0 ? activeThoughts.map(t => {
            const cat = categories[t.category] || categories.note;
            return `
              <div class="card thought-card" style="border-left: 4px solid ${cat.color}; padding: var(--space-4); animation: slideUp 0.2s ease forwards;" data-id="${t.id}">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-4);">
                  <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: var(--space-2); margin-bottom: var(--space-2);">
                      <span class="badge" style="background: ${cat.bg}; color: ${cat.color}; border: 1px solid ${cat.color}22; font-size: 10px; padding: 2px 6px;">
                        ${cat.icon} ${cat.label}
                      </span>
                      <span style="font-size: var(--text-xs); color: var(--text-tertiary);">
                        ${new Date(t.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </div>
                    
                    <div class="thought-display-text" style="font-size: var(--text-base); font-weight: 500; color: var(--text-primary); line-height: 1.5; margin-bottom: var(--space-2); white-space: pre-wrap;">${t.text}</div>
                    
                    ${t.details ? `
                      <div class="thought-details-box" style="margin-top: var(--space-3); padding: var(--space-3); border-radius: var(--radius-sm); background: var(--bg-secondary); border: 1px solid var(--border-subtle); font-size: var(--text-sm); color: var(--text-secondary);">
                        <strong style="color: var(--text-primary); display: block; font-size: var(--text-xs); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">Elaborations & Answers:</strong>
                        <div class="thought-details-text" style="white-space: pre-wrap;">${t.details}</div>
                      </div>
                    ` : ''}
                  </div>
                  
                  <!-- Action Toolbar -->
                  <div style="display: flex; gap: var(--space-1); margin-top: -4px;">
                    <button class="btn btn-icon btn-ghost elaborate-thought-btn" data-id="${t.id}" title="Elaborate or Answer" style="color: var(--text-secondary); padding: var(--space-1);">
                      ${icons.edit}
                    </button>
                    <button class="btn btn-icon btn-ghost convert-thought-btn" data-id="${t.id}" title="Convert to Task" style="color: var(--accent-success); padding: var(--space-1);">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                    </button>
                    <button class="btn btn-icon btn-ghost archive-thought-btn" data-id="${t.id}" title="Archive / Clear" style="color: var(--accent-primary); padding: var(--space-1);">
                      ${icons.check}
                    </button>
                    <button class="btn btn-icon btn-ghost delete-thought-btn" data-id="${t.id}" title="Delete permanently" style="color: var(--accent-danger); padding: var(--space-1);">
                      ${icons.close}
                    </button>
                  </div>
                </div>
              </div>
            `;
          }).join('') : `
            <div class="empty-state" style="padding: var(--space-8); text-align: center; border: 1px dashed var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-secondary);">
              <div style="font-size: 32px; margin-bottom: var(--space-2);">💆</div>
              <h4 style="color: var(--text-primary); margin-bottom: 4px;">Mental Bandwidth Clear</h4>
              <p style="font-size: var(--text-sm); color: var(--text-secondary); max-width: 320px; margin: 0 auto;">No offloaded thoughts in your inbox. Your working memory is clear to focus on the task at hand.</p>
            </div>
          `}
        </div>
      </div>
      
      <!-- Pinned / Archive section -->
      ${processedThoughts.length > 0 ? `
        <div style="margin-top: var(--space-8); animation: slideUp 0.3s ease 200ms both;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
            <h3 style="color: var(--text-secondary);">Processed Archive (${processedThoughts.length})</h3>
            <button class="btn btn-secondary btn-sm" id="clear-archive-btn" style="color: var(--accent-danger); border-color: transparent;">Clear Archive</button>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            ${processedThoughts.slice().reverse().slice(0, 10).map(t => {
              const cat = categories[t.category] || categories.note;
              return `
                <div class="card" style="padding: var(--space-3); background: var(--bg-secondary); border-left: 3px solid ${cat.color}77; display: flex; justify-content: space-between; align-items: center; opacity: 0.6; transition: opacity 0.2s ease;" onmouseover="this.style.opacity=1" onmouseout="this.style.opacity=0.6">
                  <div style="display: flex; align-items: center; gap: var(--space-3); flex: 1;">
                    <span style="font-size: var(--text-xs); color: var(--text-tertiary); min-width: 60px;">
                      ${cat.icon} ${cat.label}
                    </span>
                    <span style="font-size: var(--text-sm); color: var(--text-secondary); text-decoration: line-through; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 500px;">
                      ${t.text}
                    </span>
                  </div>
                  <div style="display: flex; align-items: center; gap: var(--space-3);">
                    <span style="font-size: 10px; color: var(--text-tertiary)">Processed</span>
                    <button class="btn btn-icon btn-ghost restore-thought-btn" data-id="${t.id}" title="Restore to Inbox" style="color: var(--text-secondary); padding: 4px;">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 2v6h6M21.5 22v-6h-6"/><path d="M22 11.5A10 10 0 0 0 5.67 8.3L2.5 11.5m19 1l-3.17 3.2A10 10 0 0 1 2 12.5"/></svg>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

export function initSecondBrain() {
  let selectedCategory = 'note';
  const categorySelector = document.getElementById('category-selector-group');
  
  if (categorySelector) {
    categorySelector.querySelectorAll('.category-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Clear active borders
        categorySelector.querySelectorAll('.category-select-btn').forEach(b => {
          b.classList.remove('active');
          b.style.borderColor = 'transparent';
        });
        
        btn.classList.add('active');
        selectedCategory = btn.dataset.category;
        
        // Dynamic border highlighting for each type
        const colors = {
          idea: 'var(--accent-primary)',
          question: 'var(--accent-success)',
          distraction: 'var(--accent-danger)',
          note: 'var(--accent-warning)',
        };
        btn.style.borderColor = colors[selectedCategory];
      });
    });
  }
  
  // Submit offload
  const offloadBtn = document.getElementById('offload-thought-btn');
  const thoughtInput = document.getElementById('new-thought-text');
  
  if (offloadBtn && thoughtInput) {
    const handleOffloadSubmit = () => {
      const text = thoughtInput.value.trim();
      if (!text) return showToast('Please write a thought to offload', 'error');
      
      store.addBrainDump({
        text,
        category: selectedCategory,
      });
      
      thoughtInput.value = '';
      store.updateDraft('secondBrain', '');
      showToast('Offloaded successfully! Working memory cleared.', 'success');
      
      // Fast re-render
      refreshSecondBrain();
    };
    
    offloadBtn.addEventListener('click', handleOffloadSubmit);
    thoughtInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleOffloadSubmit();
      }
    });
    thoughtInput.addEventListener('input', (e) => {
      store.updateDraft('secondBrain', e.target.value);
    });
  }
  
  // Elaborate or Answer
  document.querySelectorAll('.elaborate-thought-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = btn.dataset.id;
      const thought = (store.state.secondBrain || []).find(t => t.id === id);
      if (!thought) return;
      
      showModal({
        title: 'Elaborate or Answer',
        content: `
          <div>
            <div style="font-size: var(--text-sm); font-style: italic; color: var(--text-secondary); margin-bottom: var(--space-4); padding: var(--space-3); border-radius: var(--radius-sm); background: var(--bg-secondary); border-left: 3px solid var(--border-subtle);">
              "${thought.text}"
            </div>
            <label class="label">Answers, notes, or research findings:</label>
            <textarea class="input" id="elaborate-input" placeholder="Jot down your solution, answer, or thoughts here..." style="width: 100%; min-height: 120px; font-family: inherit; font-size: var(--text-sm);"></textarea>
          </div>
        `,
        confirmText: 'Save Details',
        onConfirm: (modal) => {
          const detailsText = modal.querySelector('#elaborate-input').value.trim();
          if (!detailsText) return showToast('Please enter elaboration text', 'warning');
          
          store.updateBrainDump(id, { details: detailsText });
          showToast('Elaboration recorded!', 'success');
          
          // Re-render
          refreshSecondBrain();
        },
      });
      
      // Prefill details if existing
      const textarea = document.getElementById('elaborate-input');
      if (textarea && thought.details) textarea.value = thought.details;
    });
  });
  
  // Convert to Task in Eisenhower Matrix
  document.querySelectorAll('.convert-thought-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = btn.dataset.id;
      const thought = (store.state.secondBrain || []).find(t => t.id === id);
      if (!thought) return;
      
      showModal({
        title: 'Convert to Eisenhower Task',
        content: `
          <div>
            <div style="font-size: var(--text-sm); font-style: italic; color: var(--text-secondary); margin-bottom: var(--space-4); padding: var(--space-3); border-radius: var(--radius-sm); background: var(--bg-secondary); border-left: 3px solid var(--border-subtle);">
              "${thought.text}"
            </div>
            <label class="label">Select Quadrant:</label>
            <select class="input" id="task-quadrant-select" style="width: 100%; padding: var(--space-2); margin-bottom: var(--space-4);">
              <option value="first">🔥 Urgent & Important (Do First)</option>
              <option value="second">📅 Not Urgent but Important (Schedule)</option>
              <option value="third">👥 Urgent but Not Important (Delegate)</option>
              <option value="fourth">🗑️ Not Urgent & Not Important (Eliminate)</option>
            </select>
          </div>
        `,
        confirmText: 'Convert',
        onConfirm: (modal) => {
          const quadrant = modal.querySelector('#task-quadrant-select').value;
          
          // Map quadrant values from UI (first, second, third, fourth) to store values (q1, q2, q3, q4)
          const quadrantMap = {
            first: 'q1',
            second: 'q2',
            third: 'q3',
            fourth: 'q4'
          };
          const mappedQuadrant = quadrantMap[quadrant] || 'q2';
          
          // Add to tasks via standard reactive store API
          store.addTask({
            title: thought.text,
            quadrant: mappedQuadrant,
            pillar: 'creative',
            subtasks: []
          });
          
          // Mark thought as processed
          store.updateBrainDump(id, { processed: true, processedAt: new Date().toISOString() });
          
          showToast('Converted to Eisenhower Task!', 'success');
          
          refreshSecondBrain();
        },
      });
    });
  });
  
  // Archive thought
  document.querySelectorAll('.archive-thought-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      store.updateBrainDump(id, { processed: true, processedAt: new Date().toISOString() });
      showToast('Moved to Processed Archive', 'success');
      
      refreshSecondBrain();
    });
  });
  
  // Restore thought
  document.querySelectorAll('.restore-thought-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      store.updateBrainDump(id, { processed: false, processedAt: null });
      showToast('Restored to inbox', 'info');
      
      refreshSecondBrain();
    });
  });
  
  // Delete thought permanently
  document.querySelectorAll('.delete-thought-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      store.deleteBrainDump(id);
      showToast('Deleted permanently', 'info');
      
      refreshSecondBrain();
    });
  });
  
  // Clear archive
  document.getElementById('clear-archive-btn')?.addEventListener('click', () => {
    showModal({
      title: 'Clear Processed Archive',
      content: '<p style="text-align:center; color:var(--text-secondary);">Are you sure you want to permanently clear all items in your archive?</p>',
      confirmText: 'Clear Archive',
      onConfirm: () => {
        const thoughts = store.state.secondBrain || [];
        store.state.secondBrain = thoughts.filter(t => !t.processed);
        store._debounceSave();
        showToast('Archive cleared permanently', 'success');
        
        refreshSecondBrain();
      }
    });
  });
}

export function refreshSecondBrain() {
  const container = document.getElementById('app-content');
  if (container) {
    container.innerHTML = renderSecondBrain();
    initSecondBrain();
  }
}

