// V2 15-Second HUD Choreography Controller + Full-Timeline 165Hz Spike Profiler

const RING_CIRCUMFERENCE = 2 * Math.PI * 27;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeOutExpo(x) {
  const t = clamp01(x);
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export class HudController {
  constructor() {
    this.titleBlock = document.getElementById('title-block');
    this.mainTitle = document.getElementById('main-title');
    this.titleSheen = document.getElementById('title-sheen');
    this.titleDivider = document.getElementById('title-divider');
    this.divLeft = this.titleDivider.querySelector('.divider-line.left');
    this.divRight = this.titleDivider.querySelector('.divider-line.right');
    this.divStar = this.titleDivider.querySelector('.divider-star');
    this.subWords = Array.from(document.querySelectorAll('.sub-word'));
    this.subDots = Array.from(document.querySelectorAll('.sub-dot'));
    this.geminiTag = document.getElementById('gemini-tag');

    this.initHud = document.getElementById('init-hud');
    this.statusStar = document.getElementById('status-star');
    this.statusText = document.getElementById('status-text');
    this.statusPercent = document.getElementById('status-percent');
    this.progressTrack = document.querySelector('.progress-track');
    this.progressFill = document.getElementById('progress-fill');
    this.progressComet = document.getElementById('progress-comet');
    this.hardwareLine = document.getElementById('hardware-line');
    this.cachedTrackWidth = 480;
    this.cachedTitleWidth = 680;
    this.lastPct = -1;
    this.lastPerfClockUpdate = 0;
    this.gpuName = '';
    this.cleanGpu = 'GPU';
    this.dispW = 0;
    this.dispH = 0;
    this.refreshHz = 165;
    this._titleHidden = false;
    this._hudHidden = false;
    this._lastSheenOp = '';
    this._lastCometActive = false;
    this._lastProgStr = '';

    // 15.0s V2 HUD activation schedule (Act IV: 9.85s -> 13.55s)
    this.nodes = [
      { key: 'network', start: 10.35, end: 11.20, scanText: 'SYNCING', readyText: 'ONLINE' },
      { key: 'bridge',  start: 11.05, end: 11.95, scanText: 'LINKING', readyText: 'LINKED' },
      { key: 'agent',   start: 11.80, end: 12.70, scanText: 'AWAKENING', readyText: 'ACTIVE' },
      { key: 'system',  start: 12.50, end: 13.40, scanText: 'VERIFY', readyText: 'ONLINE' },
    ].map((cfg) => {
      const el = document.getElementById(`node-${cfg.key}`);
      return {
        ...cfg,
        el,
        arcGlow: el.querySelector('.ring-arc-glow'),
        arc: el.querySelector('.ring-arc'),
        stateEl: document.getElementById(`state-${cfg.key}`),
        phase: -1,
        lastStateText: '',
        pulsed: false,
        hostOverride: null,
      };
    });

    this.perfOverlay = document.getElementById('perf-overlay');
    this.perfFps = document.getElementById('perf-fps');
    this.perfMs = document.getElementById('perf-ms');
    this.perfRes = document.getElementById('perf-res');
    this.perfGpu = document.getElementById('perf-gpu');
    this.perfTime = document.getElementById('perf-time');
    this.perfCanvas = document.getElementById('perf-graph');
    this.perfCtx = this.perfCanvas.getContext('2d');
    this.hintBar = document.getElementById('hint-bar');

    this.frameHistory = new Float32Array(120);
    this.frameHead = 0;
    this.frameCount = 0;
    this.allFrameMs = [];
    this.spikes = [];
    this.maxMs = 0;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.lastFps = 165;
    this.lastAvgMs = 6.06;
    this.perfVisible = false;
    this.isReadyAnnounced = false;
    this.hintTimer = null;

    this.reset();
  }

  resetStats() {
    this.frameHistory.fill(0);
    this.frameHead = 0;
    this.frameCount = 0;
    this.allFrameMs = [];
    this.spikes = [];
    this.maxMs = 0;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
  }

  measureLayout() {
    if (this.progressTrack) {
      const tw = this.progressTrack.clientWidth;
      if (tw > 10) this.cachedTrackWidth = tw;
    }
    if (this.mainTitle) {
      const mw = this.mainTitle.clientWidth;
      if (mw > 10) this.cachedTitleWidth = mw + 80;
    }
  }

  reset() {
    this.measureLayout();
    this.isReadyAnnounced = false;
    this.lastPct = -1;
    this._titleHidden = false;
    this._hudHidden = false;
    this._lastSheenOp = '';
    this._lastCometActive = false;
    this._lastProgStr = '';
    this.statusText.textContent = 'INITIALIZING ANTIGRAVITY...';
    this.statusText.classList.remove('ready');
    this.statusStar.classList.remove('ready');
    this.progressFill.style.transform = 'scaleX(0)';
    this.progressComet.classList.remove('active');
    this.titleSheen.style.opacity = '0';
    for (const n of this.nodes) {
      n.phase = 0;
      n.pulsed = false;
      n.lastStateText = 'STANDBY';
      n.el.classList.remove('scanning', 'active', 'pulse');
      const dash = `${RING_CIRCUMFERENCE.toFixed(2)}`;
      n.arc.style.strokeDashoffset = dash;
      n.arcGlow.style.strokeDashoffset = dash;
      n.stateEl.textContent = 'STANDBY';
    }
  }

  setHardwareInfo({ gpuName, width, height, refreshHz } = {}) {
    if (gpuName) {
      this.gpuName = gpuName;
      const cleanGpu = gpuName
        .replace(/^ANGLE\s*\([^,]+,\s*/i, '')
        .replace(/\s*\(0x[0-9a-fA-F]+\).*$/, '')
        .replace(/Direct3D11.*$/i, '')
        .replace(/^NVIDIA GeForce\s*/i, '')
        .replace(/\s*GPU$/i, '')
        .trim();
      this.cleanGpu = cleanGpu || gpuName;
      this.perfGpu.textContent = this.cleanGpu;
    }
    if (width && height) {
      this.dispW = width;
      this.dispH = height;
      this.perfRes.textContent = `${width}×${height}`;
    }
    if (refreshHz && Number.isFinite(Number(refreshHz)) && Number(refreshHz) > 0) {
      this.refreshHz = Math.round(Number(refreshHz));
    }
    if (this.dispW && this.dispH) {
      const shortGpu = (this.cleanGpu || 'GPU').replace(/\s*Laptop/i, '').trim();
      this.hardwareLine.textContent = `GEMINI CORE · ${shortGpu || 'GPU'} · ${this.dispW}×${this.dispH} · ${this.refreshHz}Hz`;
    }
  }

  applyHostStatus(payload) {
    if (!payload) return;
    if (payload.nodes) {
      for (const n of this.nodes) {
        if (payload.nodes[n.key]) {
          n.hostOverride = payload.nodes[n.key];
        }
      }
    }
    if (payload.refreshHz || payload.gpuName) {
      this.setHardwareInfo(payload);
    }
  }

  setPerfVisible(visible) {
    this.perfVisible = !!visible;
    this.perfOverlay.classList.toggle('hidden', !this.perfVisible);
  }

  togglePerf() {
    this.setPerfVisible(!this.perfVisible);
  }

  flashHint(durationMs = 4200) {
    this.hintBar.classList.add('visible');
    if (this.hintTimer) clearTimeout(this.hintTimer);
    if (durationMs > 0) {
      this.hintTimer = setTimeout(() => {
        this.hintBar.classList.remove('visible');
      }, durationMs);
    }
  }

  update(t, duration, hudTimeOverride = null) {
    const s = duration / 15.0;
    const nt = t / s;
    const hnt = hudTimeOverride !== null ? hudTimeOverride : nt;

    // ---------------------------------------------------------
    // 1. ANTIGRAVITY × GEMINI TITLE REVEAL (7.75s -> 9.85s)
    // 100% GPU compositor-only transform (scale3d + translate3d) & opacity —
    // Dirty-checked so hidden phases perform ZERO DOM style writes!
    // ---------------------------------------------------------
    if (nt < 7.70) {
      if (!this._titleHidden) {
        this._titleHidden = true;
        this.titleBlock.style.opacity = '0';
        this.titleSheen.style.opacity = '0';
        this._lastSheenOp = '0';
        this.titleDivider.style.opacity = '0';
        this.divLeft.style.transform = 'scaleX(0)';
        this.divRight.style.transform = 'scaleX(0)';
        this.divStar.style.transform = 'scale(0)';
        this.subWords.forEach((el) => { el.style.opacity = '0'; });
        this.subDots.forEach((el) => { el.style.opacity = '0'; });
        this.geminiTag.style.opacity = '0';
      }
    } else {
      this._titleHidden = false;
      const titleAlpha = smoothstep(7.75, 9.05, nt);
      const titleEase = easeOutExpo((nt - 7.75) / 1.75);
      const titleDriftY = (1 - titleEase) * 18;
      const titleScaleX = 1.085 - titleEase * 0.085;
      const titleScaleY = 1.025 - titleEase * 0.025;

      this.titleBlock.style.opacity = titleAlpha.toFixed(4);
      this.titleBlock.style.transform = `translate3d(-50%, calc(-50% + ${titleDriftY.toFixed(2)}px), 0) scale3d(${titleScaleX.toFixed(4)}, ${titleScaleY.toFixed(4)}, 1)`;

      // Pure GPU-composited specular light-bar sweep (8.95s -> 10.65s + encore 13.45s -> 14.65s)
      let sheenX = -240;
      let sheenOp = 0;
      if (nt >= 8.95 && nt <= 10.65) {
        const sp = (nt - 8.95) / 1.70;
        sheenX = -180 + sp * (this.cachedTitleWidth + 240);
        sheenOp = Math.sin(sp * Math.PI) * 0.85;
      } else if (nt >= 13.45 && nt <= 14.65) {
        const sp = (nt - 13.45) / 1.20;
        sheenX = -180 + sp * (this.cachedTitleWidth + 240);
        sheenOp = Math.sin(sp * Math.PI) * 0.65;
      }
      const sheenOpStr = sheenOp.toFixed(3);
      if (sheenOpStr !== this._lastSheenOp) {
        this._lastSheenOp = sheenOpStr;
        this.titleSheen.style.opacity = sheenOpStr;
      }
      if (sheenOp > 0.002) {
        this.titleSheen.style.transform = `translate3d(${sheenX.toFixed(1)}px, 0, 0) skewX(-24deg)`;
      }

      // Gemini 4-point star hairline divider reveal (8.35s -> 9.25s)
      const divProg = easeOutCubic((nt - 8.35) / 0.90);
      this.titleDivider.style.opacity = smoothstep(8.30, 8.65, nt).toFixed(4);
      this.divLeft.style.transform = `scaleX(${divProg.toFixed(4)})`;
      this.divRight.style.transform = `scaleX(${divProg.toFixed(4)})`;
      this.divStar.style.transform = `scale(${easeOutExpo((nt - 8.30) / 0.55).toFixed(4)})`;

      // Staggered subtitle: BRIDGE · CONNECT · EMPOWER (8.55s -> 9.55s)
      this.subWords.forEach((el, idx) => {
        const start = 8.55 + idx * 0.20;
        const p = easeOutCubic((nt - start) / 0.70);
        el.style.opacity = p.toFixed(4);
        el.style.transform = `translate3d(0, ${((1 - p) * 7).toFixed(2)}px, 0)`;
      });
      this.subDots.forEach((el, idx) => {
        const start = 8.70 + idx * 0.20;
        const p = easeOutExpo((nt - start) / 0.45);
        el.style.opacity = p.toFixed(4);
        el.style.transform = `scale(${p.toFixed(4)})`;
      });

      // POWERED BY GEMINI tag reveal (9.15s -> 9.95s)
      const tagP = easeOutCubic((nt - 9.15) / 0.80);
      this.geminiTag.style.opacity = (tagP * 0.88).toFixed(4);
      this.geminiTag.style.transform = `translate3d(0, ${((1 - tagP) * 6).toFixed(2)}px, 0)`;
    }

    // ---------------------------------------------------------
    // 2. LOWER-CENTER 4-NODE INITIALIZATION HUD (9.75s -> 15.0s, or smart-accelerated on plugins_ready!)
    // ---------------------------------------------------------
    if (hnt < 9.70) {
      if (!this._hudHidden) {
        this._hudHidden = true;
        this.initHud.style.opacity = '0';
        this.progressFill.style.transform = 'scaleX(0)';
        this._lastProgStr = '0.0000';
        if (this._lastCometActive) {
          this._lastCometActive = false;
          this.progressComet.classList.remove('active');
        }
        if (this.lastPct !== 0) {
          this.lastPct = 0;
          this.statusPercent.textContent = '00%';
        }
      }
    } else {
      this._hudHidden = false;
      const hudAlpha = smoothstep(9.75, 10.50, hnt);
      const hudLift = (1 - easeOutCubic((hnt - 9.75) / 0.80)) * 16;
      this.initHud.style.opacity = hudAlpha.toFixed(4);
      this.initHud.style.transform = `translate3d(-50%, ${hudLift.toFixed(2)}px, 0)`;

      const rawP = clamp01((hnt - 10.15) / 3.35);
      const wave = Math.sin(rawP * Math.PI * 8) * 0.012 * (1 - rawP);
      const prog = clamp01(Math.pow(rawP, 0.92) + wave);
      const pct = Math.min(100, Math.round(prog * 100));

      // 100% GPU-composited progress bar (scaleX + translate3d comet — ZERO CSS layout/paint!)
      const progStr = prog.toFixed(4);
      if (progStr !== this._lastProgStr) {
        this._lastProgStr = progStr;
        this.progressFill.style.transform = `scaleX(${progStr})`;
      }
      const cometActive = rawP > 0.01 && rawP < 0.995;
      if (cometActive !== this._lastCometActive) {
        this._lastCometActive = cometActive;
        this.progressComet.classList.toggle('active', cometActive);
      }
      if (cometActive) {
        this.progressComet.style.transform = `translate3d(${(prog * this.cachedTrackWidth).toFixed(1)}px, -50%, 0)`;
      }
      if (pct !== this.lastPct) {
        this.lastPct = pct;
        this.statusPercent.textContent = `${String(pct).padStart(2, '0')}%`;
      }
    }

    // Dirty-checked 4-node state & dual-stroke SVG updates (zero redundant DOM writes!)
    for (const n of this.nodes) {
      if (hnt < n.start) {
        if (n.phase !== 0) {
          n.phase = 0;
          n.pulsed = false;
          n.el.classList.remove('scanning', 'active', 'pulse');
          const dash = `${RING_CIRCUMFERENCE.toFixed(2)}`;
          n.arc.style.strokeDashoffset = dash;
          n.arcGlow.style.strokeDashoffset = dash;
          if (n.lastStateText !== 'STANDBY') {
            n.lastStateText = 'STANDBY';
            n.stateEl.textContent = 'STANDBY';
          }
        }
      } else if (hnt < n.end) {
        const localP = easeOutCubic((hnt - n.start) / (n.end - n.start));
        if (n.phase !== 1) {
          n.phase = 1;
          n.el.classList.add('scanning');
          n.el.classList.remove('active');
          if (n.lastStateText !== n.scanText) {
            n.lastStateText = n.scanText;
            n.stateEl.textContent = n.scanText;
          }
        }
        const dash = `${(RING_CIRCUMFERENCE * (1 - localP)).toFixed(2)}`;
        n.arc.style.strokeDashoffset = dash;
        n.arcGlow.style.strokeDashoffset = dash;
      } else {
        if (n.phase !== 2) {
          n.phase = 2;
          n.el.classList.remove('scanning');
          n.el.classList.add('active');
          n.arc.style.strokeDashoffset = '0';
          n.arcGlow.style.strokeDashoffset = '0';
          const readyLabel = n.hostOverride || n.readyText;
          if (n.lastStateText !== readyLabel) {
            n.lastStateText = readyLabel;
            n.stateEl.textContent = readyLabel;
          }
          if (!n.pulsed) {
            n.pulsed = true;
            n.el.classList.add('pulse');
          }
        }
      }
    }

    // Final READY status flip (13.48s+, or immediately upon smart fast-finish lock!)
    if (hnt >= 13.48 && !this.isReadyAnnounced) {
      this.isReadyAnnounced = true;
      this.statusText.textContent = 'ANTIGRAVITY READY';
      this.statusText.classList.add('ready');
      this.statusStar.classList.add('ready');
    } else if (hnt < 13.48 && this.isReadyAnnounced) {
      this.isReadyAnnounced = false;
      this.statusText.textContent = 'INITIALIZING ANTIGRAVITY...';
      this.statusText.classList.remove('ready');
      this.statusStar.classList.remove('ready');
    }

    // Throttle telemetry clock readout to ~15Hz instead of 165Hz DOM text writes
    if (this.perfVisible && Math.abs(t - this.lastPerfClockUpdate) >= 0.065) {
      this.lastPerfClockUpdate = t;
      this.perfTime.textContent = `${t.toFixed(2).padStart(5, '0')}s / ${duration.toFixed(1)}s`;
    }
  }

  recordFrame(dtMs, elapsedSec = 0) {
    if (dtMs <= 0) return;
    if (dtMs > this.maxMs) this.maxMs = dtMs;
    if (this.allFrameMs.length < 12000) this.allFrameMs.push(dtMs);
    const frameBudget = 1000 / Math.max(30, this.refreshHz || 165);
    const spikeThresh = Math.max(8.5, frameBudget * 1.4);
    if (dtMs > spikeThresh && this.spikes.length < 120) {
      this.spikes.push({
        frame: this.frameCount,
        t: Number(elapsedSec.toFixed(3)),
        ms: Number(dtMs.toFixed(2)),
      });
    }

    this.frameHistory[this.frameHead] = Math.min(dtMs, 50);
    this.frameHead = (this.frameHead + 1) % this.frameHistory.length;
    this.frameCount++;

    this.fpsAccum += dtMs;
    this.fpsFrames++;
    if (this.fpsAccum >= 250) {
      this.lastAvgMs = this.fpsAccum / this.fpsFrames;
      this.lastFps = 1000 / this.lastAvgMs;
      this.fpsAccum = 0;
      this.fpsFrames = 0;

      if (this.perfVisible) {
        this.perfFps.textContent = `${this.lastFps.toFixed(1)} FPS`;
        this.perfMs.textContent = `${this.lastAvgMs.toFixed(2)} ms`;
        this.drawPerfGraph();
      }
    }
  }

  getStats() {
    const n = this.allFrameMs.length;
    if (n === 0) return { avgFps: 0, avgMs: 0, p95Ms: 0, p99Ms: 0, maxMs: 0, frames: 0, spikesOver10ms: 0, spikesOver16ms: 0, spikes: [] };
    const arr = this.allFrameMs.slice().sort((a, b) => a - b);
    const sum = arr.reduce((a, b) => a + b, 0);
    const avgMs = sum / n;
    const p95Ms = arr[Math.min(n - 1, Math.floor(n * 0.95))];
    const p99Ms = arr[Math.min(n - 1, Math.floor(n * 0.99))];
    let over10 = 0;
    let over16 = 0;
    for (let i = 0; i < n; i++) {
      if (arr[i] > 10.0) over10++;
      if (arr[i] > 16.0) over16++;
    }
    return {
      avgFps: Number((1000 / avgMs).toFixed(1)),
      avgMs: Number(avgMs.toFixed(2)),
      p95Ms: Number(p95Ms.toFixed(2)),
      p99Ms: Number(p99Ms.toFixed(2)),
      maxMs: Number(this.maxMs.toFixed(2)),
      frames: n,
      spikesOver10ms: over10,
      spikesOver16ms: over16,
      spikes: this.spikes,
    };
  }

  drawPerfGraph() {
    const ctx = this.perfCtx;
    const w = this.perfCanvas.width;
    const h = this.perfCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const frameBudget = 1000 / Math.max(30, this.refreshHz || 165);
    const maxMs = Math.max(16.0, frameBudget * 2.5);
    const yTarget = h - (frameBudget / maxMs) * h;
    ctx.strokeStyle = 'rgba(110, 232, 255, 0.28)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, yTarget);
    ctx.lineTo(w, yTarget);
    ctx.stroke();
    ctx.setLineDash([]);

    const len = this.frameHistory.length;
    ctx.strokeStyle = '#9be4ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < len; i++) {
      const idx = (this.frameHead + i) % len;
      const ms = this.frameHistory[idx];
      const x = (i / (len - 1)) * w;
      const y = h - Math.min(1, ms / maxMs) * (h - 2) - 1;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
