// HUD Choreography Controller + Real-Time 165Hz Frame-Time Telemetry Graph

const RING_CIRCUMFERENCE = 2 * Math.PI * 27; // r = 27 in viewBox 64x64 -> 169.646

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
    this.titleDivider = document.getElementById('title-divider');
    this.divLeft = this.titleDivider.querySelector('.divider-line.left');
    this.divRight = this.titleDivider.querySelector('.divider-line.right');
    this.divDiamond = this.titleDivider.querySelector('.divider-diamond');
    this.subWords = Array.from(document.querySelectorAll('.sub-word'));
    this.subDots = Array.from(document.querySelectorAll('.sub-dot'));

    this.initHud = document.getElementById('init-hud');
    this.statusText = document.getElementById('status-text');
    this.statusPercent = document.getElementById('status-percent');
    this.progressTrack = document.querySelector('.progress-track');
    this.progressFill = document.getElementById('progress-fill');
    this.progressComet = document.getElementById('progress-comet');
    this.hardwareLine = document.getElementById('hardware-line');
    this.cachedTrackWidth = 470;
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
    this._lastProgStr = '';
    this._lastCometActive = false;

    this.nodes = [
      { key: 'network', start: 7.15, end: 8.10, scanText: 'SYNCING', readyText: 'ONLINE' },
      { key: 'bridge',  start: 7.95, end: 8.95, scanText: 'LINKING', readyText: 'LINKED' },
      { key: 'agent',   start: 8.80, end: 9.80, scanText: 'LOADING', readyText: 'ACTIVE' },
      { key: 'system',  start: 9.60, end: 10.55, scanText: 'VERIFY', readyText: 'ONLINE' },
    ].map((cfg) => {
      const el = document.getElementById(`node-${cfg.key}`);
      return {
        ...cfg,
        el,
        arc: el.querySelector('.ring-arc'),
        stateEl: document.getElementById(`state-${cfg.key}`),
        phase: -1,
        lastStateText: '',
        pulsed: false,
        hostOverride: null,
      };
    });

    // Performance telemetry UI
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
  }

  reset() {
    this.measureLayout();
    this.isReadyAnnounced = false;
    this.lastPct = -1;
    this._titleHidden = false;
    this._hudHidden = false;
    this._lastSheenOp = '';
    this._lastProgStr = '';
    this._lastCometActive = false;
    this.statusText.textContent = 'INITIALIZING ANTIGRAVITY...';
    this.statusText.classList.remove('ready');
    this.progressFill.style.transform = 'scaleX(0)';
    if (this.progressComet) this.progressComet.classList.remove('active');
    for (const n of this.nodes) {
      n.phase = 0;
      n.pulsed = false;
      n.lastStateText = 'STANDBY';
      n.el.classList.remove('scanning', 'active', 'pulse');
      n.arc.style.strokeDashoffset = `${RING_CIRCUMFERENCE.toFixed(2)}`;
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
      this.hardwareLine.textContent = `LOCAL CORE · ${shortGpu || 'GPU'} · ${this.dispW}×${this.dispH} · ${this.refreshHz}Hz`;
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

  update(t, duration) {
    // Scale timeline cleanly if custom duration differs from default 12.2s
    const s = duration / 12.2;
    const nt = t / s;

    // ---------------------------------------------------------
    // 1. ANTIGRAVITY TITLE CHOREOGRAPHY (4.4s -> 6.3s)
    // Pure GPU-composited opacity + scale3d (ZERO per-frame letter-spacing reflow!)
    // ---------------------------------------------------------
    if (nt < 4.40) {
      if (!this._titleHidden) {
        this._titleHidden = true;
        this.titleBlock.style.opacity = '0';
        this.mainTitle.style.setProperty('--sheen-opacity', '0');
        this._lastSheenOp = '0';
        this.titleDivider.style.opacity = '0';
        this.divLeft.style.transform = 'scaleX(0)';
        this.divRight.style.transform = 'scaleX(0)';
        this.divDiamond.style.transform = 'rotate(45deg) scale(0)';
        this.subWords.forEach((el) => { el.style.opacity = '0'; });
        this.subDots.forEach((el) => { el.style.opacity = '0'; });
      }
    } else {
      this._titleHidden = false;
      const titleAlpha = smoothstep(4.45, 5.85, nt);
      const titleEase = easeOutExpo((nt - 4.45) / 1.85);
      const titleDriftY = (1 - titleEase) * 16;
      const titleScaleX = 1.085 - titleEase * 0.085;
      const titleScaleY = 1.028 - titleEase * 0.028;

      this.titleBlock.style.opacity = titleAlpha.toFixed(4);
      this.titleBlock.style.transform = `translate3d(-50%, calc(-50% + ${titleDriftY.toFixed(2)}px), 0) scale3d(${titleScaleX.toFixed(4)}, ${titleScaleY.toFixed(4)}, 1)`;

      // Specular starlight sheen sweeping across ANTIGRAVITY (6.0s -> 7.6s + soft encore at 10.6s)
      const sheen1 = smoothstep(5.95, 7.65, nt);
      const sheen2 = smoothstep(10.55, 11.75, nt);
      let sheenPos = 140;
      let sheenOp = 0;
      if (nt >= 5.9 && nt <= 7.8) {
        sheenPos = 140 - sheen1 * 280;
        sheenOp = Math.sin(sheen1 * Math.PI) * 0.88;
      } else if (nt >= 10.5 && nt <= 11.85) {
        sheenPos = 140 - sheen2 * 280;
        sheenOp = Math.sin(sheen2 * Math.PI) * 0.65;
      }
      const sheenOpStr = sheenOp.toFixed(3);
      if (sheenOpStr !== this._lastSheenOp) {
        this._lastSheenOp = sheenOpStr;
        this.mainTitle.style.setProperty('--sheen-opacity', sheenOpStr);
      }
      if (sheenOp > 0.002) {
        this.mainTitle.style.setProperty('--sheen-pos', `${sheenPos.toFixed(1)}%`);
      }

      // Hairline divider reveal (5.25s -> 6.15s)
      const divProg = easeOutCubic((nt - 5.25) / 0.95);
      this.titleDivider.style.opacity = smoothstep(5.2, 5.55, nt).toFixed(4);
      this.divLeft.style.transform = `scaleX(${divProg.toFixed(4)})`;
      this.divRight.style.transform = `scaleX(${divProg.toFixed(4)})`;
      this.divDiamond.style.transform = `rotate(45deg) scale(${easeOutExpo((nt - 5.2) / 0.55).toFixed(4)})`;

      // Staggered subtitle reveal: BRIDGE · CONNECT · EMPOWER (5.45s -> 6.45s)
      this.subWords.forEach((el, idx) => {
        const start = 5.45 + idx * 0.22;
        const p = easeOutCubic((nt - start) / 0.72);
        el.style.opacity = p.toFixed(4);
        el.style.transform = `translate3d(0, ${((1 - p) * 7).toFixed(2)}px, 0)`;
      });
      this.subDots.forEach((el, idx) => {
        const start = 5.62 + idx * 0.22;
        const p = easeOutExpo((nt - start) / 0.45);
        el.style.opacity = p.toFixed(4);
        el.style.transform = `scale(${p.toFixed(4)})`;
      });
    }

    // ---------------------------------------------------------
    // 2. LOWER-CENTER 4-NODE INITIALIZATION HUD (6.55s -> 12.2s)
    // ---------------------------------------------------------
    if (nt < 6.50) {
      if (!this._hudHidden) {
        this._hudHidden = true;
        this.initHud.style.opacity = '0';
        this.progressFill.style.transform = 'scaleX(0)';
        this._lastProgStr = '0.0000';
        if (this._lastCometActive && this.progressComet) {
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
      const hudAlpha = smoothstep(6.55, 7.35, nt);
      const hudLift = (1 - easeOutCubic((nt - 6.55) / 0.85)) * 16;
      this.initHud.style.opacity = hudAlpha.toFixed(4);
      this.initHud.style.transform = `translate3d(-50%, ${hudLift.toFixed(2)}px, 0)`;

      const rawP = clamp01((nt - 6.95) / 3.70);
      const wave = Math.sin(rawP * Math.PI * 8) * 0.012 * (1 - rawP);
      const prog = clamp01(Math.pow(rawP, 0.92) + wave);
      const pct = Math.min(100, Math.round(prog * 100));

      const progStr = prog.toFixed(4);
      if (progStr !== this._lastProgStr) {
        this._lastProgStr = progStr;
        this.progressFill.style.transform = `scaleX(${progStr})`;
      }
      const cometActive = rawP > 0.01 && rawP < 0.995;
      if (this.progressComet) {
        if (cometActive !== this._lastCometActive) {
          this._lastCometActive = cometActive;
          this.progressComet.classList.toggle('active', cometActive);
        }
        if (cometActive) {
          this.progressComet.style.transform = `translate3d(${(prog * this.cachedTrackWidth).toFixed(1)}px, -50%, 0)`;
        }
      }
      if (pct !== this.lastPct) {
        this.lastPct = pct;
        this.statusPercent.textContent = `${String(pct).padStart(2, '0')}%`;
      }
    }

    // Dirty-checked 4-node ring sweeps & state lock-ins (zero forced offsetWidth reflow!)
    for (const n of this.nodes) {
      if (nt < n.start) {
        if (n.phase !== 0) {
          n.phase = 0;
          n.pulsed = false;
          n.el.classList.remove('scanning', 'active', 'pulse');
          n.arc.style.strokeDashoffset = `${RING_CIRCUMFERENCE.toFixed(2)}`;
          if (n.lastStateText !== 'STANDBY') {
            n.lastStateText = 'STANDBY';
            n.stateEl.textContent = 'STANDBY';
          }
        }
      } else if (nt < n.end) {
        const localP = easeOutCubic((nt - n.start) / (n.end - n.start));
        if (n.phase !== 1) {
          n.phase = 1;
          n.el.classList.add('scanning');
          n.el.classList.remove('active');
          if (n.lastStateText !== n.scanText) {
            n.lastStateText = n.scanText;
            n.stateEl.textContent = n.scanText;
          }
        }
        n.arc.style.strokeDashoffset = `${(RING_CIRCUMFERENCE * (1 - localP)).toFixed(2)}`;
      } else {
        if (n.phase !== 2) {
          n.phase = 2;
          n.el.classList.remove('scanning');
          n.el.classList.add('active');
          n.arc.style.strokeDashoffset = '0';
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

    // Final READY status flip (10.65s+)
    if (nt >= 10.65 && !this.isReadyAnnounced) {
      this.isReadyAnnounced = true;
      this.statusText.textContent = 'ANTIGRAVITY READY';
      this.statusText.classList.add('ready');
    } else if (nt < 10.65 && this.isReadyAnnounced) {
      this.isReadyAnnounced = false;
      this.statusText.textContent = 'INITIALIZING ANTIGRAVITY...';
      this.statusText.classList.remove('ready');
    }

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

    // Dynamic refresh-rate budget reference line
    const frameBudget = 1000 / Math.max(30, this.refreshHz || 165);
    const maxMs = Math.max(16.0, frameBudget * 2.5);
    const yTarget = h - (frameBudget / maxMs) * h;
    ctx.strokeStyle = 'rgba(94, 242, 200, 0.28)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, yTarget);
    ctx.lineTo(w, yTarget);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rolling frame-time waveform
    const len = this.frameHistory.length;
    ctx.strokeStyle = '#7ce2ff';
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
