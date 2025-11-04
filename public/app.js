// app.js - Main application (Sử dụng ES6 modules)
import { ChartManager } from './modules/chart.js';
import { TimerManager } from './modules/timer.js';
import { VoiceController } from './modules/voice.js';
import { HistoryManager } from './modules/history.js';
import { ThemeManager } from './modules/theme.js';
import { NotificationManager } from './modules/notification.js';

const socket = io();

// DOM Elements
const stateEl = document.getElementById('state');
const lightEl = document.getElementById('light');
const connectionDot = document.getElementById('connection-dot');
const connectionText = document.getElementById('connection-text');
const currentModeEl = document.getElementById('current-mode');
const btnOn = document.getElementById('btn-on');
const btnOff = document.getElementById('btn-off');
const btnAuto = document.getElementById('btn-auto');
const themeToggle = document.getElementById('theme-toggle');
const timerHours = document.getElementById('timer-hours');
const timerMinutes = document.getElementById('timer-minutes');
const timerSeconds = document.getElementById('timer-seconds');
const btnTimerOn = document.getElementById('btn-timer-on');
const btnTimerOff = document.getElementById('btn-timer-off');
const btnTimerCancel = document.getElementById('btn-timer-cancel');
const timerStatus = document.getElementById('timer-status');
const timerCountdown = document.getElementById('timer-countdown');
const btnVoice = document.getElementById('btn-voice');
const voiceStatus = document.getElementById('voice-status');
const voiceTranscript = document.getElementById('voice-transcript');
const thresholdSlider = document.getElementById('threshold-slider');
const thresholdValue = document.getElementById('threshold-value');
const btnSetThreshold = document.getElementById('btn-set-threshold');
const historyList = document.getElementById('history-list');

// State
let currentMode = 'AUTO';
let currentState = 'OFF';

// Initialize modules
const chartManager = new ChartManager('lightChart');
const historyManager = new HistoryManager(50);
const notificationManager = new NotificationManager();
const themeManager = new ThemeManager();

const timerManager = new TimerManager(socket, 
  // onTimerSet callback
  (action, totalSeconds) => {
    historyManager.add(`${action === 'ON' ? 'BẬT' : 'TẮT'} ĐÈN (hẹn giờ)`);
    notificationManager.show(`Đèn đã ${action === 'ON' ? 'bật' : 'tắt'} theo hẹn giờ`);
  },
  // onTimerCancel callback
  () => {
    historyManager.add('Hủy hẹn giờ');
  }
);

const voiceController = new VoiceController((command) => {
  if (command.type === 'timer') {
    const timeStr = timerManager.setTimer(command.hours, command.minutes, command.seconds, command.action);
    const actionText = command.action === 'ON' ? 'bật' : 'tắt';
    voiceController.updateStatus(`⏰ Đã đặt hẹn giờ ${actionText} đèn sau ${command.amount} ${command.unit}`);
    voiceController.speak(`Đã đặt hẹn giờ ${actionText} đèn sau ${command.amount} ${command.unit}`);
    historyManager.add(`Đặt hẹn giờ ${actionText} đèn sau ${command.amount} ${command.unit} (giọng nói)`);
  } else if (command.type === 'control') {
    socket.emit('set', command.action);
    currentMode = command.action === 'AUTO' ? 'AUTO' : 'MANUAL';
    updateModeDisplay(currentMode);
    
    const actionText = command.action === 'ON' ? 'bật' : 
                       command.action === 'OFF' ? 'tắt' : 'tự động';
    historyManager.add(`${actionText.toUpperCase()} ĐÈN (giọng nói)`);
    voiceController.updateStatus(`✅ Đã ${actionText} đèn`);
    notificationManager.show(`Đã ${actionText} đèn bằng giọng nói`);
    voiceController.speak(`Đã ${actionText} đèn`);
  } else if (command.type === 'status') {
    socket.emit('read');
    const statusMsg = `Đèn đang ${currentState === 'ON' ? 'bật' : 'tắt'}, giá trị ánh sáng ${lightEl.textContent}`;
    voiceController.updateStatus(`ℹ️ ${statusMsg}`);
    voiceController.speak(statusMsg);
  } else if (command.type === 'cancel') {
    timerManager.cancelTimer();
    voiceController.updateStatus('🚫 Đã hủy hẹn giờ');
    voiceController.speak('Đã hủy hẹn giờ');
    historyManager.add('Hủy hẹn giờ (giọng nói)');
  }
});

// Button handlers
btnOn.addEventListener('click', () => {
  socket.emit('set', 'ON');
  currentMode = 'MANUAL';
  updateModeDisplay(currentMode);
  historyManager.add('BẬT ĐÈN (thủ công)');
  notificationManager.hapticFeedback();
});

