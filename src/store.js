// ============================================
// ZENITH — Reactive State Store
// localStorage-backed reactive store with Proxy
// ============================================

import { getToday, getLocalDateString } from './utils.js';

const STORAGE_KEY = 'zenith_data';

function getDefaultState() {
  const today = getToday();
  return {
    // Tasks (Eisenhower Matrix)
    tasks: [],
    
    // Rule of Three (daily)
    ruleOfThree: {
      [today]: {
        items: [
          { text: '', progress: 0 },
          { text: '', progress: 0 },
          { text: '', progress: 0 },
        ],
      },
    },
    
    // Time Blocks (daily)
    timeBlocks: {
      [today]: [],
    },
    
    // Daily Protocol (daily)
    dailyProtocol: {
      [today]: {
        shutdown: { clearLoops: false, reviewRule: false },
        morning: { eatFrog: false, setRule: false },
        monkMode: { notifOff: false, focusMode: false },
        recovery: { physicalMove: false, noScrolling: false },
        cognitive: { secondBrain: false, twoMinRule: false },
      },
    },
    
    // Focus Timer state
    timer: {
      mode: 'ultradian', // 'ultradian' (90/20) or 'pomodoro' (25/5)
      sessionsToday: 0,
      totalFocusMinutes: 0,
      isRunning: false,
      isBreak: false,
      currentSeconds: 0,
      targetEndTime: 0,
      sessionTarget: 4, // user's target sessions per day
      sessionDate: today, // for daily reset detection
    },
    
    // Weekly Review
    weeklyReviews: [],
    
    // Deprecated habits
    deprecatedHabits: [],
    
    // Settings
    settings: {
      chronotype: 'normal', // 'early', 'normal', 'night'
      timerMode: 'ultradian',
      soundEnabled: true,
      theme: 'dark',
      notificationsEnabled: false,
      breaktimeMusicEnabled: false,
      breaktimeMusicSource: 'youtube_music', // 'youtube_music' | 'media_player'
      youtubeMusicUrl: 'https://music.youtube.com/',
      selectedMediaPlayer: '',
      mediaPlayerMode: 'general', // 'general' | 'playlist'
      mediaPlayerPlaylistPath: '',
    },
    
    // Custom Quotes
    customQuotes: [],
    
    // Historical Tasks
    taskHistory: [],
    
    // Historical Focus Sessions
    focusHistory: {},
    
    // Routine Clipboard
    clipboardTasks: [],
    
    // Second Brain (Brain Dump / Cognitive Offloader)
    secondBrain: [],
    
    // Quick Notes (Auto-saving textareas)
    quickNotes: [
      { id: crypto.randomUUID(), title: 'Note 1', text: '', updatedAt: new Date().toISOString() },
      { id: crypto.randomUUID(), title: 'Note 2', text: '', updatedAt: new Date().toISOString() }
    ],
    
    // Streak tracking
    streaks: {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
    },
    
    // Daily Setup Onboarding Ritual
    dailySetupCompleted: {
      [today]: false
    },
    
    // UI Drafts for unsaved input
    drafts: {
      demandTitle: '',
      demandDesc: '',
      dashboardBrain: '',
      secondBrain: '',
    },
  };
}

// Load from localStorage
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (!parsed.tasks) parsed.tasks = [];
      const migrated = migrateToUnifiedTasks(parsed);
      return deepMerge(getDefaultState(), migrated);
    }
  } catch (e) {
    console.warn('Failed to load state:', e);
  }
  return getDefaultState();
}

// Save to localStorage
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to save state:', e);
  }
}

