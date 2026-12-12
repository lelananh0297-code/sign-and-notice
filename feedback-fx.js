/**
 * SIGN AND NOTICE ACADEMY - Sound Effects, Floating Points & Celebration Fireworks
 * Uses Web Audio API (no external audio files) and canvas-confetti.
 */
(function () {
  let audioCtx = null;
  let isMuted = false;

  function getCtx() {
    if (isMuted) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, startOffset, duration, type = 'sine', volume = 0.14) {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCorrectSound() {
    playTone(587.33, 0, 0.14, 'triangle', 0.16); // D5
    playTone(880.0, 0.09, 0.24, 'triangle', 0.18); // A5
  }

  function playWrongSound() {
    playTone(240, 0, 0.16, 'sawtooth', 0.08);
    playTone(175, 0.12, 0.24, 'sawtooth', 0.07);
  }

  function playCelebrationSound() {
    playTone(523.25, 0, 0.14, 'triangle', 0.15); // C5
    playTone(659.25, 0.1, 0.14, 'triangle', 0.15); // E5
    playTone(783.99, 0.2, 0.14, 'triangle', 0.16); // G5
    playTone(1046.5, 0.3, 0.38, 'triangle', 0.18); // C6
  }

  function showFloatingPoints(points, streak = 1) {
    const el = document.createElement('div');
    el.className = 'tsa-float-points';
    el.innerHTML =
      streak >= 2
        ? `+${points} điểm <span class="ml-1 text-amber-200">🔥 Chuỗi ${streak}</span>`
        : `+${points} điểm ✨`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }

  function launchFireworks(pct) {
    if (typeof window.confetti !== 'function') return;
    if (pct >= 80) {
      const end = Date.now() + 1400;
      const colors = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      (function frame() {
        window.confetti({
          particleCount: 5,
          angle: 60,
          spread: 60,
          origin: { x: 0.1, y: 0.7 },
          colors
        });
        window.confetti({
          particleCount: 5,
          angle: 120,
          spread: 60,
          origin: { x: 0.9, y: 0.7 },
          colors
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    } else if (pct >= 50) {
      window.confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.65 }
      });
    }
  }

  function getResultEvaluation(pct) {
    if (pct >= 90) {
      return {
        title: 'Xuất sắc tuyệt đối!',
        message: 'Trí nhớ và phản xạ tiếng Anh của bạn quá đỉnh! Hãy tiếp tục giữ phong độ này nhé.',
        badgeClass: 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md',
        illustration: `<svg viewBox="0 0 120 120" class="w-28 h-28 mx-auto drop-shadow-md">
          <circle cx="60" cy="60" r="54" fill="#FEF3C7"/>
          <path d="M38 34 H82 V58 C82 72 72 82 60 82 C48 82 38 72 38 58 Z" fill="#F59E0B"/>
          <path d="M38 40 H26 C26 56 32 62 38 62 M82 40 H94 C94 56 88 62 82 62" stroke="#D97706" stroke-width="5" fill="none" stroke-linecap="round"/>
          <rect x="54" y="82" width="12" height="14" fill="#D97706"/>
          <rect x="42" y="96" width="36" height="8" rx="4" fill="#B45309"/>
          <polygon points="60,44 64,53 74,54 66,60 68,70 60,65 52,70 54,60 46,54 56,53" fill="#FFFBEB"/>
        </svg>`
      };
    }
    if (pct >= 70) {
      return {
        title: 'Rất tốt! Làm chủ kiến thức',
        message: 'Bạn đã nắm vững phần lớn từ vựng và biển báo. Ôn lại vài câu sai là đạt 100% ngay!',
        badgeClass: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md',
        illustration: `<svg viewBox="0 0 120 120" class="w-28 h-28 mx-auto drop-shadow-md">
          <circle cx="60" cy="60" r="54" fill="#D1FAE5"/>
          <circle cx="60" cy="54" r="28" fill="#10B981"/>
          <path d="M47 54 L56 63 L74 45" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M46 80 L40 104 L55 96 L60 104 L65 96 L80 104 L74 80" fill="#059669"/>
        </svg>`
      };
    }
    if (pct >= 50) {
      return {
        title: 'Khá lắm! Đang tiến bộ rõ rệt',
        message: 'Bạn đã vượt qua mức trung bình. Thử làm lại thêm một lượt để nâng điểm lên trên 80% nhé!',
        badgeClass: 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md',
        illustration: `<svg viewBox="0 0 120 120" class="w-28 h-28 mx-auto drop-shadow-md">
          <circle cx="60" cy="60" r="54" fill="#DBEAFE"/>
          <path d="M60 22 L72 52 L92 64 L72 72 L60 98 L48 72 L28 64 L48 52 Z" fill="#3B82F6"/>
          <circle cx="60" cy="60" r="10" fill="#EFF6FF"/>
        </svg>`
      };
    }
    return {
      title: 'Cố gắng lên nhé!',
      message: 'Đừng nản lòng! Hãy xem lại phần Biển báo hoặc Flashcards rồi thử sức lại ngay.',
      badgeClass: 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md',
      illustration: `<svg viewBox="0 0 120 120" class="w-28 h-28 mx-auto drop-shadow-md">
        <circle cx="60" cy="60" r="54" fill="#FFE4E6"/>
        <path d="M60 26 C44 26 34 38 34 54 C34 72 60 94 60 94 C60 94 86 72 86 54 C86 38 76 26 60 26 Z" fill="#F43F5E"/>
        <path d="M52 54 L60 44 L68 54 M60 44 V68" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>`
    };
  }

  window.TSAFX = {
    playCorrectSound,
    playWrongSound,
    playCelebrationSound,
    showFloatingPoints,
    launchFireworks,
    getResultEvaluation,
    isMuted: () => isMuted,
    toggleMute() {
      isMuted = !isMuted;
      return isMuted;
    }
  };
})();
