(() => {
  'use strict';
  const clamp = (value) => Math.max(0, Math.min(1, value));
  class BirthdaySoundtrack {
    static introLevel(progress) {
      const p = clamp(progress);
      return 1 - .96 * p * p * (3 - 2 * p);
    }
    constructor(tracks) {
      this.tracks = tracks;
      this.available = tracks.length >= 2 && tracks.every((track) => typeof track.audioSrc === 'string' && track.audioSrc.trim());
      this.context = null;
      this.master = null;
      this.nodes = [];
      this.started = false;
      this.muted = false;
      this.needsActivation = false;
      this.albumCommitted = false;
      this.crossfadeStarted = false;
      this.introProgress = 0;
      this.baseVolume = .68;
      this.fadeSeconds = 1.7;
      this.button = document.getElementById('sound-toggle');
      this.action = document.getElementById('sound-action');
      this.status = document.getElementById('music-status');
      this.button.hidden = !this.available;
      this.button.addEventListener('click', () => this.toggle());
      this.updateButton();
    }
    prepare() {
      if (!this.available) return false;
      if (this.context) { this.context.resume().catch(() => {}); return true; }
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { this.fail(); return false; }
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.context.destination);
      this.nodes = this.tracks.map((track, index) => {
        const media = new Audio(track.audioSrc);
        media.preload = 'auto';
        media.loop = index === 1;
        media.playsInline = true;
        const gain = this.context.createGain();
        gain.gain.value = 0;
        const source = this.context.createMediaElementSource(media);
        source.connect(gain);
        gain.connect(this.master);
        const node = { media, gain, source, offsetSet:false };
        media.addEventListener('loadedmetadata', () => this.resetPosition(index));
        media.addEventListener('error', () => { if (this.started && index === (this.albumCommitted ? 1 : 0)) this.fail(); });
        media.addEventListener('ended', () => {
          if (index === 0 && !this.albumCommitted) { this.resetPosition(0); media.play().catch(() => this.fail()); }
        });
        return node;
      });
      this.context.resume().catch(() => {});
      window.addEventListener('pagehide', () => this.nodes.forEach((node) => node.media.pause()), { once:true });
      return true;
    }
    resetPosition(index) {
      const node = this.nodes[index];
      if (!node) return;
      const duration = node.media.duration;
      const requested = Number(this.tracks[index].start) || 0;
      const offset = Number.isFinite(duration) && duration > requested + 2 ? requested : 0;
      try { node.media.currentTime = offset; node.offsetSet = true; } catch (_) { /* Metadata can arrive after a very fast tap. */ }
    }
    hold(param) {
      const now = this.context.currentTime;
      const value = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(value, now);
      return value;
    }
    target(param, value, seconds = .08) {
      this.hold(param);
      param.setTargetAtTime(value, this.context.currentTime, seconds);
    }
    play(index) {
      const resume = this.context.resume();
      const playback = this.nodes[index].media.play();
      return Promise.all([resume, playback]);
    }
    start() {
      if (!this.prepare()) return;
      this.started = true;
      this.needsActivation = false;
      this.play(0).then(() => {
        if (this.albumCommitted) { this.nodes[0].media.pause(); return; }
        this.target(this.nodes[0].gain.gain, this.baseVolume * BirthdaySoundtrack.introLevel(this.introProgress), .12);
        this.updateButton();
      }).catch(() => { if (!this.albumCommitted) this.fail(); });
      // Unlock the second audio element during the same tap, at zero gain.
      this.play(1).then(() => {
        if (!this.albumCommitted) { this.nodes[1].media.pause(); this.resetPosition(1); }
        else this.beginCrossfade();
      }).catch(() => { /* Retry when the photo section is entered. */ });
      this.updateButton();
    }
    reveal() {}
    setScrollProgress(progress) {
      if (this.albumCommitted) return;
      this.introProgress = clamp(progress);
      if (this.context && this.started) this.target(this.nodes[0].gain.gain, this.baseVolume * BirthdaySoundtrack.introLevel(this.introProgress));
    }
    switchToAlbum() {
      if (this.albumCommitted) return;
      this.albumCommitted = true;
      if (!this.started || !this.context) return;
      this.play(1).then(() => this.beginCrossfade()).catch(() => this.fail());
    }
    beginCrossfade() {
      if (this.crossfadeStarted) return;
      this.crossfadeStarted = true;
      this.needsActivation = false;
      const now = this.context.currentTime;
      const from = this.hold(this.nodes[0].gain.gain);
      const initialNadin = this.hold(this.nodes[1].gain.gain);
      const out = new Float32Array(65);
      const incoming = new Float32Array(65);
      for (let i = 0; i < 65; i++) {
        const t = i / 64;
        out[i] = from * Math.cos(t * Math.PI / 2);
        incoming[i] = initialNadin + (this.baseVolume - initialNadin) * Math.sin(t * Math.PI / 2);
      }
      out[64] = 0;
      incoming[64] = this.baseVolume;
      this.nodes[0].gain.gain.setValueCurveAtTime(out, now, this.fadeSeconds);
      this.nodes[1].gain.gain.setValueCurveAtTime(incoming, now, this.fadeSeconds);
      window.setTimeout(() => { this.nodes[0].media.pause(); }, this.fadeSeconds * 1000 + 80);
      this.updateButton();
    }
    toggle() {
      if (!this.available) return;
      if (!this.started) { this.start(); return; }
      if (this.needsActivation) {
        this.context.resume().catch(() => {});
        this.play(this.albumCommitted ? 1 : 0).then(() => {
          this.needsActivation = false;
          if (this.albumCommitted) this.beginCrossfade();
          else this.target(this.nodes[0].gain.gain, this.baseVolume * BirthdaySoundtrack.introLevel(this.introProgress));
          this.updateButton();
        }).catch(() => this.fail());
        return;
      }
      this.muted = !this.muted;
      this.target(this.master.gain, this.muted ? 0 : 1, .04);
      this.updateButton();
    }
    fail() {
      this.needsActivation = true;
      if (this.status) this.status.textContent = 'Ketuk tombol musik untuk mencoba memutar audionya. ♡';
      this.updateButton();
    }
    updateButton() {
      const on = this.started && !this.muted && !this.needsActivation;
      const label = this.needsActivation || !this.started ? 'Putar musik' : this.muted ? 'Nyalakan musik' : 'Matikan musik';
      this.button.setAttribute('aria-pressed', String(on));
      this.button.setAttribute('aria-label', label);
      this.button.title = label;
      this.action.textContent = label;
    }
    snapshot() {
      return {
        available:Boolean(this.available), started:this.started, phase:this.albumCommitted ? 'nadin' : 'abba',
        progress:this.introProgress, gain:this.nodes.map((node) => Number(node.gain.gain.value.toFixed(4))),
        muted:this.muted, paused:this.nodes.map((node) => node.media.paused),
        time:this.nodes.map((node) => Number(node.media.currentTime.toFixed(2))),
        duration:this.nodes.map((node) => Number.isFinite(node.media.duration) ? Number(node.media.duration.toFixed(2)) : null),
        error:this.nodes.map((node) => node.media.error ? node.media.error.code : null)
      };
    }
  }
  window.BirthdaySoundtrack = BirthdaySoundtrack;
})();
