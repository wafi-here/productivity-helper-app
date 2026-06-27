// ============================================
// ZENITH — Settings Page
// ============================================

import store from '../store.js';
import { icons, showToast, showModal, getPeakHours } from '../utils.js';
import { invoke } from '@tauri-apps/api/core';

const chronotypes = [
  { id: 'early', icon: '🌅', name: 'Early Bird', peak: '6:00 AM - 10:00 AM', desc: 'Peak cognitive performance in early morning' },
  { id: 'normal', icon: '☀️', name: 'Normal', peak: '9:00 AM - 1:00 PM', desc: 'Standard peak 2-4 hours after waking' },
  { id: 'night', icon: '🌙', name: 'Night Owl', peak: '8:00 PM - 12:00 AM', desc: 'Peak creative output in late evening' },
];

export function renderSettings() {
  const settings = store.state.settings;
  
  return `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-title">Settings</h1>
        <p class="page-subtitle">Configure your productivity system. Align with your biology.</p>
      </div>
      
      <!-- Chronotype -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 0ms both">
        <div class="settings-section-title">Chronotype — Know Your Peak</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-5)">
          Identify your biological peak time. Do your most cognitively demanding work during this window.
        </p>
        <div class="chronotype-cards" id="chronotype-cards">
          ${chronotypes.map(c => `
            <div class="chronotype-card ${settings.chronotype === c.id ? 'selected' : ''}" data-chronotype="${c.id}">
              <div class="chronotype-icon">${c.icon}</div>
              <div class="chronotype-name">${c.name}</div>
              <div class="chronotype-peak">${c.peak}</div>
              <div style="font-size:var(--text-xs);color:var(--text-tertiary);margin-top:var(--space-2)">${c.desc}</div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <!-- Timer Settings -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 60ms both">
        <div class="settings-section-title">Focus Timer</div>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label">Default Timer Mode</div>
            <div class="settings-row-desc">90/20 Ultradian (recommended) or 25/5 Pomodoro</div>
          </div>
          <div class="select-wrapper" style="width:180px">
            <select class="select" id="setting-timer-mode">
              <option value="ultradian" ${settings.timerMode === 'ultradian' ? 'selected' : ''}>90/20 Ultradian</option>
              <option value="pomodoro" ${settings.timerMode === 'pomodoro' ? 'selected' : ''}>25/5 Pomodoro</option>
            </select>
          </div>
        </div>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label">Sound Notifications</div>
            <div class="settings-row-desc">Play a sound when timer completes</div>
          </div>
          <div class="toggle ${settings.soundEnabled !== false ? 'active' : ''}" id="setting-sound-toggle"></div>
        </div>
      </div>
      
      <!-- Breaktime Music Settings -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 80ms both">
        <div class="settings-section-title">Breaktime Music</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-4)">
          Play relaxing music automatically during break periods to maximize cognitive recovery.
        </p>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label">Play Music on Break</div>
            <div class="settings-row-desc">Automatically trigger music when break starts</div>
          </div>
          <div class="toggle ${settings.breaktimeMusicEnabled ? 'active' : ''}" id="setting-breaktime-music-toggle"></div>
        </div>
        
        <div id="breaktime-music-options" style="display: ${settings.breaktimeMusicEnabled ? 'block' : 'none'}; margin-top: var(--space-4); border-top: 1px solid var(--border-subtle); padding-top: var(--space-4);">
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Music Source</div>
              <div class="settings-row-desc">Choose where your music will be played from</div>
            </div>
            <div class="select-wrapper" style="width:180px">
              <select class="select" id="setting-breaktime-music-source">
                <option value="youtube_music" ${settings.breaktimeMusicSource === 'youtube_music' ? 'selected' : ''}>YouTube Music</option>
                <option value="media_player" ${settings.breaktimeMusicSource === 'media_player' ? 'selected' : ''}>Local Media Player</option>
              </select>
            </div>
          </div>
          
          <!-- YouTube Music Options -->
          <div id="yt-music-options" style="display: ${settings.breaktimeMusicSource === 'youtube_music' ? 'block' : 'none'}; margin-top: var(--space-4);">
            <div class="settings-row" style="flex-direction:column;align-items:stretch;gap:var(--space-2)">
              <div class="settings-row-label">YouTube Music Playlist / Song URL</div>
              <div class="settings-row-desc" style="margin-bottom:var(--space-2)">Enter the URL of your favorite playlist or video. Zenith will launch Chrome with this link.</div>
              <input type="text" id="yt-music-url" class="input" style="width:100%" value="${settings.youtubeMusicUrl || ''}" placeholder="https://music.youtube.com/..." />
            </div>
            
            <!-- YouTube Presets -->
            <div style="margin-top:var(--space-4)">
              <div style="font-size:var(--text-xs);font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:var(--space-2)">Curated Premium Presets</div>
              <div style="display:flex;flex-wrap:wrap;gap:var(--space-2)" id="yt-presets">
                <button class="btn btn-secondary btn-sm yt-preset-btn" data-url="https://music.youtube.com/watch?v=jfKfPfyJRdk">Lofi Chill Beats</button>
                <button class="btn btn-secondary btn-sm yt-preset-btn" data-url="https://music.youtube.com/watch?v=5qap5aO4i9A">Lofi Hip Hop Radio</button>
                <button class="btn btn-secondary btn-sm yt-preset-btn" data-url="https://music.youtube.com/watch?v=DWcJFNfaw9c">Deep Alpha Waves</button>
                <button class="btn btn-secondary btn-sm yt-preset-btn" data-url="https://music.youtube.com/watch?v=77ZozI0rw7w">Ambient Spa & Recovery</button>
              </div>
            </div>
          </div>
          
          <!-- Local Media Player Options -->
          <div id="media-player-options" style="display: ${settings.breaktimeMusicSource === 'media_player' ? 'block' : 'none'}; margin-top: var(--space-4);">
            <div class="settings-row">
              <div>
                <div class="settings-row-label">Detected Media Player</div>
                <div class="settings-row-desc" id="media-player-status">Scanning system...</div>
              </div>
              <div class="select-wrapper" style="width:220px">
                <select class="select" id="setting-media-player-select">
                  <option value="">Default System Player</option>
                </select>
              </div>
            </div>
            
            <div class="settings-row" style="margin-top:var(--space-4)">
              <div>
                <div class="settings-row-label">Playback Range</div>
                <div class="settings-row-desc">Shuffle all songs in Music directory or play specific playlist file</div>
              </div>
              <div class="select-wrapper" style="width:180px">
                <select class="select" id="setting-media-player-mode">
                  <option value="general" ${settings.mediaPlayerMode === 'general' ? 'selected' : ''}>General (Music folder)</option>
                  <option value="playlist" ${settings.mediaPlayerMode === 'playlist' ? 'selected' : ''}>Specific Playlist / File</option>
                </select>
              </div>
            </div>
            
            <div id="media-player-playlist-path-row" style="display: ${settings.mediaPlayerMode === 'playlist' ? 'block' : 'none'}; margin-top: var(--space-4);">
              <div class="settings-row" style="flex-direction:column;align-items:stretch;gap:var(--space-2)">
                <div class="settings-row-label">Playlist / File Path</div>
                <div class="settings-row-desc" style="margin-bottom:var(--space-2)">Enter the absolute path to your playlist (.m3u, .pls) or media file on your computer.</div>
                <input type="text" id="media-player-playlist-path" class="input" style="width:100%" value="${settings.mediaPlayerPlaylistPath || ''}" placeholder="C:\\path\\to\\my-playlist.m3u" />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Custom Quotes -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 90ms both">
        <div class="settings-section-title">Custom Quotes</div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-4)">
          Add your own quotes to be displayed on the dashboard.
        </div>
        
        <div class="settings-row" style="flex-direction:column;align-items:stretch;gap:var(--space-3)">
          <div style="display:grid;grid-template-columns:1fr auto;gap:var(--space-2)">
            <input type="text" id="new-quote-text" class="input" placeholder="Quote text..." style="width:100%" />
            <input type="text" id="new-quote-author" class="input" placeholder="Author (optional)" style="width:150px" />
            <button class="btn btn-primary" id="add-quote-btn" style="grid-column:1/-1;justify-content:center">
              ${icons.plus} Add Quote
            </button>
          </div>
        </div>
        
        <div id="custom-quotes-list" style="margin-top:var(--space-5);display:flex;flex-direction:column;gap:var(--space-2)">
          ${(store.state.customQuotes || []).map(q => `
            <div class="time-block-item" style="border-left-color:var(--accent-primary);display:flex;align-items:center;justify-content:space-between">
              <div>
                <div style="font-size:var(--text-sm);font-style:italic">"${q.text}"</div>
                <div style="font-size:var(--text-xs);color:var(--text-tertiary)">— ${q.author}</div>
              </div>
              <button class="btn btn-icon btn-ghost delete-quote-btn" data-id="${q.id}" style="color:var(--accent-danger)">
                ${icons.trash}
              </button>
            </div>
          `).join('')}
          ${(!store.state.customQuotes || store.state.customQuotes.length === 0) ? `
            <div class="empty-state" style="padding:var(--space-4);font-size:var(--text-sm)">No custom quotes yet</div>
          ` : ''}
        </div>
      </div>
      
      <!-- Data Management -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 120ms both">
        <div class="settings-section-title">Data Management</div>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label">Export Data</div>
            <div class="settings-row-desc">Download all your data as JSON</div>
          </div>
          <button class="btn btn-secondary" id="export-data-btn">
            ${icons.download} Export
          </button>
        </div>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label">Import Data</div>
            <div class="settings-row-desc">Restore from a previous export</div>
          </div>
          <button class="btn btn-secondary" id="import-data-btn">
            ${icons.upload} Import
          </button>
        </div>
        
        <div class="settings-row">
          <div>
            <div class="settings-row-label" style="color:var(--accent-danger)">Reset All Data</div>
            <div class="settings-row-desc">Permanently delete all tasks, reviews, and settings</div>
          </div>
          <button class="btn btn-danger" id="reset-data-btn">
            ${icons.trash} Reset
          </button>
        </div>
      </div>
      
      <!-- About -->
      <div class="settings-section" style="animation:slideUp 0.3s ease 180ms both">
        <div class="settings-section-title">About Zenith</div>
        <div style="font-size:var(--text-sm);color:var(--text-secondary);line-height:1.8">
          <p>Zenith is a productivity command center built on the <strong>Three-Pillar Framework</strong>:</p>
          <br/>
          <div style="display:grid;gap:var(--space-3)">
            <div style="display:flex;gap:var(--space-3);align-items:flex-start">
              <span style="color:var(--accent-success);font-weight:600;min-width:120px">Effectiveness</span>
              <span>Filter tasks with 80/20 + Eisenhower. Focus on what creates results.</span>
            </div>
            <div style="display:flex;gap:var(--space-3);align-items:flex-start">
              <span style="color:var(--accent-info);font-weight:600;min-width:120px">Efficiency</span>
              <span>Deep Work protocols with 90/20 blocks. No multitasking.</span>
            </div>
            <div style="display:flex;gap:var(--space-3);align-items:flex-start">
              <span style="color:var(--accent-primary);font-weight:600;min-width:120px">Automation</span>
              <span>Systems & SOPs for repetitive tasks. CI/CD for your life.</span>
            </div>
          </div>
          <br/>
          <p style="font-size:var(--text-xs);color:var(--text-tertiary)">
            Version 1.0.0 • Built as a Progressive Web App • Works on Windows, Mac, Linux, Android
          </p>
        </div>
      </div>
    </div>
  `;
}

export function initSettings() {
  // --- Breaktime Music Event Listeners ---
  
  // Toggle music on break
  document.getElementById('setting-breaktime-music-toggle')?.addEventListener('click', function () {
    const isActive = this.classList.toggle('active');
    store.update('settings.breaktimeMusicEnabled', isActive);
    
    const optionsDiv = document.getElementById('breaktime-music-options');
    if (optionsDiv) {
      optionsDiv.style.display = isActive ? 'block' : 'none';
    }
  });
  
  // Music Source Selector
  document.getElementById('setting-breaktime-music-source')?.addEventListener('change', (e) => {
    const source = e.target.value;
    store.update('settings.breaktimeMusicSource', source);
    
    const ytOptions = document.getElementById('yt-music-options');
    const mediaOptions = document.getElementById('media-player-options');
    if (ytOptions) ytOptions.style.display = source === 'youtube_music' ? 'block' : 'none';
    if (mediaOptions) mediaOptions.style.display = source === 'media_player' ? 'block' : 'none';
  });
  
  // YouTube Music URL
  document.getElementById('yt-music-url')?.addEventListener('change', (e) => {
    store.update('settings.youtubeMusicUrl', e.target.value.trim());
    showToast('YouTube Music URL saved!', 'success');
  });
  
  // YouTube Presets
  document.querySelectorAll('.yt-preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const url = e.currentTarget.dataset.url;
      const input = document.getElementById('yt-music-url');
      if (input) input.value = url;
      store.update('settings.youtubeMusicUrl', url);
      showToast(`Selected Preset: ${e.currentTarget.textContent}`, 'success');
    });
  });
  
  // Local Media Player Selection
  document.getElementById('setting-media-player-select')?.addEventListener('change', (e) => {
    store.update('settings.selectedMediaPlayer', e.target.value);
    showToast('Media player selected!', 'success');
  });
  
  // Local Media Player Playback Mode
  document.getElementById('setting-media-player-mode')?.addEventListener('change', (e) => {
    const mode = e.target.value;
    store.update('settings.mediaPlayerMode', mode);
    
    const pathRow = document.getElementById('media-player-playlist-path-row');
    if (pathRow) pathRow.style.display = mode === 'playlist' ? 'block' : 'none';
  });
  
  // Local Media Player Playlist Path
  document.getElementById('media-player-playlist-path')?.addEventListener('change', (e) => {
    store.update('settings.mediaPlayerPlaylistPath', e.target.value.trim());
    showToast('Playlist path saved!', 'success');
  });
  
  // Load and check detected media players
  if (window.__TAURI_INTERNALS__) {
    invoke('get_detected_players')
      .then(players => {
        const select = document.getElementById('setting-media-player-select');
        const statusEl = document.getElementById('media-player-status');
        if (!select) return;
        
        select.innerHTML = '<option value="">Default System Player</option>';
        
        let detectedCount = 0;
        players.forEach(p => {
          if (p.detected) {
            detectedCount++;
            const option = document.createElement('option');
            option.value = p.path;
            option.textContent = p.name;
            if (store.state.settings.selectedMediaPlayer === p.path) {
              option.selected = true;
            }
            select.appendChild(option);
          }
        });
        
        if (statusEl) {
          if (detectedCount > 0) {
            statusEl.textContent = `Found ${detectedCount} media player(s) on your system.`;
            statusEl.style.color = 'var(--accent-success)';
          } else {
            statusEl.textContent = 'No local players (VLC/WMP) detected. Using system default.';
            statusEl.style.color = 'var(--text-tertiary)';
          }
        }
      })
      .catch(err => {
        console.error('Failed to get detected players:', err);
      });
  } else {
    const statusEl = document.getElementById('media-player-status');
    if (statusEl) {
      statusEl.textContent = 'System scan only available in desktop app mode.';
      statusEl.style.color = 'var(--text-tertiary)';
    }
  }

  // Chronotype selection
  document.querySelectorAll('.chronotype-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.chronotype-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      store.update('settings.chronotype', card.dataset.chronotype);
      showToast('Chronotype updated!', 'success');
    });
  });
  
  // Timer mode
  document.getElementById('setting-timer-mode')?.addEventListener('change', (e) => {
    store.update('settings.timerMode', e.target.value);
    showToast('Timer mode updated', 'success');
  });
  
  // Sound toggle
  document.getElementById('setting-sound-toggle')?.addEventListener('click', function () {
    const isActive = this.classList.toggle('active');
    store.update('settings.soundEnabled', isActive);
  });
  
  // Custom Quotes Add
  document.getElementById('add-quote-btn')?.addEventListener('click', () => {
    const textInput = document.getElementById('new-quote-text');
    const authorInput = document.getElementById('new-quote-author');
    const text = textInput.value.trim();
    const author = authorInput.value.trim() || 'Unknown';
    
    if (!text) return showToast('Please enter quote text', 'error');
    
    store.addCustomQuote(text, author);
    textInput.value = '';
    authorInput.value = '';
    showToast('Quote added', 'success');
    
    // Quick re-render to update list without full page reload
    refreshSettings();
  });
  
  // Custom Quotes Delete
  document.querySelectorAll('.delete-quote-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.removeCustomQuote(id);
      showToast('Quote removed', 'info');
      // Quick re-render
      refreshSettings();
    });
  });
  
  // Export
  document.getElementById('export-data-btn')?.addEventListener('click', () => {
    const data = store.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zenith-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported successfully!', 'success');
  });
  
  // Import
  document.getElementById('import-data-btn')?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (ev) => {
        const success = store.importData(ev.target.result);
        if (success) {
          showToast('Data imported successfully! Reloading...', 'success');
          setTimeout(() => window.location.reload(), 1000);
        } else {
          showToast('Import failed — invalid file', 'error');
        }
      };
      reader.readAsText(file);
    });
    input.click();
  });
  
  // Reset
  document.getElementById('reset-data-btn')?.addEventListener('click', () => {
    showModal({
      title: 'Reset All Data',
      content: `
        <div style="text-align:center">
          <div style="font-size:var(--text-3xl);margin-bottom:var(--space-4)">⚠️</div>
          <p style="color:var(--accent-danger);font-weight:600;margin-bottom:var(--space-3)">This action cannot be undone!</p>
          <p style="font-size:var(--text-sm);color:var(--text-secondary)">All tasks, time blocks, reviews, and settings will be permanently deleted.</p>
        </div>
      `,
      confirmText: 'Delete Everything',
      onConfirm: () => {
        store.resetAll();
        showToast('All data reset. Starting fresh!', 'info');
        setTimeout(() => window.location.reload(), 500);
      },
    });
  });
}

export function refreshSettings() {
  const container = document.getElementById('app-content');
  if (container) {
    container.innerHTML = renderSettings();
    initSettings();
  }
}

