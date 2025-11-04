// chart.js - Quản lý biểu đồ thời gian thực
export class ChartManager {
  constructor(canvasId) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    this.chartData = {
      labels: [],
      datasets: [{
        label: 'Ánh sáng',
        data: [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      }]
    };

    this.chart = new Chart(ctx, {
      type: 'line',
      data: this.chartData,
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 1000,
            ticks: { stepSize: 100 }
          },
          x: {
            display: true,
            ticks: { maxTicksLimit: 10 }
          }
        },
        animation: { duration: 300 }
      }
    });
  }

  update(lightValue) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
    
    // Convert 0/1 to analog-like value
    let displayValue = lightValue;
    if (typeof lightValue !== 'undefined') {
      if (lightValue === 0) {
        // Sáng: 700-900
        displayValue = 700 + Math.floor(Math.random() * 200);
      } else if (lightValue === 1) {
        // Tối: 100-300
        displayValue = 100 + Math.floor(Math.random() * 200);
      }
    }
    
    this.chartData.labels.push(timeStr);
    this.chartData.datasets[0].data.push(displayValue);
    
    // Keep last 20 points
    if (this.chartData.labels.length > 20) {
      this.chartData.labels.shift();
      this.chartData.datasets[0].data.shift();
    }
    
    this.chart.update('none');
  }
}
