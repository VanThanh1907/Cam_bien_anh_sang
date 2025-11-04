// schedule.js - Quản lý lịch trình tự động
export class ScheduleManager {
  constructor(socket, onScheduleChange) {
    this.socket = socket;
    this.onScheduleChange = onScheduleChange;
    this.schedules = [];
    
    this.setupSocketListeners();
  }

  setupSocketListeners() {
    this.socket.on('schedules', (data) => {
      this.schedules = data.schedules || [];
      this.render();
      if (this.onScheduleChange) {
        this.onScheduleChange(this.schedules);
      }
    });

    this.socket.on('schedule', (data) => {
      if (data.schedule === 'executed') {
        this.showNotification(`⏰ Lịch trình #${data.index} đã thực thi lúc ${data.time}`);
      }
    });
  }

  addSchedule() {
    const hour = parseInt(document.getElementById('sch-hour').value);
    const minute = parseInt(document.getElementById('sch-minute').value);
    const action = document.getElementById('sch-action').value;

    // Get selected days as bitmask
    const dayCheckboxes = document.querySelectorAll('.days-selector input[type="checkbox"]');
    let days = 0;
    dayCheckboxes.forEach(cb => {
      if (cb.checked) {
        days |= (1 << parseInt(cb.dataset.day));
      }
    });

    if (days === 0) {
      alert('⚠️ Vui lòng chọn ít nhất một ngày!');
      return;
    }

    // Format: ADDSCH:HH:MM:DAYS:ACTION
    const command = `ADDSCH:${hour}:${minute}:${days}:${action}`;
    this.socket.emit('command', command);
    
    // Request updated list after 500ms
    setTimeout(() => this.requestSchedules(), 500);
  }

  deleteSchedule(index) {
    if (confirm('🗑️ Xóa lịch trình này?')) {
      this.socket.emit('command', `DELSCH:${index}`);
      setTimeout(() => this.requestSchedules(), 500);
    }
  }

  requestSchedules() {
    this.socket.emit('command', 'SCHEDULES');
  }

  render() {
    const container = document.getElementById('schedule-list');
    if (!container) return;

    if (this.schedules.length === 0) {
      container.innerHTML = '<p class="empty-state">📅 Chưa có lịch trình nào. Thêm lịch trình đầu tiên!</p>';
      return;
    }

    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    
    container.innerHTML = this.schedules.map(sch => {
      const daysText = dayNames
        .filter((_, idx) => sch.days & (1 << idx))
        .join(', ');
      
      const timeText = `${String(sch.hour).padStart(2, '0')}:${String(sch.minute).padStart(2, '0')}`;
      const actionIcon = sch.action === 'ON' ? '💡' : '🌙';
      const actionText = sch.action === 'ON' ? 'Bật' : 'Tắt';
      const actionClass = sch.action === 'ON' ? 'action-on' : 'action-off';

      return `
        <div class="schedule-item" data-index="${sch.index}">
          <div class="schedule-info">
            <span class="schedule-time">${actionIcon} ${timeText}</span>
            <span class="schedule-days">${daysText}</span>
            <span class="schedule-action ${actionClass}">${actionText} đèn</span>
          </div>
          <button class="btn-delete" onclick="window.scheduleManager.deleteSchedule(${sch.index})" title="Xóa lịch trình">
            🗑️
          </button>
        </div>
      `;
    }).join('');
  }

  showNotification(message) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Lịch trình', {
        body: message,
        icon: '/favicon.ico'
      });
    }
    
    // Also show in-app notification
    const notif = document.createElement('div');
    notif.className = 'toast-notification';
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => notif.classList.add('show'), 10);
    setTimeout(() => {
      notif.classList.remove('show');
      setTimeout(() => notif.remove(), 300);
    }, 3000);
  }
}