// Deep merge utility
function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      result[key] = deepMerge(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

// Unified Tasks Migration
function migrateToUnifiedTasks(state) {
  if (state._unifiedMigrated) return state;

  const today = getToday();

  // 1. Migrate Rule of 3 (Today only)
  if (state.ruleOfThree && state.ruleOfThree[today]) {
    state.ruleOfThree[today].items.forEach(item => {
      if (item.text && item.text.trim()) {
        state.tasks.push({
          id: crypto.randomUUID(),
          title: item.text,
          pillar: 'creative', // Default
          quadrant: 'q1',
          progress: item.progress || 0,
          estimatedMinutes: 30,
          isRuleOfThree: true,
          createdAt: new Date().toISOString(),
          completedAt: item.progress >= 100 ? new Date().toISOString() : null,
          subtasks: []
        });
      }
    });
  }

  // 2. Migrate TimeBlocks (Today only)
  if (state.timeBlocks && state.timeBlocks[today]) {
    state.timeBlocks[today].forEach(block => {
      state.tasks.push({
        id: block.id || crypto.randomUUID(),
        title: block.title,
        pillar: 'experiential', // Default
        quadrant: 'q2',
        timeBlock: { startHour: block.startHour, startMinute: block.startMinute, endHour: block.endHour, endMinute: block.endMinute, color: block.color },
        progress: 0,
        createdAt: new Date().toISOString(),
        subtasks: []
      });
    });
  }

  // 3. Migrate Life Demands to Tasks
  if (state.lifeDemands) {
    state.lifeDemands.forEach(demand => {
      state.tasks.push({
        id: demand.id || crypto.randomUUID(),
        title: demand.title,
        description: demand.description || '',
        pillar: demand.pillar || 'creative',
        quadrant: 'q2', // Default quadrant
        progress: demand.progress || 0,
        createdAt: demand.createdAt || new Date().toISOString(),
        subtasks: (demand.actions || []).map(a => ({
          id: a.id || crypto.randomUUID(),
          text: a.text,
          done: a.completed || false
        }))
      });
    });
    delete state.lifeDemands;
  }

  state._unifiedMigrated = true;
  return state;
}


// Simple event emitter for reactivity
class EventEmitter {
  constructor() {
    this._listeners = {};
  }
  
  on(event, fn) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(fn);
    return () => this.off(event, fn);
  }
  
  off(event, fn) {
    if (!this._listeners[event]) return;
    this._listeners[event] = this._listeners[event].filter(l => l !== fn);
  }
  
  emit(event, data) {
    if (!this._listeners[event]) return;
    this._listeners[event].forEach(fn => fn(data));
  }
}

// Create the store
class Store extends EventEmitter {
  constructor() {
    super();
    this._state = loadState();
    this._saveTimeout = null;
  }
  
  get state() {
    return this._state;
  }
  
