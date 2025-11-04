// theme.js - Quản lý giao diện Dark/Light mode
export class ThemeManager {
  constructor() {
    this.themeToggle = document.getElementById('theme-toggle');
    this.currentTheme = localStorage.getItem('theme') || 'light';
    
    this.init();
  }

  init() {
    document.documentElement.setAttribute('data-theme', this.currentTheme);
    this.updateIcon(this.currentTheme);
    
    this.themeToggle.addEventListener('click', () => {
      this.toggle();
    });
  }

  toggle() {
    const next = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.currentTheme = next;
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    this.updateIcon(next);
  }

  updateIcon(theme) {
    this.themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
}
