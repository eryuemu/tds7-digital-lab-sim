class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private buzzerOsc: OscillatorNode | null = null;
  private buzzerGain: GainNode | null = null;
  private speakerOsc: OscillatorNode | null = null;
  private speakerGain: GainNode | null = null;
  public enabled = false;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.028);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.032);
  }

  public updateContinuous(params: { buzzerOn: boolean; alarmOn: boolean; speakerFreq: number }) {
    if (!this.enabled) {
      this.stopAll();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Buzzer / Alarm tone
    const shouldBuzz = params.buzzerOn || params.alarmOn;
    if (shouldBuzz) {
      if (!this.buzzerOsc) {
        this.buzzerOsc = ctx.createOscillator();
        this.buzzerGain = ctx.createGain();
        this.buzzerOsc.type = 'square';
        this.buzzerOsc.connect(this.buzzerGain);
        this.buzzerGain.connect(ctx.destination);
        this.buzzerOsc.start();
      }
      this.buzzerOsc.frequency.setValueAtTime(params.alarmOn ? 2200 : 1480, ctx.currentTime);
      this.buzzerGain?.gain.setTargetAtTime(0.045, ctx.currentTime, 0.015);
    } else if (this.buzzerGain) {
      this.buzzerGain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    }

    // AC Speaker audible range (20Hz..16kHz)
    const audibleFreq = params.speakerFreq >= 20 && params.speakerFreq <= 12000 ? params.speakerFreq : 0;
    if (audibleFreq > 0) {
      if (!this.speakerOsc) {
        this.speakerOsc = ctx.createOscillator();
        this.speakerGain = ctx.createGain();
        this.speakerOsc.type = 'sawtooth';
        this.speakerOsc.connect(this.speakerGain);
        this.speakerGain.connect(ctx.destination);
        this.speakerOsc.start();
      }
      this.speakerOsc.frequency.setValueAtTime(audibleFreq, ctx.currentTime);
      this.speakerGain?.gain.setTargetAtTime(0.03, ctx.currentTime, 0.015);
    } else if (this.speakerGain) {
      this.speakerGain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    }
  }

  public stopAll() {
    if (this.buzzerGain && this.ctx) {
      this.buzzerGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
  }
}

export const labAudio = new LabAudioEngine();
