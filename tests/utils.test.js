import { formatTime, formatHourMinute, getGreeting, getPeakHours } from '../src/utils.js';
import assert from 'assert';

console.log('Running utils.js tests...');

try {
  // Test formatTime
  assert.strictEqual(formatTime(0), '00:00', 'formatTime(0) should be 00:00');
  assert.strictEqual(formatTime(65), '01:05', 'formatTime(65) should be 01:05');
  assert.strictEqual(formatTime(3600), '60:00', 'formatTime(3600) should be 60:00');
  
  // Test formatHourMinute
  assert.strictEqual(formatHourMinute(0, 0), '12:00 AM', '0:00 is 12:00 AM');
  assert.strictEqual(formatHourMinute(12, 30), '12:30 PM', '12:30 is 12:30 PM');
  assert.strictEqual(formatHourMinute(14, 5), '2:05 PM', '14:05 is 2:05 PM');
  
  // Test getPeakHours
  assert.deepStrictEqual(getPeakHours('early'), { start: 6, end: 10, label: '6:00 AM - 10:00 AM' });
  assert.deepStrictEqual(getPeakHours('night'), { start: 20, end: 24, label: '8:00 PM - 12:00 AM' });
  assert.deepStrictEqual(getPeakHours('normal'), { start: 9, end: 13, label: '9:00 AM - 1:00 PM' });

  // Test Notifications via Mock
  global.window = {};
  global.Notification = class {
    constructor(title, options) {
      this.title = title;
      this.options = options;
    }
    static requestPermission() { return Promise.resolve('granted'); }
  };
  global.Notification.permission = 'granted';
  
  const { sendNotification, requestNotificationPermission } = await import('../src/utils.js');
  
  // Since we mock it, we just ensure it doesn't throw
  requestNotificationPermission();
  sendNotification('Test', 'Test Body');

  console.log('✅ All utils tests passed!');
} catch (e) {
  console.error('❌ Test failed:', e.message);
  process.exit(1);
}