btnOff.addEventListener('click', () => {
  socket.emit('set', 'OFF');
  currentMode = 'MANUAL';
  updateModeDisplay(currentMode);
  historyManager.add('TẮT ĐÈN (thủ công)');
  notificationManager.hapticFeedback();
});

btnAuto.addEventListener('click', () => {
  socket.emit('set', 'AUTO');
  currentMode = 'AUTO';
  updateModeDisplay(currentMode);
  historyManager.add('Chuyển sang TỰ ĐỘNG');
  notificationManager.hapticFeedback();
});

// Timer handlers with hours:minutes:seconds
btnTimerOn.addEventListener('click', () => {
  const hours = parseInt(timerHours.value) || 0;
  const minutes = parseInt(timerMinutes.value) || 0;
  const seconds = parseInt(timerSeconds.value) || 0;
  const timeStr = timerManager.setTimer(hours, minutes, seconds, 'ON');
  if (timeStr) {
    historyManager.add(`Đặt hẹn giờ bật sau ${timeStr}`);
  }
  notificationManager.hapticFeedback();
});

btnTimerOff.addEventListener('click', () => {
  const hours = parseInt(timerHours.value) || 0;
  const minutes = parseInt(timerMinutes.value) || 0;
  const seconds = parseInt(timerSeconds.value) || 0;
  const timeStr = timerManager.setTimer(hours, minutes, seconds, 'OFF');
  if (timeStr) {
    historyManager.add(`Đặt hẹn giờ tắt sau ${timeStr}`);
  }
  notificationManager.hapticFeedback();
});

btnTimerCancel.addEventListener('click', () => {
  timerManager.cancelTimer();
  notificationManager.hapticFeedback();
});

// Threshold handlers
thresholdSlider.addEventListener('input', (e) => {
  thresholdValue.textContent = e.target.value;
});

btnSetThreshold.addEventListener('click', () => {
  const value = parseInt(thresholdSlider.value);
  socket.emit('setThreshold', value);
  historyManager.add(`Đặt ngưỡng ánh sáng: ${value}`);
  notificationManager.hapticFeedback();
  
  // Visual feedback
  btnSetThreshold.textContent = '✓ Đã áp dụng';
  setTimeout(() => {
    btnSetThreshold.textContent = 'Áp dụng';
  }, 2000);
});

// Socket handlers
socket.on('connect', () => {
  console.log('Connected to server');
  connectionDot.classList.add('connected');
  connectionText.textContent = 'Đã kết nối';
  // Arduino mặc định khởi động ở chế độ AUTO
  currentMode = 'AUTO';
  updateModeDisplay(currentMode);
  socket.emit('read');
});

socket.on('disconnect', () => {
  connectionDot.classList.remove('connected');
  connectionText.textContent = 'Mất kết nối';
});

socket.on('status', obj => {
  if (!obj) return;
  
  const prevState = currentState;
  currentState = obj.state || 'OFF';
  
  // Update UI
  stateEl.textContent = currentState;
  stateEl.style.color = currentState === 'ON' ? 'var(--green)' : 'var(--red)';
  
  // Convert 0/1 to analog-like display value
  // 0 (sáng) → 700-900 (giá trị cao)
  // 1 (tối) → 100-300 (giá trị thấp)
  let displayLight = obj.light;
  if (typeof obj.light !== 'undefined') {
    if (obj.light === 0) {
      // Sáng: hiển thị 700-900 (random để trông thực tế)
      displayLight = 700 + Math.floor(Math.random() * 200);
    } else if (obj.light === 1) {
      // Tối: hiển thị 100-300
      displayLight = 100 + Math.floor(Math.random() * 200);
    }
  }
  
  lightEl.textContent = (typeof displayLight !== 'undefined') ? displayLight : '—';
  
  // Update mode display
  updateModeDisplay(currentMode);
  
  // Update chart with real digital value (0/1)
  chartManager.update(obj.light);
  
  // Notification on state change
  if (prevState !== currentState && prevState !== null) {
    notificationManager.show(`Đèn đã ${currentState === 'ON' ? 'bật' : 'tắt'}`);
  }
});

// Update mode display
function updateModeDisplay(mode) {
  currentMode = mode;
  if (mode === 'AUTO') {
    currentModeEl.innerHTML = '<span style="color: var(--blue);">🤖 Tự động</span>';
  } else {
    currentModeEl.innerHTML = '<span style="color: var(--purple);">🎮 Thủ công</span>';
  }
}
