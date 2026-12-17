import {
  buildTtsAnnouncementText,
  selectActiveAudioTarget,
  SIREN_PATTERN_CONFIG,
} from './audioPriority.js';

export class SirenAudioController {
  constructor() {
    this.audioCtx = null;
    this.unlocked = false;
    this.muted = false;
    this.activeTarget = null;
    this.activeNodes = new Set();
    this.timers = new Set();
    this.pendingResolvers = new Set();
    this.cycleToken = 0;
    this.isLoopRunning = false;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit() {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  getSnapshot() {
    return {
      unlocked: this.unlocked,
      muted: this.muted,
      activeSirenId: this.activeTarget?.siren_id || null,
      activeLevel: this.activeTarget?.audio_state || null,
      activeTtsText: this.activeTarget ? buildTtsAnnouncementText(this.activeTarget) : '',
      ttsSupported:
        typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined',
      audioSupported:
        typeof window !== 'undefined' &&
        Boolean(window.AudioContext || window.webkitAudioContext),
    };
  }

  ensureAudioContext() {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  clearPlaybackOnly() {
    this.cycleToken += 1;
    this.isLoopRunning = false;

    for (const timerId of this.timers) {
      clearTimeout(timerId);
    }
    this.timers.clear();

    for (const resolveFn of this.pendingResolvers) {
      resolveFn();
    }
    this.pendingResolvers.clear();

    for (const node of this.activeNodes) {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    this.activeNodes.clear();

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
  }

  scheduleTimeout(fn, delayMs) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, delayMs);
    this.timers.add(id);
    return id;
  }

  playToneSegment(frequencyHz, startOffsetSec, durationSec, sweepToHz = null) {
    const ctx = this.ensureAudioContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(frequencyHz, now);
    if (sweepToHz) {
      osc.frequency.linearRampToValueAtTime(sweepToHz, now + durationSec / 2);
      osc.frequency.linearRampToValueAtTime(frequencyHz, now + durationSec);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gain.gain.setValueAtTime(0.18, Math.max(now + 0.03, now + durationSec - 0.04));
    gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);

    this.activeNodes.add(osc);
    osc.onended = () => {
      this.activeNodes.delete(osc);
      try {
        gain.disconnect();
      } catch {
        // Ignore cleanup
      }
    };
  }

  waitStep(delayMs) {
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          this.pendingResolvers.delete(done);
          resolve();
        }
      };
      this.pendingResolvers.add(done);
      this.scheduleTimeout(done, delayMs);
    });
  }

  playPatternAsync(level) {
    const cfg = SIREN_PATTERN_CONFIG[level] || SIREN_PATTERN_CONFIG.TEST;

    if (cfg.mode === 'test') {
      this.playToneSegment(cfg.frequencyHz, 0, cfg.durationMs / 1000);
      return this.waitStep(cfg.durationMs + 80);
    }

    if (cfg.mode === 'intermittent') {
      const pulseSec = cfg.pulseDurationMs / 1000;
      const stepMs = cfg.pulseDurationMs + cfg.gapDurationMs;
      for (let i = 0; i < cfg.pulseCount; i += 1) {
        this.playToneSegment(cfg.frequencyHz, (i * stepMs) / 1000, pulseSec);
      }
      const totalMs = (cfg.pulseCount - 1) * stepMs + cfg.pulseDurationMs + 150;
      return this.waitStep(totalMs);
    }

    // AWAS: nada panjang terus-menerus
    this.playToneSegment(
      cfg.frequencyHz,
      0,
      cfg.durationMs / 1000,
      cfg.sweepHighHz
    );
    return this.waitStep(cfg.durationMs + 150);
  }

  speakIndonesianAsync(text) {
    if (!text) {
      return Promise.resolve();
    }
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      return this.waitStep(2000);
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          this.pendingResolvers.delete(finish);
          resolve();
        }
      };
      this.pendingResolvers.add(finish);

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'id-ID';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);
        // Fallback timeout jika browser gagal memanggil onend
        this.scheduleTimeout(finish, 9000);
      } catch {
        finish();
      }
    });
  }

  async unlockAndTest() {
    this.ensureAudioContext();
    this.unlocked = true;
    this.emit();

    await this.playPatternAsync('TEST');

    if (this.activeTarget && !this.muted && !this.isLoopRunning) {
      this.startLoop();
    }
  }

  setMuted(nextMuted) {
    const boolMuted = Boolean(nextMuted);
    if (this.muted === boolMuted) {
      return;
    }
    this.muted = boolMuted;
    if (boolMuted) {
      this.clearPlaybackOnly();
    } else if (this.unlocked && this.activeTarget) {
      this.startLoop();
    }
    this.emit();
  }

  stopAll() {
    this.muted = true;
    this.clearPlaybackOnly();
    this.emit();
  }

  syncTiles(tiles) {
    const nextTarget = selectActiveAudioTarget(tiles);
    const prevKey = this.activeTarget
      ? `${this.activeTarget.siren_id}:${this.activeTarget.audio_state}:${this.activeTarget.active_alert_id}:${this.activeTarget.active_message}`
      : null;
    const nextKey = nextTarget
      ? `${nextTarget.siren_id}:${nextTarget.audio_state}:${nextTarget.active_alert_id}:${nextTarget.active_message}`
      : null;

    this.activeTarget = nextTarget;

    if (!nextTarget) {
      this.clearPlaybackOnly();
      this.emit();
      return null;
    }

    if (prevKey !== nextKey) {
      this.clearPlaybackOnly();
      if (this.unlocked && !this.muted) {
        this.startLoop();
      }
    } else if (this.unlocked && !this.muted && !this.isLoopRunning) {
      this.startLoop();
    }

    this.emit();
    return nextTarget;
  }

  async startLoop() {
    if (!this.unlocked || this.muted || !this.activeTarget) {
      return;
    }

    const token = ++this.cycleToken;
    this.isLoopRunning = true;

    while (
      this.cycleToken === token &&
      this.unlocked &&
      !this.muted &&
      this.activeTarget
    ) {
      const target = this.activeTarget;
      await this.playPatternAsync(target.audio_state);
      if (this.cycleToken !== token || this.muted || !this.activeTarget) {
        break;
      }

      const ttsText = buildTtsAnnouncementText(target);
      await this.speakIndonesianAsync(ttsText);
      if (this.cycleToken !== token || this.muted || !this.activeTarget) {
        break;
      }

      await this.waitStep(1500);
    }

    if (this.cycleToken === token) {
      this.isLoopRunning = false;
    }
  }
}

export const sirenAudioController = new SirenAudioController();
