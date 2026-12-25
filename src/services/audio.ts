class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(value: boolean): void {
    this.enabled = value;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay restriction — unlocked on next interaction
      });
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDice(): void {
    const offsets = [0, 0.06, 0.13, 0.21, 0.3];
    offsets.forEach((delay, idx) => {
      const base = 180 + (idx % 3) * 70 + Math.random() * 45;
      this.tone(base, 0.06, 'triangle', 0.09, delay, base * 0.65);
    });
  }

  public playStep(): void {
    this.tone(320, 0.055, 'sine', 0.06, 0, 220);
  }

  public playBuy(): void {
    this.tone(523.25, 0.09, 'triangle', 0.09, 0);
    this.tone(659.25, 0.11, 'triangle', 0.09, 0.07);
    this.tone(783.99, 0.18, 'sine', 0.08, 0.14);
  }

  public playCoins(): void {
    this.tone(1046.5, 0.08, 'sine', 0.07, 0);
    this.tone(1318.5, 0.14, 'sine', 0.07, 0.065);
  }

  public playPay(): void {
    this.tone(380, 0.1, 'triangle', 0.07, 0, 260);
    this.tone(240, 0.14, 'triangle', 0.06, 0.08, 170);
  }

  public playBuild(): void {
    this.tone(260, 0.08, 'square', 0.04, 0, 340);
    this.tone(392, 0.11, 'triangle', 0.08, 0.06, 520);
  }

  public playCard(): void {
    this.tone(440, 0.07, 'sine', 0.06, 0, 620);
    this.tone(660, 0.08, 'sine', 0.05, 0.06, 820);
  }

  public playBid(): void {
    this.tone(587.33, 0.06, 'triangle', 0.055, 0);
  }

  public playJail(): void {
    this.tone(520, 0.18, 'sawtooth', 0.045, 0, 330);
    this.tone(330, 0.22, 'sawtooth', 0.045, 0.18, 220);
    this.tone(520, 0.18, 'sawtooth', 0.04, 0.38, 300);
  }

  public playBankrupt(): void {
    this.tone(280, 0.22, 'sawtooth', 0.05, 0, 140);
    this.tone(200, 0.35, 'sawtooth', 0.05, 0.2, 95);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.45 : 0.16, 'triangle', 0.09, i * 0.11);
    });
  }

  public playDoubles(): void {
    this.tone(659.25, 0.09, 'sine', 0.07, 0);
    this.tone(880, 0.16, 'sine', 0.07, 0.08);
  }
}

export const soundEngine = new SoundEngine();
