// timer.js - Quản lý hẹn giờ
export class TimerManager {
  constructor(socket, onTimerSet, onTimerCancel) {
    this.socket = socket;
    this.onTimerSet = onTimerSet;
    this.onTimerCancel = onTimerCancel;
    this.timerHandle = null;
    this.countdownInterval = null;
    
    this.timerStatus = document.getElementById('timer-status');
    this.timerCountdown = document.getElementById('timer-countdown');
  }

  setTimer(hours, minutes, seconds, action) {
    if (this.timerHandle) {
      clearTimeout(this.timerHandle);
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    
    if (totalSeconds === 0) {
      this.timerStatus.innerHTML = '⚠️ Vui lòng nhập thời gian hẹn giờ';
      setTimeout(() => { this.timerStatus.textContent = ''; }, 3000);
      return;
    }
    
    const ms = totalSeconds * 1000;
    const targetTime = new Date(Date.now() + ms);
    const endTime = Date.now() + ms;
    
    this.timerStatus.innerHTML = `⏰ ${action === 'ON' ? 'Bật' : 'Tắt'} đèn lúc <strong>${targetTime.toLocaleTimeString('vi-VN')}</strong>`;
    
    // Show and update countdown
    this.timerCountdown.style.display = 'block';
    this.updateCountdown(endTime);
    
    this.countdownInterval = setInterval(() => {
      this.updateCountdown(endTime);
    }, 1000);
    
    this.timerHandle = setTimeout(() => {
      this.socket.emit('set', action);
      
      if (this.onTimerSet) {
        this.onTimerSet(action, totalSeconds);
      }
      
      this.timerStatus.innerHTML = '✅ Đã thực hiện lệnh hẹn giờ';
      this.timerCountdown.style.display = 'none';
      
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
      }
      
      setTimeout(() => {
        this.timerStatus.textContent = '';
      }, 5000);
    }, ms);
    
    const timeStr = hours > 0 ? `${hours}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}` : 
                    minutes > 0 ? `${minutes}:${seconds.toString().padStart(2,'0')}` : 
                    `${seconds} giây`;
    
    return timeStr;
  }

  updateCountdown(endTime) {
    const remaining = endTime - Date.now();
    
    if (remaining <= 0) {
      this.timerCountdown.textContent = '00:00:00';
      return;
    }
    
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    
    this.timerCountdown.textContent = 
      `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  cancelTimer() {
    if (this.timerHandle) {
      clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
    this.timerStatus.innerHTML = '🚫 Đã hủy hẹn giờ';
    this.timerCountdown.style.display = 'none';
    
    if (this.onTimerCancel) {
      this.onTimerCancel();
    }
    
    setTimeout(() => {
      this.timerStatus.textContent = '';
    }, 3000);
  }
}
