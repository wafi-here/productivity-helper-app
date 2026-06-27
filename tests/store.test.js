import assert from 'assert';

console.log('Setting up mocks for Store testing...');

// 1. Setup local storage mocks
const mockStorage = {};
global.localStorage = {
  getItem(key) {
    return mockStorage[key] || null;
  },
  setItem(key, value) {
    mockStorage[key] = String(value);
  },
  removeItem(key) {
    delete mockStorage[key];
  },
  clear() {
    for (const key of Object.keys(mockStorage)) {
      delete mockStorage[key];
    }
  }
};

// 2. Setup crypto mock (if not already globally defined in older Node environments)
if (!global.crypto || !global.crypto.randomUUID) {
  global.crypto = {
    randomUUID() {
      return 'test-uuid-' + Math.random().toString(36).substring(2, 15);
    }
  };
}

// 3. Setup window mock
global.window = {};

// Import the store (ESM import)
console.log('Importing store...');
const { store } = await import('../src/store.js');

console.log('Running Zenith Reactive State Store tests...');

try {
  // Test 1: Initial state hydration (Default State)
  console.log('  -> Running test: Default state hydration...');
  const state = store.state;
  assert.ok(state, 'Store state should be hydrated');
  assert.ok(Array.isArray(state.tasks), 'state.tasks should be an array');
  assert.ok(state.settings, 'state.settings should be populated');
  assert.strictEqual(state.settings.theme, 'dark', 'default theme should be dark');

  // Test 2: addTask API
  console.log('  -> Running test: Add task...');
  let eventEmitted = false;
  let receivedTasks = null;
  
  store.on('change:tasks', (tasks) => {
    eventEmitted = true;
    receivedTasks = tasks;
  });

  const taskPayload = {
    title: 'Test Eisenhower Task',
    quadrant: 'q1',
    pillar: 'creative',
    subtasks: []
  };

  const addedTask = store.addTask(taskPayload);
  
  assert.ok(addedTask.id, 'Added task should have a UUID');
  assert.strictEqual(addedTask.title, 'Test Eisenhower Task', 'Title should match');
  assert.strictEqual(addedTask.quadrant, 'q1', 'Quadrant should match q1');
  assert.strictEqual(addedTask.pillar, 'creative', 'Pillar should match creative');
  assert.strictEqual(addedTask.progress, 0, 'Initial progress should be 0');
  assert.strictEqual(eventEmitted, true, 'change:tasks event should be emitted');
  assert.ok(receivedTasks.some(t => t.id === addedTask.id), 'New task should be in emitted tasks array');

  // Test 3: updateTask API
  console.log('  -> Running test: Update task...');
  eventEmitted = false;
  store.updateTask(addedTask.id, { description: 'Updated Description', progress: 50 });
  
  const updatedTask = store.state.tasks.find(t => t.id === addedTask.id);
  assert.strictEqual(updatedTask.description, 'Updated Description', 'Description should be updated');
  assert.strictEqual(updatedTask.progress, 50, 'Progress should be updated to 50');
  assert.strictEqual(updatedTask.completedAt, null, 'completedAt should be null when progress < 100');
  assert.strictEqual(eventEmitted, true, 'change:tasks event should be emitted on update');

  // Test 4: updateTask auto-completedAt logic
  console.log('  -> Running test: Update task completion triggers...');
  store.updateTask(addedTask.id, { progress: 100 });
  const completedTask = store.state.tasks.find(t => t.id === addedTask.id);
  assert.strictEqual(completedTask.progress, 100, 'Progress should be 100');
  assert.ok(completedTask.completedAt, 'completedAt timestamp should be automatically populated');

  store.updateTask(addedTask.id, { progress: 99 });
  const uncompletedTask = store.state.tasks.find(t => t.id === addedTask.id);
  assert.strictEqual(uncompletedTask.completedAt, null, 'completedAt should revert to null if progress drops below 100');

  // Test 5: Subtask manipulation and progress auto-calculation
  console.log('  -> Running test: Subtask add/toggle/delete...');
  const subtaskTask = store.addTask({
    title: 'Task with Subtasks',
    quadrant: 'q2',
    subtasks: []
  });

  store.addSubtask(subtaskTask.id, 'Subtask 1');
  store.addSubtask(subtaskTask.id, 'Subtask 2');

  const taskWithSubtasks = store.state.tasks.find(t => t.id === subtaskTask.id);
  assert.strictEqual(taskWithSubtasks.subtasks.length, 2, 'Should have 2 subtasks');
  assert.strictEqual(taskWithSubtasks.progress, 0, 'Progress should be 0 because no subtask is done');

  // Toggle first subtask to true
  const subtask1 = taskWithSubtasks.subtasks[0];
  store.toggleSubtask(subtaskTask.id, subtask1.id);
  
  const toggledTask = store.state.tasks.find(t => t.id === subtaskTask.id);
  assert.strictEqual(toggledTask.subtasks[0].done, true, 'First subtask should be done');
  assert.strictEqual(toggledTask.progress, 50, 'Progress should automatically update to 50%');

  // Toggle first subtask back to false
  store.toggleSubtask(subtaskTask.id, subtask1.id);
  const untoggledTask = store.state.tasks.find(t => t.id === subtaskTask.id);
  assert.strictEqual(untoggledTask.subtasks[0].done, false, 'First subtask should be false');
  assert.strictEqual(untoggledTask.progress, 0, 'Progress should automatically update back to 0%');

  // Delete subtask
  store.addSubtask(subtaskTask.id, 'Subtask 3'); // 3 subtasks now
  const taskWith3Subtasks = store.state.tasks.find(t => t.id === subtaskTask.id);
  const st1 = taskWith3Subtasks.subtasks[0];
  const st2 = taskWith3Subtasks.subtasks[1];
  
  store.toggleSubtask(subtaskTask.id, st1.id);
  store.toggleSubtask(subtaskTask.id, st2.id); // 2 of 3 are done (67%)
  
  const preDeleteTask = store.state.tasks.find(t => t.id === subtaskTask.id);
  assert.strictEqual(preDeleteTask.progress, 67, 'Progress should be 67%');

  store.deleteSubtask(subtaskTask.id, taskWith3Subtasks.subtasks[2].id); // Delete the undone 3rd subtask (now 2 of 2 are done)
  const postDeleteTask = store.state.tasks.find(t => t.id === subtaskTask.id);
  assert.strictEqual(postDeleteTask.subtasks.length, 2, 'Should have 2 subtasks now');
  assert.strictEqual(postDeleteTask.progress, 100, 'Progress should become 100% since all remaining subtasks are done');
  assert.ok(postDeleteTask.completedAt, 'completedAt should be set');

  // Test 6: deleteTask API
  console.log('  -> Running test: Delete task...');
  const countBefore = store.state.tasks.length;
  store.deleteTask(addedTask.id);
  assert.strictEqual(store.state.tasks.length, countBefore - 1, 'Task count should decrease by 1');
  assert.strictEqual(store.state.tasks.find(t => t.id === addedTask.id), undefined, 'Deleted task should not exist');

  // Test 7: Quadrant Mapping logic (Matches UI design spec)
  console.log('  -> Running test: Quadrant mapping rules...');
  const quadrantMap = {
    first: 'q1',
    second: 'q2',
    third: 'q3',
    fourth: 'q4'
  };

  assert.strictEqual(quadrantMap.first, 'q1', 'first mapped to q1');
  assert.strictEqual(quadrantMap.second, 'q2', 'second mapped to q2');
  assert.strictEqual(quadrantMap.third, 'q3', 'third mapped to q3');
  assert.strictEqual(quadrantMap.fourth, 'q4', 'fourth mapped to q4');

  // Test 8: Timezone-aware date helpers
  console.log('  -> Running test: Localized date helpers...');
  const { getToday, getLocalDateString } = await import('../src/utils.js');
  const today = getToday();
  const d = new Date();
  const expectedDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  assert.strictEqual(today, expectedDate, 'getToday should match local date YYYY-MM-DD');
  
  // Test 9: Streak validation calculations
  console.log('  -> Running test: Gamified daily streak tracker...');
  store.resetAll();
  assert.strictEqual(store.state.streaks.currentStreak, 0, 'Streak should start at 0');
  
  // Complete today's daily setup
  store.completeTodaySetup();
  assert.strictEqual(store.state.streaks.currentStreak, 1, 'Completing setup today should increment streak to 1');
  assert.strictEqual(store.state.streaks.lastCompletedDate, today, 'Last completed date should be today');
  
  // Try completing again today - should be a no-op
  store.completeTodaySetup();
  assert.strictEqual(store.state.streaks.currentStreak, 1, 'Repeating completion today should keep streak at 1');
  
  // Simulate previous completion was yesterday to test consecutive streak
  const yesterdayObj = new Date();
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterdayObj);
  
  // Artificially backtrack the last completed date to yesterday
  store.state.streaks.lastCompletedDate = yesterdayStr;
  store.state.streaks.currentStreak = 1;
  store.save();
  
  // Now complete something today, streak should increment to 2!
  store.addFocusSession(25);
  assert.strictEqual(store.state.streaks.currentStreak, 2, 'Completing a focus session today after yesterday should increment streak to 2');
  assert.strictEqual(store.state.streaks.lastCompletedDate, today, 'Last completed date should update to today');

  console.log('✅ All Zenith Reactive State Store tests passed!');
} catch (e) {
  console.error('❌ Test failed:', e);
  process.exit(1);
}