  // Update state and persist
  update(path, value) {
    const keys = path.split('.');
    let obj = this._state;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!obj[keys[i]]) obj[keys[i]] = {};
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    
    this._debounceSave();
    this.emit('change', { path, value });
    this.emit(`change:${keys[0]}`, this._state[keys[0]]);
  }
  
  checkDailyResets() {
    const today = getToday();
    let changed = false;

    // Timer reset
    if (this._state.timer.sessionDate !== today) {
      this._state.timer.sessionsToday = 0;
      this._state.timer.totalFocusMinutes = 0;
      this._state.timer.sessionDate = today;
      changed = true;
    }

    // Task history logic
    if (!this._state.taskHistory) {
      this._state.taskHistory = [];
      changed = true;
    }

    // 1. Move completed tasks from previous days to history
    const oldTasksLength = this._state.tasks.length;
    this._state.tasks = this._state.tasks.filter(t => {
      if (t.progress >= 100 && t.completedAt) {
        const completedDate = getLocalDateString(t.completedAt);
        if (completedDate < today) {
          this._state.taskHistory.push({ ...t, historyArchivedAt: new Date().toISOString() });
          return false; // remove from active tasks
        }
      }
      return true;
    });
    if (this._state.tasks.length !== oldTasksLength) changed = true;

    // 2. Auto-delete history older than 3 days
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    const cutoff = getLocalDateString(threeDaysAgo);
    const oldHistoryLength = this._state.taskHistory.length;
    
    this._state.taskHistory = this._state.taskHistory.filter(t => {
      const compDate = t.completedAt ? getLocalDateString(t.completedAt) : '';
      return compDate >= cutoff; // keep only tasks completed within the last 3 days
    });
    if (this._state.taskHistory.length !== oldHistoryLength) changed = true;

    // 3. Streak break check: if last completion was before yesterday, reset current streak to 0
    if (this._state.streaks && this._state.streaks.lastCompletedDate) {
      const lastCompleted = this._state.streaks.lastCompletedDate;
      const yesterdayObj = new Date();
      yesterdayObj.setDate(yesterdayObj.getDate() - 1);
      const yesterday = getLocalDateString(yesterdayObj);
      
      if (lastCompleted < yesterday && lastCompleted !== today) {
        this._state.streaks.currentStreak = 0;
        changed = true;
      }
    }

    if (changed) {
      this._debounceSave();
      this.emit('change', { path: '*', value: this._state });
    }
  }

  checkBackgroundTimer() {
    const timer = this._state.timer;
    if (!timer || !timer.isRunning || !timer.targetEndTime) return;

    const now = Date.now();
    if (now >= timer.targetEndTime) {
      const isBreak = timer.isBreak;
      const mode = timer.mode || 'ultradian';
      const workMinutes = mode === 'pomodoro' ? 25 : 90;
      const breakMinutes = mode === 'pomodoro' ? 5 : 20;
      
      if (!isBreak) {
        this.addFocusSession(workMinutes);
        
        const elapsedSinceExpiry = now - timer.targetEndTime;
        const breakDurationMs = breakMinutes * 60 * 1000;
        
        if (elapsedSinceExpiry < breakDurationMs) {
          timer.isBreak = true;
          timer.currentSeconds = Math.round((breakDurationMs - elapsedSinceExpiry) / 1000);
          timer.targetEndTime = now + timer.currentSeconds * 1000;
          timer.isRunning = true;
          
          this._debounceSave();
          this.emit('change:timer', timer);
          
          import('./utils.js').then(utils => {
            utils.playTimerSound();
            utils.sendNotification('Focus Session Complete! 🎉', `Time for a ${breakMinutes} minute break.`);
            utils.showToast('Focus session complete! Transitioned to break.', 'success');
            utils.triggerBreaktimeMusic();
          });
        } else {
          timer.isBreak = false;
          timer.isRunning = false;
          timer.currentSeconds = workMinutes * 60;
          timer.targetEndTime = 0;
          
          this._debounceSave();
          this.emit('change:timer', timer);
          
          import('./utils.js').then(utils => {
            utils.playTimerSound();
            utils.sendNotification('Focus Session Complete! 🎉', 'Your focus session completed while you were away!');
            utils.showToast('Focus session complete! Stats updated.', 'success');
          });
        }
      } else {
        timer.isBreak = false;
        timer.isRunning = false;
        timer.currentSeconds = workMinutes * 60;
        timer.targetEndTime = 0;
        
        this._debounceSave();
        this.emit('change:timer', timer);
        
        import('./utils.js').then(utils => {
          utils.playTimerSound();
          utils.sendNotification('Break Completed! ⚡', 'Ready to return to deep flow?');
          utils.showToast('Break completed! Ready to focus.', 'info');
        });
      }
    }
  }

  // Get nested value
  get(path) {
    const keys = path.split('.');
    let obj = this._state;
    for (const key of keys) {
      if (obj == null) return undefined;
      obj = obj[key];
    }
    return obj;
  }
  
  // Debounced save
  _debounceSave() {
    if (this._saveTimeout) clearTimeout(this._saveTimeout);
    this._saveTimeout = setTimeout(() => {
      saveState(this._state);
    }, 300);
  }
  
  // Force save
  save() {
    saveState(this._state);
  }
  
  // === Task Operations ===
  
  // === Routine Clipboard ===
  
  copyRoutine(tasksToCopy) {
    // Strip IDs and completion states
    this._state.clipboardTasks = tasksToCopy.map(t => ({
      title: t.title,
      description: t.description,
      pillar: t.pillar,
      quadrant: t.quadrant,
      isRuleOfThree: t.isRuleOfThree,
      timeBlock: t.timeBlock ? { ...t.timeBlock } : null,
      subtasks: (t.subtasks || []).map(st => ({ text: st.text, done: false }))
    }));
    this._debounceSave();
  }

  trackStreak() {
    const today = getToday();
    if (!this._state.streaks) {
      this._state.streaks = { currentStreak: 0, longestStreak: 0, lastCompletedDate: null };
    }
    
    const lastCompleted = this._state.streaks.lastCompletedDate;
    if (lastCompleted === today) {
      return;
    }
    
    const yesterdayObj = new Date();
    yesterdayObj.setDate(yesterdayObj.getDate() - 1);
    const yesterday = getLocalDateString(yesterdayObj);
    
    if (lastCompleted === yesterday) {
      this._state.streaks.currentStreak += 1;
    } else {
      this._state.streaks.currentStreak = 1;
    }
    
    if (this._state.streaks.currentStreak > this._state.streaks.longestStreak) {
      this._state.streaks.longestStreak = this._state.streaks.currentStreak;
    }
    
    this._state.streaks.lastCompletedDate = today;
    this._debounceSave();
    this.emit('change:streaks', this._state.streaks);
  }

  pasteRoutine(targetDateStr, mode = 'merge') {
    const clipboard = this._state.clipboardTasks || [];
    if (clipboard.length === 0) return;

    if (mode === 'replace') {
      const todayStr = getToday();
      this._state.tasks = this._state.tasks.filter(t => {
        if (targetDateStr === todayStr) {
          return t.targetDate && t.targetDate > todayStr;
        } else {
          return t.targetDate !== targetDateStr;
        }
      });
    }

    const todayStr = getToday();
    const existingTitles = new Set(
      this._state.tasks
        .filter(t => {
          if (targetDateStr === todayStr) {
            return !t.targetDate || t.targetDate <= todayStr;
          } else {
            return t.targetDate === targetDateStr;
          }
        })
        .map(t => t.title.toLowerCase())
    );

    clipboard.forEach(template => {
      if (mode === 'merge' && existingTitles.has(template.title.toLowerCase())) {
        return;
      }
      this.addTask({
        ...template,
        targetDate: targetDateStr,
        subtasks: template.subtasks.map(st => ({ id: crypto.randomUUID(), text: st.text, done: false }))
      });
    });
  }

  addTask(task) {
    const today = getToday();
    const newTask = {
      id: crypto.randomUUID(),
      title: task.title || '',
      description: task.description || '',
      quadrant: task.quadrant || 'q2',
      demandId: task.demandId || null,
      pillar: task.pillar || null,
      timeBlock: task.timeBlock || null,
      isRuleOfThree: task.isRuleOfThree || false,
      progress: task.progress || 0,
      subtasks: task.subtasks || [],
      estimatedMinutes: task.estimatedMinutes || 30,
      createdAt: new Date().toISOString(),
      completedAt: null,
      targetDate: task.targetDate || today,
    };
    this._state.tasks.push(newTask);
    this._debounceSave();
    this.emit('change:tasks', this._state.tasks);
    return newTask;
  }
  
  updateTask(id, updates) {
    const idx = this._state.tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    
    if (updates.progress !== undefined) {
      if (updates.progress >= 100 && this._state.tasks[idx].progress < 100) {
        updates.completedAt = new Date().toISOString();
        this.trackStreak();
      } else if (updates.progress < 100 && this._state.tasks[idx].progress >= 100) {
        updates.completedAt = null;
      }
    }
    
    this._state.tasks[idx] = { ...this._state.tasks[idx], ...updates };
    this._debounceSave();
    this.emit('change:tasks', this._state.tasks);
  }
  
  deleteTask(id) {
    this._state.tasks = this._state.tasks.filter(t => t.id !== id);
    this._debounceSave();
    this.emit('change:tasks', this._state.tasks);
  }

  deleteHistoryTask(id) {
    if (!this._state.taskHistory) return;
    this._state.taskHistory = this._state.taskHistory.filter(t => t.id !== id);
    this._debounceSave();
    this.emit('change:taskHistory', this._state.taskHistory);
  }

  clearTaskHistory() {
    this._state.taskHistory = [];
    this._debounceSave();
    this.emit('change:taskHistory', this._state.taskHistory);
  }
  
  _calculateTaskProgress(task) {
    if (!task.subtasks || task.subtasks.length === 0) return task.progress;
    const done = task.subtasks.filter(st => st.done).length;
    return Math.round((done / task.subtasks.length) * 100);
  }

  addSubtask(taskId, text) {
    const task = this._state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!task.subtasks) task.subtasks = [];
    task.subtasks.push({ id: crypto.randomUUID(), text, done: false });
    this.updateTask(taskId, { progress: this._calculateTaskProgress(task) });
  }

  toggleSubtask(taskId, subtaskId) {
    const task = this._state.tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;
    const st = task.subtasks.find(s => s.id === subtaskId);
    if (st) {
      st.done = !st.done;
      this.updateTask(taskId, { progress: this._calculateTaskProgress(task) });
    }
  }

  deleteSubtask(taskId, subtaskId) {
    const task = this._state.tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;
    task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
    this.updateTask(taskId, { progress: this._calculateTaskProgress(task) });
  }
  
  moveTask(id, newQuadrant) {
    this.updateTask(id, { quadrant: newQuadrant });
  }
  
  getTasksByQuadrant(quadrant) {
    return this._state.tasks.filter(t => t.quadrant === quadrant);
  }
  
  // === Rule of Three ===
  
  getTodayRuleOfThree() {
    const today = getToday();
    if (!this._state.ruleOfThree[today]) {
      this._state.ruleOfThree[today] = {
        items: [
          { text: '', progress: 0 },
          { text: '', progress: 0 },
          { text: '', progress: 0 },
        ],
      };
      this._debounceSave();
    }
    return this._state.ruleOfThree[today];
  }
  
  updateRuleOfThree(index, data) {
    const today = getToday();
    const rule = this.getTodayRuleOfThree();
    rule.items[index] = { ...rule.items[index], ...data };
    this._state.ruleOfThree[today] = rule;
    this._debounceSave();
    this.emit('change:ruleOfThree', this._state.ruleOfThree);
  }
  
  // === Time Blocks ===
  
  getTodayTimeBlocks() {
    const today = getToday();
    if (!this._state.timeBlocks[today]) {
      this._state.timeBlocks[today] = [];
      this._debounceSave();
    }
    return this._state.timeBlocks[today];
  }
  
  addTimeBlock(block) {
    const today = getToday();
    const newBlock = {
      id: crypto.randomUUID(),
      title: block.title || '',
      startHour: block.startHour || 9,
      startMinute: block.startMinute || 0,
      endHour: block.endHour || 10,
      endMinute: block.endMinute || 0,
      color: block.color || 'var(--accent-primary)',
      tasks: block.tasks || [],
    };
    if (!this._state.timeBlocks[today]) this._state.timeBlocks[today] = [];
    this._state.timeBlocks[today].push(newBlock);
    this._debounceSave();
    this.emit('change:timeBlocks', this._state.timeBlocks);
    return newBlock;
  }
  
  deleteTimeBlock(id) {
    const today = getToday();
    if (!this._state.timeBlocks[today]) return;
    this._state.timeBlocks[today] = this._state.timeBlocks[today].filter(b => b.id !== id);
    this._debounceSave();
    this.emit('change:timeBlocks', this._state.timeBlocks);
  }

  updateTimeBlock(id, updates) {
    const today = getToday();
    if (!this._state.timeBlocks[today]) return;
    const idx = this._state.timeBlocks[today].findIndex(b => b.id === id);
    if (idx === -1) return;
    this._state.timeBlocks[today][idx] = { ...this._state.timeBlocks[today][idx], ...updates };
    this._debounceSave();
    this.emit('change:timeBlocks', this._state.timeBlocks);
  }
  
  // === Daily Protocol ===
  
  getTodayProtocol() {
    const today = getToday();
    if (!this._state.dailyProtocol[today]) {
      this._state.dailyProtocol[today] = {
        shutdown: { clearLoops: false, reviewRule: false },
        morning: { eatFrog: false, setRule: false },
        monkMode: { notifOff: false, focusMode: false },
        recovery: { physicalMove: false, noScrolling: false },
        cognitive: { secondBrain: false, twoMinRule: false },
      };
      this._debounceSave();
    }
    return this._state.dailyProtocol[today];
  }
  
  toggleProtocolItem(phase, key) {
    const today = getToday();
    const protocol = this.getTodayProtocol();
    protocol[phase][key] = !protocol[phase][key];
    this._state.dailyProtocol[today] = protocol;
    this._debounceSave();
    this.emit('change:dailyProtocol', this._state.dailyProtocol);
  }
  
  getProtocolProgress(dateStr = null) {
    const today = getToday();
    const targetDate = dateStr || today;
    
    let protocol = this._state.dailyProtocol[targetDate];
    if (!protocol && targetDate === today) {
      protocol = this.getTodayProtocol();
    }
    
    let total = 0;
    let done = 0;
    
    if (protocol) {
      for (const phase of Object.values(protocol)) {
        for (const val of Object.values(phase)) {
          total++;
          if (val) done++;
        }
      }
    }
    return { done, total, percent: total > 0 ? Math.round((done / total) * 100) : 0 };
  }
  
  // === Focus History ===
  addFocusSession(minutes) {
    const today = getToday();
    
    // Update active timer stats
    this._state.timer.sessionsToday = (this._state.timer.sessionsToday || 0) + 1;
    this._state.timer.totalFocusMinutes = (this._state.timer.totalFocusMinutes || 0) + minutes;
    
    // Update historical stats
    if (!this._state.focusHistory) this._state.focusHistory = {};
    if (!this._state.focusHistory[today]) {
      this._state.focusHistory[today] = { sessions: 0, minutes: 0 };
    }
    this._state.focusHistory[today].sessions += 1;
    this._state.focusHistory[today].minutes += minutes;

    this.trackStreak(); // Track streak on focus session completion!

    this._debounceSave();
    this.emit('change:timer', this._state.timer);
    this.emit('change:focusHistory', this._state.focusHistory);
  }

  getFocusStats(dateStr) {
    if (!this._state.focusHistory) return { sessions: 0, minutes: 0 };
    return this._state.focusHistory[dateStr] || { sessions: 0, minutes: 0 };
  }

  // === Weekly Review ===
  
  addWeeklyReview(review) {
    const reviews = this._state.weeklyReviews || [];
    const lastReview = reviews.length > 0 ? reviews[reviews.length - 1] : null;
    const lastDateMs = lastReview ? new Date(lastReview.date).getTime() : 0;
    
    const newlyCompleted = this._state.tasks.filter(t => {
      if (!t.completedAt) return false;
      return new Date(t.completedAt).getTime() > lastDateMs;
    }).length;
    
    const prevFocus = lastReview ? (lastReview.cumulativeFocus || 0) : 0;
    const currentFocus = this._state.timer.totalFocusMinutes || 0;
    const focusDeltaHours = Math.round((currentFocus - prevFocus) / 60 * 10) / 10;
    
    const newReview = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      score: review.score || 5,
      whatWentWrong: review.whatWentWrong || '',
      improvements: review.improvements || '',
      tasksCompleted: newlyCompleted,
      focusHours: focusDeltaHours,
      cumulativeFocus: currentFocus,
    };
    
    if (!this._state.weeklyReviews) this._state.weeklyReviews = [];
    this._state.weeklyReviews.push(newReview);
    this._debounceSave();
    this.emit('change:weeklyReviews', this._state.weeklyReviews);
    return newReview;
  }
  
  // === Deprecated Habits ===
  
  addDeprecatedHabit(habit) {
    this._state.deprecatedHabits.push({
      id: crypto.randomUUID(),
      text: habit,
      date: new Date().toISOString(),
    });
    this._debounceSave();
    this.emit('change:deprecatedHabits', this._state.deprecatedHabits);
  }
  
  removeDeprecatedHabit(id) {
    this._state.deprecatedHabits = this._state.deprecatedHabits.filter(h => h.id !== id);
    this._debounceSave();
    this.emit('change:deprecatedHabits', this._state.deprecatedHabits);
  }
  
  // === Custom Quotes ===
  
  addCustomQuote(text, author) {
    if (!this._state.customQuotes) this._state.customQuotes = [];
    this._state.customQuotes.push({
      id: crypto.randomUUID(),
      text,
      author: author || 'Unknown',
    });
    this._debounceSave();
    this.emit('change:customQuotes', this._state.customQuotes);
  }
  
  removeCustomQuote(id) {
    if (!this._state.customQuotes) return;
    this._state.customQuotes = this._state.customQuotes.filter(q => q.id !== id);
    this._debounceSave();
    this.emit('change:customQuotes', this._state.customQuotes);
  }
  
  // === Second Brain (Brain Dump) ===
  
  addBrainDump(thought) {
    if (!this._state.secondBrain) this._state.secondBrain = [];
    const newThought = {
      id: crypto.randomUUID(),
      text: thought.text || '',
      category: thought.category || 'note', // 'idea' | 'question' | 'distraction' | 'note'
      processed: false,
      createdAt: new Date().toISOString(),
      details: thought.details || '',
    };
    this._state.secondBrain.push(newThought);
    this._debounceSave();
    this.emit('change:secondBrain', this._state.secondBrain);
    return newThought;
  }
  
  updateBrainDump(id, updates) {
    if (!this._state.secondBrain) return;
    const idx = this._state.secondBrain.findIndex(t => t.id === id);
    if (idx === -1) return;
    this._state.secondBrain[idx] = { ...this._state.secondBrain[idx], ...updates };
    this._debounceSave();
    this.emit('change:secondBrain', this._state.secondBrain);
  }
  
  deleteBrainDump(id) {
    if (!this._state.secondBrain) return;
    this._state.secondBrain = this._state.secondBrain.filter(t => t.id !== id);
    this._debounceSave();
    this.emit('change:secondBrain', this._state.secondBrain);
  }
  
  // === Quick Notes ===
  
  addQuickNote() {
    if (!this._state.quickNotes) this._state.quickNotes = [];
    const newNote = {
      id: crypto.randomUUID(),
      title: `Note ${this._state.quickNotes.length + 1}`,
      text: '',
      updatedAt: new Date().toISOString()
    };
    this._state.quickNotes.push(newNote);
    this._debounceSave();
    this.emit('change:quickNotes', this._state.quickNotes);
    return newNote;
  }
  
  updateQuickNote(id, updates) {
    if (!this._state.quickNotes) return;
    const idx = this._state.quickNotes.findIndex(n => n.id === id);
    if (idx === -1) return;
    this._state.quickNotes[idx] = { ...this._state.quickNotes[idx], ...updates, updatedAt: new Date().toISOString() };
    this._debounceSave();
    this.emit('change:quickNotes', this._state.quickNotes);
  }
  
  deleteQuickNote(id) {
    if (!this._state.quickNotes) return;
    this._state.quickNotes = this._state.quickNotes.filter(n => n.id !== id);
    this._debounceSave();
    this.emit('change:quickNotes', this._state.quickNotes);
  }
  
  // === Export / Import ===
  
  exportData() {
    return JSON.stringify(this._state, null, 2);
  }
  
  importData(json) {
    try {
      const data = JSON.parse(json);
      this._state = deepMerge(getDefaultState(), data);
      this.save();
      this.emit('change', { path: '*', value: this._state });
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }
  
  isTodaySetupCompleted() {
    const today = getToday();
    if (!this._state.dailySetupCompleted) {
      this._state.dailySetupCompleted = {};
    }
    return !!this._state.dailySetupCompleted[today];
  }
  
  completeTodaySetup() {
    const today = getToday();
    if (!this._state.dailySetupCompleted) {
      this._state.dailySetupCompleted = {};
    }
    this._state.dailySetupCompleted[today] = true;
    this.trackStreak(); // Track streak on daily setup completed!
    this._debounceSave();
    this.emit('change:dailySetupCompleted', this._state.dailySetupCompleted);
  }

  resetAll() {
    this._state = getDefaultState();
    this.save();
    this.emit('change', { path: '*', value: this._state });
  }

  updateDraft(key, value) {
    if (!this._state.drafts) this._state.drafts = {};
    this._state.drafts[key] = value;
    this._debounceSave();
  }
}

// Singleton
export const store = new Store();
export default store;
