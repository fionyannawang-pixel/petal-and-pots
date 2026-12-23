import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class ShopAudio {
  public manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private bgmRetryTimer: number | null = null;
  private isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  private fallbackBgm: HTMLAudioElement | null = null;

  constructor() {
    let initialMuted = false;
    try {
      const raw = globalThis.localStorage?.getItem('petal_pots_mute');
      if (raw === 'true') initialMuted = true;
    } catch {
      // ignore storage read errors in restricted iframes
    }
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muted: initialMuted,
      muteStorageKey: 'petal_pots_mute',
    });
    this.preloadBgm();
  }

  private clearBgmRetry(): void {
    if (this.bgmRetryTimer !== null) {
      window.clearTimeout(this.bgmRetryTimer);
      this.bgmRetryTimer = null;
    }
  }

  private async preloadBgm(): Promise<void> {
    if (this.isFileProtocol) {
      const el = new Audio('assets/audio/bgm_cozy.mp3');
      el.loop = true;
      el.volume = 0.36;
      el.muted = this.manager.isMuted();
      this.fallbackBgm = el;
      this.bgmLoaded = true;
      return;
    }
    const res = await this.manager.load({
      cozy_bgm: 'assets/audio/bgm_cozy.mp3',
    });
    if (res.loaded.includes('cozy_bgm')) {
      this.bgmLoaded = true;
    }
  }

  public unlockAndStartBgm(): void {
    if (this.manager.isMuted()) {
      this.clearBgmRetry();
      this.manager.stopBgm(0);
      this.bgmStarted = false;
      if (this.fallbackBgm) {
        this.fallbackBgm.muted = true;
        this.fallbackBgm.pause();
      }
      return;
    }
    void this.manager.unlock();
    if (this.isFileProtocol) {
      if (this.fallbackBgm && !this.bgmStarted) {
        this.fallbackBgm.muted = false;
        this.fallbackBgm
          .play()
          .then(() => {
            if (this.manager.isMuted()) {
              this.fallbackBgm?.pause();
              this.bgmStarted = false;
              return;
            }
            this.bgmStarted = true;
          })
          .catch(() => {
            // Will retry on next user gesture if blocked
          });
      }
      return;
    }
    if (this.bgmLoaded && !this.bgmStarted) {
      this.clearBgmRetry();
      this.bgmStarted = true;
      this.manager.playBgm('cozy_bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    } else if (!this.bgmStarted && this.bgmRetryTimer === null) {
      // Retry shortly if still decoding
      this.bgmRetryTimer = window.setTimeout(() => {
        this.bgmRetryTimer = null;
        if (!this.manager.isMuted() && this.bgmLoaded && !this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm('cozy_bgm', { loop: true, volume: 0.36, fadeMs: 600 });
        }
      }, 800);
    }
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    try {
      globalThis.localStorage?.setItem('petal_pots_mute', muted ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
    if (muted) {
      this.clearBgmRetry();
      this.manager.stopBgm(0);
      this.manager.setBgmVolume(0);
      this.manager.setSfxVolume(0);
      this.bgmStarted = false;
      if (this.fallbackBgm) {
        this.fallbackBgm.muted = true;
        this.fallbackBgm.pause();
      }
      const ctx = this.manager.context;
      if (ctx && ctx.state === 'running') {
        void ctx.suspend().catch(() => {});
      }
    } else {
      this.manager.setBgmVolume(0.34);
      this.manager.setSfxVolume(0.65);
      if (this.fallbackBgm) {
        this.fallbackBgm.muted = false;
      }
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.22,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTap(): void {
    this.playTone(420, 0.06, 'triangle', 0.16, 0, 290);
  }

  public playPlant(): void {
    this.playTone(190, 0.08, 'triangle', 0.22, 0, 120);
    this.playTone(460, 0.12, 'sine', 0.15, 0.05, 620);
  }

  public playWater(): void {
    this.playTone(520, 0.09, 'sine', 0.16, 0, 740);
    this.playTone(680, 0.1, 'sine', 0.15, 0.06, 980);
    this.playTone(860, 0.11, 'sine', 0.12, 0.12, 1120);
  }

  public playHarvest(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.18, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.18, 0.06);
    this.playTone(783.99, 0.16, 'sine', 0.2, 0.12);
    this.playTone(1046.5, 0.22, 'sine', 0.16, 0.18);
  }

  public playCraft(): void {
    this.playTone(392, 0.14, 'triangle', 0.16, 0);
    this.playTone(493.88, 0.14, 'triangle', 0.16, 0.07);
    this.playTone(587.33, 0.18, 'sine', 0.18, 0.14);
    this.playTone(783.99, 0.26, 'sine', 0.2, 0.21);
  }

  public playCoin(): void {
    this.playTone(987.77, 0.09, 'sine', 0.2, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.22, 0.07);
  }

  public playBell(): void {
    this.playTone(1174.66, 0.28, 'sine', 0.16, 0);
    this.playTone(1567.98, 0.35, 'sine', 0.14, 0.09);
  }

  public playPotion(): void {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'sine', 0.14, idx * 0.055);
    });
  }

  public playWarning(): void {
    this.playTone(310, 0.14, 'triangle', 0.18, 0, 260);
    this.playTone(250, 0.18, 'triangle', 0.16, 0.15, 220);
  }

  public playDayEnd(): void {
    this.playTone(523.25, 0.25, 'sine', 0.15, 0);
    this.playTone(440, 0.25, 'sine', 0.15, 0.18);
    this.playTone(392, 0.35, 'sine', 0.16, 0.36);
  }

  public playRibbon(): void {
    this.playTone(620, 0.08, 'triangle', 0.18, 0, 880);
    this.playTone(880, 0.11, 'sine', 0.14, 0.04, 1180);
  }

  public playPerfect(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.18, i * 0.055);
    });
  }

  public playCombo(combo: number): void {
    const base = 520 + Math.min(combo, 8) * 55;
    this.playTone(base, 0.12, 'triangle', 0.18, 0, base * 1.25);
    this.playTone(base * 1.5, 0.18, 'sine', 0.16, 0.06);
  }

  public playRareBloom(): void {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.24, 'sine', 0.17, i * 0.065);
    });
  }

  public playUpgrade(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.18, i * 0.06);
    });
  }
}

export const shopAudio = new ShopAudio();
