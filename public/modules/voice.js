// voice.js - Điều khiển giọng nói
export class VoiceController {
  constructor(onCommand) {
    this.onCommand = onCommand;
    this.recognition = null;
    this.isListening = false;
    
    this.btnVoice = document.getElementById('btn-voice');
    this.voiceStatus = document.getElementById('voice-status');
    this.voiceTranscript = document.getElementById('voice-transcript');
    // New UI elements for improved listening feedback
    this.voiceControl = document.getElementById('voice-control');
    this.voiceRing = document.getElementById('voice-ring');
    this.voiceDot = document.getElementById('voice-dot');
    
    this.initRecognition();
  }

  initRecognition() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      this.voiceStatus.innerHTML = '❌ Trình duyệt không hỗ trợ điều khiển giọng nói.<br>Dùng Chrome/Edge để sử dụng tính năng này.';
      this.btnVoice.disabled = true;
      this.btnVoice.style.opacity = '0.5';
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.lang = 'vi-VN';
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    
    this.recognition.onstart = () => {
      this.isListening = true;
      // Toggle visual states (prefer wrapper if available)
      if (this.voiceControl) {
        this.voiceControl.classList.add('listening');
        this.voiceControl.setAttribute('aria-live', 'assertive');
      } else {
        this.btnVoice.classList.add('listening');
      }
      this.btnVoice.setAttribute('aria-pressed', 'true');
      this.btnVoice.innerHTML = '<span class="btn-icon">🔴</span><span>Đang nghe...</span>';
      this.voiceStatus.textContent = '🎤 Đang lắng nghe — hệ thống đang thu âm. Nói lệnh bây giờ.';
      this.voiceTranscript.textContent = '';
    };
    
    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      this.voiceTranscript.textContent = `"${transcript}"`;
      this.processCommand(transcript);
    };
    
    this.recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      this.voiceStatus.textContent = `❌ Lỗi: ${event.error}`;
      if (this.voiceControl) this.voiceControl.classList.remove('listening');
      this.btnVoice.setAttribute('aria-pressed', 'false');
      this.btnVoice.innerHTML = '<span class="btn-icon">🎤</span><span>Nhấn để nói</span>';
      this.isListening = false;
    };
    
    this.recognition.onend = () => {
      this.isListening = false;
      if (this.voiceControl) {
        this.voiceControl.classList.remove('listening');
        this.voiceControl.setAttribute('aria-live', 'polite');
      } else {
        this.btnVoice.classList.remove('listening');
      }
      this.btnVoice.setAttribute('aria-pressed', 'false');
      this.btnVoice.innerHTML = '<span class="btn-icon">🎤</span><span>Nhấn để nói</span>';
      if (!this.voiceStatus.textContent.includes('❌')) {
        setTimeout(() => {
          this.voiceStatus.textContent = 'Hỗ trợ: "Bật đèn", "Tắt đèn", "Bật đèn sau 30 giây", "Tắt đèn sau 5 phút", "Hủy hẹn giờ"';
        }, 2500);
      }
    };
    
    const clickTarget = this.voiceControl || this.btnVoice;
    if (clickTarget) {
      clickTarget.addEventListener('click', () => {
        if (this.isListening) {
          try { this.recognition.stop(); } catch (e) { console.warn(e); }
        } else {
          try {
            this.recognition.start();
            this.hapticFeedback();
          } catch (e) {
            console.error('Failed to start recognition:', e);
            this.voiceStatus.textContent = '❌ Không thể bật microphone.';
          }
        }
      });
    }
  }

  processCommand(transcript) {
    transcript = transcript.trim().toLowerCase();
    
    // Timer patterns
    const timerPatterns = [
      /^(bật|mở|tắt|đóng)\s*(đèn)?\s*sau\s*(\d+)\s*(giây|phút|giờ)$/i,
      /^sau\s*(\d+)\s*(giây|phút|giờ)\s*(bật|mở|tắt|đóng)\s*(đèn)?$/i,
      /^turn\s+(on|off)\s+(after|in)\s+(\d+)\s+(second|minute|hour)s?$/i,
      /^(on|off)\s+(after|in)\s+(\d+)\s+(second|minute|hour)s?$/i
    ];
    
    // Check timer patterns
    for (let pattern of timerPatterns) {
      const match = transcript.match(pattern);
      if (match) {
        const result = this.parseTimerCommand(match, pattern, timerPatterns);
        if (result && this.onCommand) {
          this.onCommand({
            type: 'timer',
            action: result.action,
            hours: result.hours,
            minutes: result.minutes,
            seconds: result.seconds,
            amount: result.amount,
            unit: result.unitText
          });
        }
        return;
      }
    }
    
    // Basic commands
    const command = this.parseBasicCommand(transcript);
    if (command && this.onCommand) {
      this.onCommand(command);
    }
  }

  parseTimerCommand(match, pattern, timerPatterns) {
    let action, amount, unit;
    
    if (pattern === timerPatterns[0]) {
      action = match[1];
      amount = parseInt(match[3]);
      unit = match[4];
    } else if (pattern === timerPatterns[1]) {
      amount = parseInt(match[1]);
      unit = match[2];
      action = match[3];
    } else if (pattern === timerPatterns[2]) {
      action = match[1];
      amount = parseInt(match[3]);
      unit = match[4];
    } else if (pattern === timerPatterns[3]) {
      action = match[1];
      amount = parseInt(match[3]);
      unit = match[4];
    }
    
    let hours = 0, minutes = 0, seconds = 0;
    
    if (unit.includes('giây') || unit.includes('second')) {
      seconds = amount;
    } else if (unit.includes('phút') || unit.includes('minute')) {
      minutes = amount;
    } else if (unit.includes('giờ') || unit.includes('hour')) {
      hours = amount;
    }
    
    const isOn = action.match(/bật|mở|on/i);
    const actionCmd = isOn ? 'ON' : 'OFF';
    const unitText = unit.includes('giây') || unit.includes('second') ? 'giây' :
                     unit.includes('phút') || unit.includes('minute') ? 'phút' : 'giờ';
    
    return { action: actionCmd, hours, minutes, seconds, amount, unitText };
  }

  parseBasicCommand(transcript) {
    if (/^(bật đèn|mở đèn|sáng đèn)$/i.test(transcript)) {
      return { type: 'control', action: 'ON' };
    } else if (/^(tắt đèn|đóng đèn|tối đèn)$/i.test(transcript)) {
      return { type: 'control', action: 'OFF' };
    } else if (/^(turn on|on)$/i.test(transcript)) {
      return { type: 'control', action: 'ON' };
    } else if (/^(turn off|off)$/i.test(transcript)) {
      return { type: 'control', action: 'OFF' };
    } else if (/tự động|automatic|auto/i.test(transcript)) {
      return { type: 'control', action: 'AUTO' };
    } else if (/trạng thái|status/i.test(transcript)) {
      return { type: 'status' };
    } else if (/hủy hẹn giờ|hủy|cancel timer|cancel/i.test(transcript)) {
      return { type: 'cancel' };
    }
    
    this.voiceStatus.textContent = '❓ Không hiểu lệnh. VD: "Bật đèn", "Bật đèn sau 30 giây"';
    this.speak('Xin lỗi, tôi không hiểu lệnh này');
    return null;
  }

  speak(text) {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      utterance.rate = 1.1;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }

  hapticFeedback() {
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }
  }

  updateStatus(message) {
    this.voiceStatus.textContent = message;
  }
}
