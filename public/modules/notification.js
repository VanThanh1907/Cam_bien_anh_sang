// notification.js - Quản lý thông báo
export class NotificationManager {
  constructor() {
    this.enabled = false;
    this.init();
  }

  async init() {
    if (!('Notification' in window)) {
      console.log('Browser does not support notifications');
      return;
    }

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      this.enabled = (permission === 'granted');
    } else if (Notification.permission === 'granted') {
      this.enabled = true;
    }
  }

  show(message, title = 'Điều khiển đèn Arduino') {
    if (!this.enabled || !('Notification' in window)) return;
    
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body: message,
        icon: '/favicon.ico',
        badge: '/favicon.ico'
      });
    }
  }

  hapticFeedback() {
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }
  }
}
