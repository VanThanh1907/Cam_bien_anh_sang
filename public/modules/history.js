// history.js - Quản lý lịch sử hoạt động
export class HistoryManager {
  constructor(maxItems = 50) {
    this.history = [];
    this.maxItems = maxItems;
    this.historyList = document.getElementById('history-list');
  }

  add(event) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('vi-VN');
    const dateStr = now.toLocaleDateString('vi-VN');
    
    this.history.unshift({ event, time: `${timeStr} ${dateStr}` });
    
    if (this.history.length > this.maxItems) {
      this.history.pop();
    }
    
    this.render();
  }

  render() {
    if (this.history.length === 0) {
      this.historyList.innerHTML = '<p class="empty-state">Chưa có hoạt động nào</p>';
      return;
    }
    
    this.historyList.innerHTML = this.history.map(item => {
      let eventClass = '';
      if (item.event.includes('BẬT')) eventClass = 'on';
      else if (item.event.includes('TẮT')) eventClass = 'off';
      else if (item.event.includes('TỰ ĐỘNG')) eventClass = 'auto';
      
      return `
        <div class="history-item">
          <span class="event ${eventClass}">${item.event}</span>
          <span class="time">${item.time}</span>
        </div>
      `;
    }).join('');
  }

  clear() {
    this.history = [];
    this.render();
  }
}
