import { LevelId } from '../types/legal';

export type MusicMood =
  | 'alley_noir'
  | 'vault_mystery'
  | 'court_solemn'
  | 'suspense'
  | 'intense'
  | 'triumph';

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isMuted = false;
  private ambientActive = false;
  private currentLevel: LevelId = 1;
  private inTrial = false;
  private moodOverride: MusicMood | null = null;
  private tensionLevel = 0; // 0..1 ramps suspense layer during UV/scope/proximity

  private musicTimer: number | null = null;
  private musicStep = 0;
  private voiceNodes: AudioNode[] = [];
  private voiceTimeouts: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master dynamics compressor prevents clipping across music + sfx + voice
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.92;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 0.78;

      this.musicGain.connect(compressor);
      this.sfxGain.connect(compressor);
      this.voiceGain.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.09;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.92, this.ctx.currentTime, 0.08);
    }
    if (muted) {
      this.stopDialogVoice();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public startAmbient() {
    if (this.ambientActive) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    this.ambientActive = true;

    // Rain / room-tone ambient bed
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = this.getNoiseBuffer(ctx);
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 920;
    rainFilter.Q.value = 0.65;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = this.currentLevel === 1 ? 0.16 : 0.025;

    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.musicGain);
    rainSource.start();

    // Adaptive 8th-note noir music sequencer (250ms per tick = ~120 BPM)
    this.musicStep = 0;
    this.scheduleMusicBeat();
    this.musicTimer = window.setInterval(() => {
      if (!this.isMuted) {
        this.scheduleMusicBeat();
      }
    }, 250);
  }

  public setSceneContext(level: LevelId, inTrial: boolean) {
    this.currentLevel = level;
    this.inTrial = inTrial;
    if (this.ctx && this.rainGain) {
      // Rain audible outdoors in Stage 1 alley, quiet room air in Stages 2 & 3
      const targetRain = level === 1 ? 0.16 : 0.022;
      this.rainGain.gain.setTargetAtTime(targetRain, this.ctx.currentTime, 0.35);
    }
  }

  public setMusicMood(mood: MusicMood | null) {
    this.moodOverride = mood;
  }

  public setTensionLevel(level: number) {
    this.tensionLevel = Math.max(0, Math.min(1, level));
  }

  private resolveEffectiveMood(): MusicMood {
    if (this.moodOverride) return this.moodOverride;
    if (this.inTrial) return 'intense';
    if (this.tensionLevel >= 0.72) return 'suspense';
    if (this.currentLevel === 1) return 'alley_noir';
    if (this.currentLevel === 2) return 'vault_mystery';
    return 'court_solemn';
  }

  private scheduleMusicBeat() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    const subStep = this.musicStep % 32; // 4 bars of 8th-notes
    this.musicStep++;

    const isQuarterBeat = subStep % 2 === 0;
    const quarterIndex = Math.floor(subStep / 2); // 0..15
    const bar = Math.floor(quarterIndex / 4); // 0..3
    const mood = this.resolveEffectiveMood();

    // Harmonic progression (Dm9 -> Gm7 -> Bbmaj7 -> A7alt)
    const bassRoots = [73.42, 98.0, 58.27, 55.0]; // D2, G2, Bb1, A1
    const fifths = [110.0, 146.83, 87.31, 82.41];
    const chordSets = [
      [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [110.0, 138.59, 196.0, 261.63] // A7(#9)
    ];

    // Overlay subtle suspense pulse whenever tensionLevel > 0.25 in exploration modes
    if (
      this.tensionLevel > 0.25 &&
      mood !== 'suspense' &&
      mood !== 'intense' &&
      mood !== 'triumph' &&
      subStep % 4 === 0
    ) {
      const pulse = ctx.createOscillator();
      const pg = ctx.createGain();
      pulse.type = 'sine';
      pulse.frequency.setValueAtTime(62, now);
      pulse.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      pg.gain.setValueAtTime(0.06 * this.tensionLevel, now);
      pg.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      pulse.connect(pg);
      pg.connect(this.musicGain);
      pulse.start(now);
      pulse.stop(now + 0.18);
    }

    if (mood === 'intense') {
      // Intense courtroom showdown / action ostinato: driving 8th-note cello pulse + staccato strings + snare tick
      const drivingNotes = [73.42, 73.42, 110.0, 87.31, 98.0, 98.0, 146.83, 110.0];
      const freq = subStep % 8 === 6 ? bassRoots[bar] * 1.5 : drivingNotes[subStep % drivingNotes.length];
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(subStep % 4 === 0 ? 780 : 480, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(subStep % 4 === 0 ? 0.16 : 0.095, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.24);

      // Sharp percussive backbeat tick on 2 & 4
      if (subStep % 4 === 2) {
        const tick = ctx.createBufferSource();
        tick.buffer = this.getNoiseBuffer(ctx);
        const bpf = ctx.createBiquadFilter();
        bpf.type = 'bandpass';
        bpf.frequency.value = 2800;
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(0.065, now);
        tg.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
        tick.connect(bpf);
        bpf.connect(tg);
        tg.connect(this.musicGain);
        tick.start(now);
        tick.stop(now + 0.07);
      }

      // Dramatic downbeat string stab
      if (isQuarterBeat && quarterIndex % 4 === 0) {
        chordSets[bar].slice(0, 3).forEach((f, idx) => {
          const sOsc = ctx.createOscillator();
          const sFilter = ctx.createBiquadFilter();
          const sg = ctx.createGain();
          sOsc.type = 'sawtooth';
          sOsc.frequency.value = f;
          sFilter.type = 'lowpass';
          sFilter.frequency.value = 1150;
          sg.gain.setValueAtTime(0.001, now + idx * 0.015);
          sg.gain.linearRampToValueAtTime(0.055, now + 0.08);
          sg.gain.exponentialRampToValueAtTime(0.0005, now + 1.4);
          sOsc.connect(sFilter);
          sFilter.connect(sg);
          sg.connect(this.musicGain!);
          sOsc.start(now + idx * 0.015);
          sOsc.stop(now + 1.45);
        });
      }
      return;
    }

    if (mood === 'suspense') {
      // Suspense / investigation tension: double-heartbeat sub + eerie minor-second/tritone shimmer
      if (subStep % 8 === 0 || subStep % 8 === 2) {
        const hb = ctx.createOscillator();
        const hg = ctx.createGain();
        hb.type = 'sine';
        hb.frequency.setValueAtTime(subStep % 8 === 0 ? 68 : 56, now);
        hb.frequency.exponentialRampToValueAtTime(32, now + 0.16);
        hg.gain.setValueAtTime(subStep % 8 === 0 ? 0.16 : 0.11, now);
        hg.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
        hb.connect(hg);
        hg.connect(this.musicGain);
        hb.start(now);
        hb.stop(now + 0.2);
      }

      // Eerie high tension piano / celesta pings (D - Eb - A - Bb)
      if (subStep % 4 === 1 || subStep % 8 === 5) {
        const suspenseNotes = [587.33, 622.25, 440.0, 466.16, 830.61];
        const f = suspenseNotes[(subStep + bar) % suspenseNotes.length];
        const pOsc = ctx.createOscillator();
        const pg = ctx.createGain();
        pOsc.type = 'sine';
        pOsc.frequency.value = f;
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.045, now + 0.02);
        pg.gain.exponentialRampToValueAtTime(0.0004, now + 0.65);
        pOsc.connect(pg);
        pg.connect(this.musicGain);
        pOsc.start(now);
        pOsc.stop(now + 0.68);
      }

      // Low trembling drone on bar start
      if (subStep % 8 === 0) {
        [73.42, 103.83].forEach((f, idx) => {
          const dOsc = ctx.createOscillator();
          const lpf = ctx.createBiquadFilter();
          const dg = ctx.createGain();
          dOsc.type = 'triangle';
          dOsc.frequency.value = f;
          lpf.type = 'lowpass';
          lpf.frequency.setValueAtTime(240 + this.tensionLevel * 320, now);
          dg.gain.setValueAtTime(0.001, now);
          dg.gain.linearRampToValueAtTime(0.08 - idx * 0.025, now + 0.45);
          dg.gain.exponentialRampToValueAtTime(0.0005, now + 1.9);
          dOsc.connect(lpf);
          lpf.connect(dg);
          dg.connect(this.musicGain!);
          dOsc.start(now);
          dOsc.stop(now + 1.95);
        });
      }
      return;
    }

    if (mood === 'triumph') {
      // Resolved major-7 victory theme: warm brass/strings & hopeful arpeggio
      const winRoots = [130.81, 164.81, 196.0, 261.63]; // C3, E3, G3, C4
      const winChords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0] // G6
      ];
      if (isQuarterBeat) {
        const arp = winChords[bar];
        const note = arp[quarterIndex % arp.length];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.075, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.55);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.58);
      }
      if (subStep % 8 === 0) {
        winChords[bar].forEach((f, idx) => {
          const pad = ctx.createOscillator();
          const pg = ctx.createGain();
          pad.type = 'sine';
          pad.frequency.value = idx === 0 ? winRoots[bar] : f;
          pg.gain.setValueAtTime(0.001, now + idx * 0.03);
          pg.gain.linearRampToValueAtTime(0.055, now + 0.25);
          pg.gain.exponentialRampToValueAtTime(0.0004, now + 1.85);
          pad.connect(pg);
          pg.connect(this.musicGain!);
          pad.start(now + idx * 0.03);
          pad.stop(now + 1.9);
        });
      }
      return;
    }

    // All remaining modes advance on quarter beats cleanly
    if (!isQuarterBeat) return;

    if (mood === 'court_solemn') {
      // Solemn & reflective/sad minor chord sustain + lonely descending weeping piano line
      const sadMelody = [349.23, 329.63, 293.66, 261.63, 293.66, 261.63, 220.0, 196.0];
      if (quarterIndex % 2 === 0) {
        const mOsc = ctx.createOscillator();
        const mg = ctx.createGain();
        mOsc.type = 'sine';
        mOsc.frequency.value = sadMelody[(quarterIndex / 2) % sadMelody.length];
        mg.gain.setValueAtTime(0.001, now);
        mg.gain.linearRampToValueAtTime(0.058, now + 0.06);
        mg.gain.exponentialRampToValueAtTime(0.0004, now + 0.95);
        mOsc.connect(mg);
        mg.connect(this.musicGain);
        mOsc.start(now);
        mOsc.stop(now + 1.0);
      }
      if (quarterIndex % 4 === 0) {
        [bassRoots[bar] * 2, chordSets[bar][1], chordSets[bar][2]].forEach((f) => {
          const osc = ctx.createOscillator();
          const lpf = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = f;
          lpf.type = 'lowpass';
          lpf.frequency.value = 500;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.055, now + 0.45);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 1.95);
          osc.connect(lpf);
          lpf.connect(g);
          g.connect(this.musicGain!);
          osc.start(now);
          osc.stop(now + 2.0);
        });
      }
      return;
    }

    if (mood === 'alley_noir') {
      // Stage 1: Moody Noir Jazz / Rainy Alley (upright bass + soft Rhodes chords + brushed ride)
      if (quarterIndex % 2 === 0) {
        const bassNote = quarterIndex % 4 === 0 ? bassRoots[bar] : fifths[bar];
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bassNote;
        lpf.type = 'lowpass';
        lpf.frequency.value = 280;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.7);
      }

      if (quarterIndex % 4 === 0) {
        chordSets[bar].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.0008, now + i * 0.045);
          g.gain.linearRampToValueAtTime(0.048, now + 0.22 + i * 0.04);
          g.gain.exponentialRampToValueAtTime(0.0004, now + 1.9);
          osc.connect(g);
          g.connect(this.musicGain!);
          osc.start(now + i * 0.045);
          osc.stop(now + 2.0);
        });
      }

      if (quarterIndex % 2 === 1) {
        const brush = ctx.createBufferSource();
        brush.buffer = this.getNoiseBuffer(ctx);
        const hpf = ctx.createBiquadFilter();
        hpf.type = 'highpass';
        hpf.frequency.value = 4200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.022, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
        brush.connect(hpf);
        hpf.connect(g);
        g.connect(this.musicGain);
        brush.start(now);
        brush.stop(now + 0.1);
      }
    } else {
      // Stage 2: Records Vault — Investigative mystery clockwork marimba + deep pad
      const arpNotes = chordSets[bar];
      const arpFreq = arpNotes[quarterIndex % arpNotes.length] * (quarterIndex % 2 === 0 ? 1 : 2);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = arpFreq;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.32);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.35);

      if (quarterIndex % 4 === 0) {
        const pad = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const pg = ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.value = bassRoots[bar] * 2;
        lpf.type = 'lowpass';
        lpf.frequency.value = 340;
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.09, now + 0.4);
        pg.gain.exponentialRampToValueAtTime(0.0005, now + 1.9);
        pad.connect(lpf);
        lpf.connect(pg);
        pg.connect(this.musicGain);
        pad.start(now);
        pad.stop(now + 1.95);
      }
    }
  }

  /**
   * Expressive procedural character dialog vocal cadence (pitched by role/speaker).
   */
  public playDialogVoice(
    speaker: string,
    role: string,
    text: string,
    mood?: 'tense' | 'sorrow' | 'action' | 'triumph'
  ) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain || !this.musicGain) return;

    this.stopDialogVoice();

    const lowerSpeaker = `${speaker} ${role}`.toLowerCase();
    let baseFreq = 135;
    let wave: OscillatorType = 'triangle';
    let speedMs = 92;

    if (lowerSpeaker.includes('vance') || lowerSpeaker.includes('judge')) {
      baseFreq = 168; // Commanding female judge alto
      wave = 'triangle';
      speedMs = 105;
    } else if (
      lowerSpeaker.includes('maya') ||
      lowerSpeaker.includes('elena') ||
      lowerSpeaker.includes('evelyn') ||
      lowerSpeaker.includes('clerk')
    ) {
      baseFreq = 212; // Clear expressive female voice
      wave = 'sine';
      speedMs = 88;
    } else if (lowerSpeaker.includes('sterling') || lowerSpeaker.includes('prosecutor')) {
      baseFreq = 108; // Sharp baritone prosecutor
      wave = 'sawtooth';
      speedMs = 84;
    } else if (lowerSpeaker.includes('narrator')) {
      baseFreq = 96; // Deep noir narrator
      wave = 'triangle';
      speedMs = 112;
    } else {
      // Mateo Cruz, Dante Reyes, witnesses
      baseFreq = 128;
      wave = 'triangle';
      speedMs = 94;
    }

    if (mood === 'action') speedMs -= 10;
    if (mood === 'sorrow') speedMs += 12;

    // Gentle music duck while dialog plays
    this.musicGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.08);

    const words = text.trim().split(/\s+/).slice(0, 18);
    let cursorMs = 0;

    words.forEach((word, idx) => {
      const clean = word.replace(/[^a-zA-Z0-9?!.,]/g, '');
      if (!clean) return;

      const tId = window.setTimeout(() => {
        if (this.isMuted || !this.ctx || !this.voiceGain) return;
        const tNow = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const formant = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        const isQuestion = word.includes('?');
        const isEmphasis = word.includes('!') || word === word.toUpperCase();
        const pitchJitter = ((idx * 37) % 11) - 5;
        const freq =
          baseFreq +
          pitchJitter +
          (isQuestion ? 22 : 0) +
          (isEmphasis ? 14 : 0) -
          (idx === words.length - 1 && !isQuestion ? 12 : 0);

        osc.type = wave;
        osc.frequency.setValueAtTime(freq, tNow);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(60, freq * (isQuestion ? 1.09 : 0.94)),
          tNow + 0.08
        );

        formant.type = 'bandpass';
        formant.frequency.value = baseFreq * 3.6;
        formant.Q.value = 2.2;

        const dur = Math.min(0.14, 0.06 + clean.length * 0.008);
        gain.gain.setValueAtTime(0.001, tNow);
        gain.gain.linearRampToValueAtTime(0.16, tNow + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0005, tNow + dur);

        osc.connect(formant);
        formant.connect(gain);
        gain.connect(this.voiceGain);

        osc.start(tNow);
        osc.stop(tNow + dur + 0.01);
        this.voiceNodes.push(osc);
      }, cursorMs);

      this.voiceTimeouts.push(tId);
      const hasPause = /[.,!?;:]$/.test(word);
      cursorMs += speedMs + (hasPause ? 125 : 0);
    });

    // Restore music level after dialog cadence ends
    const restoreId = window.setTimeout(() => {
      if (this.ctx && this.musicGain) {
        this.musicGain.gain.setTargetAtTime(0.34, this.ctx.currentTime, 0.25);
      }
    }, cursorMs + 140);
    this.voiceTimeouts.push(restoreId);
  }

  public stopDialogVoice() {
    this.voiceTimeouts.forEach((id) => clearTimeout(id));
    this.voiceTimeouts = [];
    this.voiceNodes = [];
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(0.34, this.ctx.currentTime, 0.15);
    }
  }

  public playFootstep(level: LevelId, sprinting = false, crouching = false) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const volScale = crouching ? 0.45 : sprinting ? 1.3 : 1.0;

    // Heel tap impulse
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    if (level === 1) {
      // Wet asphalt boot thud + light water splash
      osc.frequency.setValueAtTime((sprinting ? 128 : 108) + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.075);
      g.gain.setValueAtTime(0.085 * volScale, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);

      const splash = ctx.createBufferSource();
      splash.buffer = this.getNoiseBuffer(ctx);
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.value = 2400;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.032 * volScale, now);
      sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.07);
      splash.connect(bpf);
      bpf.connect(sg);
      sg.connect(this.sfxGain);
      splash.start(now);
      splash.stop(now + 0.08);
    } else {
      // Crisp marble / polished wood courtroom step
      osc.frequency.setValueAtTime(
        (level === 2 ? 230 : 185) + (sprinting ? 28 : 0) + Math.random() * 20,
        now
      );
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);
      g.gain.setValueAtTime(0.075 * volScale, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
    }
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playUiClick(tone: 'soft' | 'tab' | 'confirm' = 'soft') {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const startFreq = tone === 'confirm' ? 680 : tone === 'tab' ? 520 : 410;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.65, now + 0.045);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playPaperRustle() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(1900, now);
    bpf.frequency.linearRampToValueAtTime(3100, now + 0.14);
    bpf.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    src.connect(bpf);
    bpf.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.2);
  }

  public playStageTransition(level: LevelId) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Door latch / heavy vault or courtroom door thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(level === 2 ? 120 : 95, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    tg.gain.setValueAtTime(0.18, now);
    tg.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
    thud.connect(tg);
    tg.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.26);
  }

  public playEvidenceChime() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.5);
    });
  }

  public playBriefSuccess() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    this.playPaperRustle();
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + 0.08 + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.1 + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + 0.08 + i * 0.06);
      osc.stop(now + 0.7);
    });
  }

  public playUvToggle(active: boolean) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(active ? 280 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(active ? 720 : 220, now + 0.16);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playGavelSlam() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.19);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);

    // Sharp wooden crack transient
    const crack = ctx.createBufferSource();
    crack.buffer = this.getNoiseBuffer(ctx);
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 1400;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.18, now);
    cg.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    crack.connect(bpf);
    bpf.connect(cg);
    cg.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.07);
  }

  public playObjectionSting(sustained: boolean) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = sustained ? [392.0, 493.88, 587.33] : [220.0, 207.65];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = sustained ? 'sawtooth' : 'square';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.095, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.35);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.38);
    });
  }

  public playThunderCrack() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.45));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(680, now);
    lpf.frequency.exponentialRampToValueAtTime(95, now + 1.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    src.connect(lpf);
    lpf.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playHeartbeatPulse() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [0, 0.24].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 74 : 62, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);
      gain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  }

  public playTableSlam() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playDramaticSwell(mood: 'tense' | 'sorrow' | 'action' | 'triumph') {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    const chord =
      mood === 'triumph'
        ? [261.63, 329.63, 392.0, 523.25]
        : mood === 'sorrow'
        ? [220.0, 261.63, 329.63, 415.3]
        : mood === 'action'
        ? [146.83, 220.0, 277.18, 349.23]
        : [130.81, 155.56, 196.0, 293.66];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = mood === 'action' ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(mood === 'triumph' ? 1600 : 820, now);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + 4.0);
    });
  }

  public playScopeZoom(active: boolean) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(active ? 340 : 580, now);
    osc.frequency.exponentialRampToValueAtTime(active ? 640 : 310, now + 0.11);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDiscoveryScan(foundCount: number) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = foundCount > 0 ? [587.33, 880.0] : [329.63];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      g.gain.setValueAtTime(0.001, now + idx * 0.11);
      g.gain.linearRampToValueAtTime(0.12, now + idx * 0.11 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.48);
    });
  }

  public playTierUpgrade() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.11, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.48);
    });
  }

  public dispose() {
    this.stopDialogVoice();
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.ambientActive = false;
  }
}

export const audioEngine = new NoirAudioEngine();
