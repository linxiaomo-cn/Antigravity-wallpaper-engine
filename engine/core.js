(() => {
  const THEMES = /*__THEMES_PLACEHOLDER__*/{};
  const THEME_KEYS = Object.keys(THEMES);
  const DEFAULT_THEME_KEY = THEME_KEYS[0] || 'Default';
  const IS_CODEX = typeof location !== 'undefined' && location.protocol === 'app:';

  function ensureCodexShell() {
    if (!IS_CODEX) return null;
    let shell = document.querySelector('.agy-shell');
    if (shell && shell.isConnected) return shell;
    const candidate = document.querySelector('#root div[class*="--app-shell-left-panel-width"]')
      || document.querySelector('#root > div.contents > div')
      || document.getElementById('root');
    if (candidate) candidate.classList.add('agy-shell');
    return candidate;
  }

  const STORAGE_THEME = 'agy_theme_v3';
  const STORAGE_BUBBLE = 'agy_bubble_v3';
  const STORAGE_INPUT = 'agy_input_v3';
  const STORAGE_DIMMING = 'agy_dimming_v3';
  const STORAGE_CHAT_OPACITY = 'agy_chat_opacity_v3';
  const STORAGE_WP_ENABLED = 'agy_wp_enabled_v3';
  const STORAGE_CUSTOM_WP = 'agy_custom_wp_v3';
  const STORAGE_USER_AVATAR = 'agy_user_avatar_v3';
  const STORAGE_AGENT_AVATAR = 'agy_agent_avatar_v3';
  const STORAGE_GLASS_BLUR = 'agy_glass_blur_v3';
  const STORAGE_AVATAR_SIZE = 'agy_avatar_size_v3';
  const STORAGE_AVATAR_RADIUS = 'agy_avatar_radius_v3';
  const STORAGE_LIVE_WP = 'agy_live_wp_v3';
  const STORAGE_LIVE_PAUSE_BLUR = 'agy_live_pause_blur_v3';
  const STORAGE_LIVE_AUDIO = 'agy_live_audio_v3';
  const STORAGE_AUTO_CONTRAST = 'agy_auto_contrast_v3';
  const STORAGE_DX11_BLOCKED_UA = 'agy_dx11_blocked_ua_v1';

  window.__AGY_SESSION_DISABLED__ = false;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function isSafeImageRef(val) {
    const str = String(val || '').trim();
    if (!str || str === 'none') return true;
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);(?:base64,[A-Za-z0-9+/=\s]+|[^"'<>()]+)$/i.test(str);
  }

  let __agyStateCache = null;
  function invalidateStateCache() {
    __agyStateCache = null;
  }

  function parseIntSafe(val, fallback, minVal, maxVal) {
    if (val === undefined || val === null || val === '') return fallback;
    const n = parseInt(val, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(maxVal, Math.max(minVal, n));
  }

  function isDx11BlockedForCurrentHost() {
    const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
    if (window.__AGY_DX11_UNSUPPORTED__) {
      if (ua) {
        try { localStorage.setItem(STORAGE_DX11_BLOCKED_UA, ua); } catch (e) {}
      }
      return true;
    }
    if (!ua) return false;
    try {
      const savedUa = localStorage.getItem(STORAGE_DX11_BLOCKED_UA) || String(window.__AGY_DX11_BLOCKED_UA__ || '');
      if (savedUa && savedUa === ua) {
        window.__AGY_DX11_UNSUPPORTED__ = true;
        if (window.__AGY_DX11_BLOCKED_UA__ !== ua) {
          agyFetchJson(`/api/we/dx11-status?blocked=1&ua=${encodeURIComponent(ua)}&err=Cached`).catch(() => {});
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  const CHECK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const INPUT_STYLES = {
    'sync': {
      label: '同步主题装饰边框',
      desc: '跟随当前主题配色边框与顶部 SVG 装饰挂件'
    },
    'double_gold': {
      label: '琥珀鎏金双线边框',
      desc: '暖金色金属双层边框搭配角落花纹饰线'
    },
    'glass': {
      label: '通透水晶玻璃',
      desc: '提高透光度，让背景壁纸画面更清晰地透出'
    },
    'minimal': {
      label: '极简纯净',
      desc: '简洁细腻边框，不显示顶部装饰贴纸'
    }
  };

  function getState() {
    if (__agyStateCache) return __agyStateCache;
    const init = window.__AGY_INITIAL_CONFIG__ || {};
    const rawTheme = localStorage.getItem(STORAGE_THEME) || init.themeName || DEFAULT_THEME_KEY;
    const themeName = THEMES[rawTheme] ? rawTheme : DEFAULT_THEME_KEY;
    const rawBubble = localStorage.getItem(STORAGE_BUBBLE) || init.bubbleName || themeName;
    const bubbleName = THEMES[rawBubble] ? rawBubble : themeName;
    const inputStyle = localStorage.getItem(STORAGE_INPUT) || init.inputStyle || 'sync';
    const dimming = parseIntSafe(localStorage.getItem(STORAGE_DIMMING) ?? init.dimming, 69, 0, 92);
    const chatOpacity = parseIntSafe(localStorage.getItem(STORAGE_CHAT_OPACITY) ?? init.chatOpacity, 28, 0, 92);
    const wpEnabled = localStorage.getItem(STORAGE_WP_ENABLED) !== null
      ? localStorage.getItem(STORAGE_WP_ENABLED) !== 'false'
      : (init.wpEnabled !== undefined ? init.wpEnabled : true);
    const rawCustomWp = localStorage.getItem(STORAGE_CUSTOM_WP) || init.customWp || '';
    const customWp = isSafeImageRef(rawCustomWp) ? rawCustomWp : '';
    const rawUserAv = localStorage.getItem(STORAGE_USER_AVATAR) ?? init.userAvatar ?? '';
    const userAvatar = isSafeImageRef(rawUserAv) ? rawUserAv : '';
    const rawAgentAv = localStorage.getItem(STORAGE_AGENT_AVATAR) ?? init.agentAvatar ?? '';
    const agentAvatar = isSafeImageRef(rawAgentAv) ? rawAgentAv : '';
    const glassBlur = parseIntSafe(localStorage.getItem(STORAGE_GLASS_BLUR) ?? init.glassBlur, 3, 0, 24);
    const avatarSize = parseIntSafe(localStorage.getItem(STORAGE_AVATAR_SIZE) ?? init.avatarSize, 32, 16, 64);
    const avatarRadius = parseIntSafe(localStorage.getItem(STORAGE_AVATAR_RADIUS) ?? init.avatarRadius, 50, 0, 50);
    let liveWp = null;
    try {
      const rawLive = localStorage.getItem(STORAGE_LIVE_WP);
      if (rawLive !== null) {
        liveWp = rawLive ? JSON.parse(rawLive) : null;
      } else if (init.liveWp && typeof init.liveWp === 'object') {
        liveWp = init.liveWp;
      }
    } catch (e) {
      liveWp = null;
    }
    const livePauseBlur = localStorage.getItem(STORAGE_LIVE_PAUSE_BLUR) !== null
      ? localStorage.getItem(STORAGE_LIVE_PAUSE_BLUR) === 'true'
      : Boolean(init.livePauseBlur);
    const liveAudio = localStorage.getItem(STORAGE_LIVE_AUDIO) !== null
      ? localStorage.getItem(STORAGE_LIVE_AUDIO) === 'true'
      : Boolean(init.liveAudio);
    const autoContrast = localStorage.getItem(STORAGE_AUTO_CONTRAST) !== null
      ? localStorage.getItem(STORAGE_AUTO_CONTRAST) !== 'false'
      : (init.autoContrast !== undefined ? Boolean(init.autoContrast) : true);
    __agyStateCache = { themeName, bubbleName, inputStyle, dimming, chatOpacity, wpEnabled, customWp, userAvatar, agentAvatar, glassBlur, avatarSize, avatarRadius, liveWp, livePauseBlur, liveAudio, autoContrast };
    return __agyStateCache;
  }

  function agyFetchJson(apiPath) {
    const base = window.__AGY_MEDIA_BASE__ || '';
    const tok = window.__AGY_API_TOKEN__ || '';
    const withToken = (p) => {
      if (!tok || !String(p).startsWith('/api/') || String(p).includes('token=')) return p;
      return p + (String(p).includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(tok);
    };
    const signedPath = withToken(apiPath);
    if (!IS_CODEX && base) {
      return fetch(`${base}${signedPath}`).then(r => r.json());
    }
    if (typeof window.agyBridgeCall === 'function') {
      return new Promise((resolve, reject) => {
        window.__AGY_BRIDGE_PENDING__ = window.__AGY_BRIDGE_PENDING__ || {};
        const reqId = 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        window.__AGY_BRIDGE_RESOLVE__ = (id, bodyStr) => {
          const cb = window.__AGY_BRIDGE_PENDING__[id];
          if (!cb) return;
          delete window.__AGY_BRIDGE_PENDING__[id];
          try { cb.resolve(JSON.parse(bodyStr || '{}')); } catch (e) { cb.reject(e); }
        };
        const t = setTimeout(() => {
          if (window.__AGY_BRIDGE_PENDING__[reqId]) {
            delete window.__AGY_BRIDGE_PENDING__[reqId];
            reject(new Error('Bridge timeout'));
          }
        }, 45000);
        window.__AGY_BRIDGE_PENDING__[reqId] = {
          resolve: (v) => { clearTimeout(t); resolve(v); },
          reject: (e) => { clearTimeout(t); reject(e); }
        };
        window.agyBridgeCall(JSON.stringify({ reqId, path: signedPath }));
      });
    }
    return base ? fetch(`${base}${signedPath}`).then(r => r.json()) : Promise.reject(new Error('No media base'));
  }

  function resolveCodexMediaUrl(id, relFile, cb, priority = false) {
    if (!id || !relFile) return;
    window.__AGY_CODEX_MEDIA_CACHE__ = window.__AGY_CODEX_MEDIA_CACHE__ || {};
    window.__AGY_CODEX_MEDIA_KEYS__ = window.__AGY_CODEX_MEDIA_KEYS__ || [];
    window.__AGY_CODEX_MEDIA_QUEUE__ = window.__AGY_CODEX_MEDIA_QUEUE__ || [];
    window.__AGY_CODEX_MEDIA_INFLIGHT__ = window.__AGY_CODEX_MEDIA_INFLIGHT__ || 0;
    const k = `${id}|${relFile}`;
    if (window.__AGY_CODEX_MEDIA_CACHE__[k]) {
      const idx = window.__AGY_CODEX_MEDIA_KEYS__.indexOf(k);
      if (idx >= 0) {
        window.__AGY_CODEX_MEDIA_KEYS__.splice(idx, 1);
        window.__AGY_CODEX_MEDIA_KEYS__.push(k);
      }
      cb(window.__AGY_CODEX_MEDIA_CACHE__[k]);
      return;
    }
    const pumpQueue = () => {
      while (window.__AGY_CODEX_MEDIA_INFLIGHT__ < 2 && window.__AGY_CODEX_MEDIA_QUEUE__.length > 0) {
        const job = window.__AGY_CODEX_MEDIA_QUEUE__.shift();
        if (window.__AGY_CODEX_MEDIA_CACHE__[job.k]) {
          job.cb(window.__AGY_CODEX_MEDIA_CACHE__[job.k]);
          continue;
        }
        window.__AGY_CODEX_MEDIA_INFLIGHT__++;
        agyFetchJson(`/api/we/media-data?id=${encodeURIComponent(job.id)}&file=${encodeURIComponent(job.relFile)}`)
          .then((res) => {
            if (!res || !res.ok || !res.dataUrl) return null;
            try {
              const comma = res.dataUrl.indexOf(',');
              if (comma > 0 && res.dataUrl.slice(0, comma).includes(';base64')) {
                const mime = res.dataUrl.slice(5, comma).split(';')[0] || 'application/octet-stream';
                const bin = atob(res.dataUrl.slice(comma + 1));
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                return URL.createObjectURL(new Blob([bytes], { type: mime }));
              }
            } catch (e) {}
            return res.dataUrl;
          })
          .then((finalUrl) => {
            if (finalUrl) {
              window.__AGY_CODEX_MEDIA_CACHE__[job.k] = finalUrl;
              const keys = window.__AGY_CODEX_MEDIA_KEYS__;
              const existIdx = keys.indexOf(job.k);
              if (existIdx >= 0) keys.splice(existIdx, 1);
              keys.push(job.k);
              const curLive = getState().liveWp;
              const pinnedKey = curLive && curLive.id && curLive.relFile ? `${curLive.id}|${curLive.relFile}` : '';
              while (keys.length > 36) {
                const evictIdx = keys.findIndex((ck) => ck !== pinnedKey);
                if (evictIdx < 0) break;
                const oldKey = keys.splice(evictIdx, 1)[0];
                const oldUrl = window.__AGY_CODEX_MEDIA_CACHE__[oldKey];
                delete window.__AGY_CODEX_MEDIA_CACHE__[oldKey];
                if (oldUrl && String(oldUrl).startsWith('blob:')) {
                  try { URL.revokeObjectURL(oldUrl); } catch (e) {}
                }
              }
              job.cb(finalUrl);
            } else {
              job.cb(null);
            }
          })
          .catch(() => { try { job.cb(null); } catch (e) {} })
          .finally(() => {
            window.__AGY_CODEX_MEDIA_INFLIGHT__ = Math.max(0, window.__AGY_CODEX_MEDIA_INFLIGHT__ - 1);
            pumpQueue();
          });
      }
    };
    const job = { id, relFile, k, cb };
    if (priority) window.__AGY_CODEX_MEDIA_QUEUE__.unshift(job);
    else window.__AGY_CODEX_MEDIA_QUEUE__.push(job);
    pumpQueue();
  }

  function buildMediaUrl(id, relFile) {
    const base = IS_CODEX ? 'https://agy-local.invalid' : (window.__AGY_MEDIA_BASE__ || '');
    if (!base || !id || !relFile) return '';
    if (IS_CODEX) {
      window.__AGY_CODEX_MEDIA_CACHE__ = window.__AGY_CODEX_MEDIA_CACHE__ || {};
      const cached = window.__AGY_CODEX_MEDIA_CACHE__[`${id}|${relFile}`];
      if (cached) return cached;
    }
    const encoded = String(relFile).split('/').map(seg => encodeURIComponent(seg).replace(/'/g, '%27')).join('/');
    return `${base}/we/${encodeURIComponent(id).replace(/'/g, '%27')}/${encoded}`;
  }

  function stopVideoElement(vid) {
    if (!vid) return;
    try {
      if (vid.srcObject && typeof vid.srcObject.getTracks === 'function') {
        vid.srcObject.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
      }
      vid.srcObject = null;
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    } catch (e) {}
  }

  function stopStandaloneSceneEngine() {
    if (window.__AGY_SCENE_ENGINE__) {
      try {
        window.__AGY_SCENE_ENGINE__.destroy();
      } catch (e) {}
      window.__AGY_SCENE_ENGINE__ = null;
    }
  }

  function mountStandaloneSceneEngine(layer, live, mediaUrl) {
    stopStandaloneSceneEngine();

    const glCanvas = document.createElement('canvas');
    glCanvas.id = 'agy-live-wp-webgl';
    glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block;background:#070910;';
    layer.appendChild(glCanvas);

    const ptCanvas = document.createElement('canvas');
    ptCanvas.id = 'agy-live-wp-particles';
    ptCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block;';
    layer.appendChild(ptCanvas);

    let destroyed = false;
    let rafId = 0;
    let gl = null;
    let prog = null;
    let tex = null;
    let glBuf = null;
    let glVs = null;
    let glFs = null;
    let imgAspect = 16 / 9;
    let texReady = false;
    let hasDrawnFirstFrame = false;

    const cfg = {
      windStrength: 0.65,
      waterStrength: 0.25,
      shimmerStrength: 0.45,
      particles: ['dust', 'star']
    };

    let targetMX = 0, targetMY = 0, curMX = 0, curMY = 0;
    const wpInitCfg = (live && live.settings && typeof live.settings === 'object') ? live.settings : {};
    let speedMult = Math.max(0.1, Math.min(3.0, (Number.isFinite(Number(wpInitCfg.speed)) ? Number(wpInitCfg.speed) : 100) / 100));
    let parallaxEnabled = wpInitCfg.mouseParallax !== undefined ? Boolean(wpInitCfg.mouseParallax) : true;
    const onMouseMove = (e) => {
      if (!parallaxEnabled) return;
      const w = window.innerWidth || 1920;
      const h = window.innerHeight || 1080;
      targetMX = ((e.clientX / w) - 0.5) * 2.0;
      targetMY = ((e.clientY / h) - 0.5) * 2.0;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    function drawWebglFrame() {
      if (destroyed || !gl || !prog || !prog._u || !texReady) return false;
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.useProgram(prog);
      gl.uniform2f(prog._u.mouse, curMX, curMY);
      gl.uniform1f(prog._u.parallaxOn, parallaxEnabled ? 1.0 : 0.0);
      gl.uniform1f(prog._u.canvasAspect, glCanvas.width / Math.max(1, glCanvas.height));
      gl.uniform1f(prog._u.imgAspect, imgAspect);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      hasDrawnFirstFrame = true;
      return true;
    }

    function resizeCanvases() {
      const scale = IS_CODEX ? 0.75 : 1;
      const cw = Math.max(640, Math.round((layer.clientWidth || window.innerWidth || 1920) * scale));
      const ch = Math.max(360, Math.round((layer.clientHeight || window.innerHeight || 1080) * scale));
      let glResized = false;
      if (glCanvas.width !== cw || glCanvas.height !== ch) {
        glCanvas.width = cw;
        glCanvas.height = ch;
        glResized = true;
        if (gl) gl.viewport(0, 0, cw, ch);
      }
      if (ptCanvas.width !== cw || ptCanvas.height !== ch) {
        ptCanvas.width = cw;
        ptCanvas.height = ch;
      }
      if (glResized && texReady) {
        drawWebglFrame();
      }
    }
    resizeCanvases();
    let layerRo = null;
    if (typeof ResizeObserver !== 'undefined') {
      try {
        layerRo = new ResizeObserver(resizeCanvases);
        layerRo.observe(layer);
      } catch (e) {}
    }
    window.addEventListener('resize', resizeCanvases, { passive: true });

    try {
      gl = glCanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
        || glCanvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
      if (gl) {
        const vsSrc = `
          attribute vec2 a_pos;
          varying vec2 v_uv;
          void main() {
            v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
            gl_Position = vec4(a_pos, 0.0, 1.0);
          }
        `;
        const fsSrc = `
          precision highp float;
          varying vec2 v_uv;
          uniform sampler2D u_tex;
          uniform vec2 u_mouse;
          uniform float u_parallaxOn;
          uniform float u_canvasAspect;
          uniform float u_imgAspect;

          void main() {
            // Object-fit: cover aspect ratio mapping (1:1 crisp, no artificial sway or ripple distortion)
            vec2 uv = v_uv;
            if (u_canvasAspect > u_imgAspect) {
              float scale = u_imgAspect / u_canvasAspect;
              uv.y = (uv.y - 0.5) * scale + 0.5;
            } else {
              float scale = u_canvasAspect / u_imgAspect;
              uv.x = (uv.x - 0.5) * scale + 0.5;
            }

            if (u_parallaxOn > 0.5) {
              uv = (uv - 0.5) * 0.968 + 0.5;
              float radial = length(v_uv - 0.5);
              uv += u_mouse * (0.0085 + radial * 0.006);
            }

            vec2 finalUv = clamp(uv, 0.001, 0.999);
            vec4 col = texture2D(u_tex, finalUv);
            gl_FragColor = vec4(col.rgb, 1.0);
          }
        `;
        const compile = (type, src) => {
          const s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
        };
        glVs = compile(gl.VERTEX_SHADER, vsSrc);
        glFs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (glVs && glFs) {
          prog = gl.createProgram();
          gl.attachShader(prog, glVs);
          gl.attachShader(prog, glFs);
          gl.linkProgram(prog);
          gl.useProgram(prog);

          glBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, glBuf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, 'a_pos');
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          prog._u = {
            mouse: gl.getUniformLocation(prog, 'u_mouse'),
            parallaxOn: gl.getUniformLocation(prog, 'u_parallaxOn'),
            canvasAspect: gl.getUniformLocation(prog, 'u_canvasAspect'),
            imgAspect: gl.getUniformLocation(prog, 'u_imgAspect')
          };
        }
      }
    } catch (e) {}

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (destroyed) return;
      imgAspect = (img.naturalWidth || 1920) / Math.max(1, img.naturalHeight || 1080);
      if (gl && prog) {
        resizeCanvases();
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        texReady = true;
        // Always paint initial frame immediately even if window is unfocused behind splash!
        drawWebglFrame();
      } else {
        glCanvas.style.background = `url("${mediaUrl}") center / cover no-repeat #070910`;
      }
      if (window.__AGY_SCENE_ENGINE__) window.__AGY_SCENE_ENGINE__._img = img;
      if (typeof scheduleAutoContrastUpdate === 'function') scheduleAutoContrastUpdate(true);

      let visualNotified = false;
      const notifyVisualReady = () => {
        if (visualNotified || destroyed) return;
        visualNotified = true;
        resizeCanvases();
        drawWebglFrame();
        agyFetchJson('/api/we/visual-ready').catch(() => {});
      };
      requestAnimationFrame(() => {
        if (destroyed) return;
        resizeCanvases();
        drawWebglFrame();
        requestAnimationFrame(notifyVisualReady);
      });
      setTimeout(notifyVisualReady, 160);
    };
    img.src = mediaUrl;

    const pCtx = ptCanvas.getContext('2d');
    let particles = [];
    function rebuildParticles() {
      const types = cfg.particles.length ? cfg.particles : ['dust', 'star'];
      const w = ptCanvas.width || 1920;
      const h = ptCanvas.height || 1080;
      particles = [];
      types.forEach(kind => {
        if (kind === 'lightshaft') return;
        const count = kind === 'rain' ? 95 : kind === 'snow' ? 65 : kind === 'star' ? 55 : 42;
        for (let i = 0; i < count; i++) {
          particles.push({
            kind,
            x: Math.random() * w,
            y: Math.random() * h,
            r: kind === 'petal' ? (3 + Math.random() * 4.5) : kind === 'rain' ? (12 + Math.random() * 14) : (1.2 + Math.random() * 2.6),
            vx: kind === 'rain' ? -1.8 : kind === 'petal' ? (0.45 + Math.random() * 0.9) : ((Math.random() - 0.5) * 0.55),
            vy: kind === 'ember' ? (-0.55 - Math.random() * 1.1) : kind === 'rain' ? (11 + Math.random() * 7) : kind === 'snow' || kind === 'petal' ? (0.45 + Math.random() * 0.95) : ((Math.random() - 0.5) * 0.35),
            phase: Math.random() * Math.PI * 2,
            alpha: 0.25 + Math.random() * 0.65
          });
        }
      });
    }
    rebuildParticles();

    agyFetchJson(`/api/we/scene-manifest?id=${encodeURIComponent(live.id)}`)
      .then(data => {
        if (destroyed || !data || !data.ok) return;
        cfg.windStrength = Number(data.windStrength) || 0.65;
        cfg.waterStrength = Number(data.waterStrength) || 0.25;
        cfg.shimmerStrength = Number(data.shimmerStrength) || 0.45;
        if (Array.isArray(data.particles) && data.particles.length) {
          cfg.particles = data.particles;
          rebuildParticles();
        }
      })
      .catch(() => {});

    const t0 = performance.now();
    let lastFrame = 0;
    let lastSimNow = t0;
    let simTime = 0;
    let cachedPauseBlur = Boolean(getState().livePauseBlur);
    let lastStateCheck = t0;
    function renderFrame(now) {
      if (destroyed) return;
      if (now - lastStateCheck > 2000) {
        lastStateCheck = now;
        cachedPauseBlur = Boolean(getState().livePauseBlur);
      }
      if (texReady && !hasDrawnFirstFrame) {
        drawWebglFrame();
      }
      if (document.hidden || (cachedPauseBlur && !document.hasFocus())) {
        rafId = 0;
        lastSimNow = 0;
        return;
      }
      if (now - lastFrame < (IS_CODEX ? 45 : 32)) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      const dt = lastSimNow > 0 ? Math.min(0.1, Math.max(0.001, (now - lastSimNow) * 0.001)) : 0.032;
      lastSimNow = now;
      lastFrame = now;
      simTime += dt * speedMult;
      const t = simTime;
      if (!parallaxEnabled) {
        targetMX = 0;
        targetMY = 0;
        curMX = 0;
        curMY = 0;
      } else {
        curMX += (targetMX - curMX) * 0.05;
        curMY += (targetMY - curMY) * 0.05;
      }

      if (gl && prog && prog._u && texReady) {
        drawWebglFrame();
      }

      if (pCtx) {
        const w = ptCanvas.width;
        const h = ptCanvas.height;
        pCtx.clearRect(0, 0, w, h);

        if (cfg.particles.includes('lightshaft')) {
          pCtx.save();
          pCtx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 3; i++) {
            const sway = Math.sin(t * 0.35 + i * 1.7) * 90;
            const x0 = w * (0.18 + i * 0.28) + sway;
            const grad = pCtx.createLinearGradient(x0, 0, x0 + 220, h * 0.85);
            const a = (0.045 + 0.025 * Math.sin(t * 0.7 + i)) * cfg.shimmerStrength;
            grad.addColorStop(0, `rgba(255, 240, 200, ${a.toFixed(4)})`);
            grad.addColorStop(1, 'rgba(255, 240, 200, 0)');
            pCtx.fillStyle = grad;
            pCtx.beginPath();
            pCtx.moveTo(x0 - 70, 0);
            pCtx.lineTo(x0 + 90, 0);
            pCtx.lineTo(x0 + 380, h);
            pCtx.lineTo(x0 + 60, h);
            pCtx.closePath();
            pCtx.fill();
          }
          pCtx.restore();
        }

        const pStep = (dt / 0.032) * speedMult;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += (p.vx + Math.sin(t * 1.2 + p.phase) * (p.kind === 'petal' || p.kind === 'snow' ? 0.45 : 0.15)) * pStep;
          p.y += p.vy * pStep;
          if (p.x < -20) p.x = w + 15;
          if (p.x > w + 20) p.x = -15;
          if (p.y < -20) p.y = h + 15;
          if (p.y > h + 20) p.y = -15;

          const twinkle = 0.55 + 0.45 * Math.sin(t * (p.kind === 'star' ? 2.6 : 1.5) + p.phase);
          const a = p.alpha * twinkle;

          if (p.kind === 'rain') {
            pCtx.strokeStyle = `rgba(186, 230, 253, ${(a * 0.42).toFixed(3)})`;
            pCtx.lineWidth = 1.1;
            pCtx.beginPath();
            pCtx.moveTo(p.x, p.y);
            pCtx.lineTo(p.x + p.vx * 1.4, p.y + p.r);
            pCtx.stroke();
          } else if (p.kind === 'petal') {
            pCtx.save();
            pCtx.translate(p.x, p.y);
            pCtx.rotate(t * 1.1 + p.phase);
            pCtx.fillStyle = `rgba(255, 210, 225, ${(a * 0.75).toFixed(3)})`;
            pCtx.beginPath();
            pCtx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.restore();
          } else if (p.kind === 'ember') {
            pCtx.fillStyle = `rgba(251, 146, 60, ${(a * 0.88).toFixed(3)})`;
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            pCtx.fill();
          } else if (p.kind === 'snow') {
            pCtx.fillStyle = `rgba(248, 250, 252, ${(a * 0.8).toFixed(3)})`;
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            pCtx.fill();
          } else {
            pCtx.fillStyle = p.kind === 'star'
              ? `rgba(224, 242, 254, ${(a * 0.85).toFixed(3)})`
              : `rgba(254, 243, 199, ${(a * 0.55).toFixed(3)})`;
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            pCtx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    }

    rafId = requestAnimationFrame(renderFrame);

    window.__AGY_SCENE_ENGINE__ = {
      _ver: 2,
      _img: img.complete && img.naturalWidth > 0 ? img : null,
      setSpeed(pct) {
        const n = Number(pct);
        speedMult = Number.isFinite(n) ? Math.max(0.1, Math.min(3.0, n / 100)) : 1.0;
      },
      setParallax(enabled) {
        parallaxEnabled = Boolean(enabled);
        if (!parallaxEnabled) {
          targetMX = 0;
          targetMY = 0;
          curMX = 0;
          curMY = 0;
        }
      },
      getSpeed() { return Math.round(speedMult * 100); },
      getParallax() { return parallaxEnabled; },
      resume() {
        if (!destroyed) {
          if (texReady) drawWebglFrame();
          if (!rafId) {
            rafId = requestAnimationFrame(renderFrame);
          }
        }
      },
      pause() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (layerRo) {
          try { layerRo.disconnect(); } catch (e) {}
          layerRo = null;
        }
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', resizeCanvases);
        try {
          if (gl && tex) gl.deleteTexture(tex);
          if (gl && glBuf) gl.deleteBuffer(glBuf);
          if (gl && glVs) gl.deleteShader(glVs);
          if (gl && glFs) gl.deleteShader(glFs);
          if (gl && prog) gl.deleteProgram(prog);
          if (gl) {
            const ext = gl.getExtension('WEBGL_lose_context');
            if (ext) ext.loseContext();
          }
        } catch (e) {}
      }
    };
  }

  function syncLiveWallpaper(st, mainTheme, overlayRgb, overlayAlpha) {
    const shell = ensureCodexShell() || document.querySelector('.agy-shell');
    const existing = document.getElementById('agy-live-wp-layer');
    const live = st.wpEnabled && st.liveWp && st.liveWp.id && st.liveWp.relFile ? st.liveWp : null;
    const mediaUrl = live ? buildMediaUrl(live.id, live.relFile) : '';

    if (!shell || !live || !mediaUrl) {
      stopStandaloneSceneEngine();
      if (window.__AGY_WE_PARALLAX_FN__) {
        window.removeEventListener('mousemove', window.__AGY_WE_PARALLAX_FN__);
        window.__AGY_WE_PARALLAX_FN__ = null;
      }
      if (window.__AGY_PARALLAX_RAF__) {
        cancelAnimationFrame(window.__AGY_PARALLAX_RAF__);
        window.__AGY_PARALLAX_RAF__ = 0;
      }
      if (existing) {
        stopVideoElement(existing.querySelector('video'));
        existing.remove();
        if (!isDx11BlockedForCurrentHost()) {
          agyFetchJson(`/api/we/activate-scene?id=close`).catch(() => {});
        }
      }
      return false;
    }

    let layer = existing;
    if (!layer || layer.parentNode !== shell) {
      stopStandaloneSceneEngine();
      if (layer) {
        stopVideoElement(layer.querySelector('video'));
        layer.remove();
      }
      layer = document.createElement('section');
      layer.id = 'agy-live-wp-layer';
      layer.setAttribute('aria-hidden', 'true');
      shell.insertBefore(layer, shell.firstChild);
    }

    const isDx11Scene = live.category === 'scene' || live.type === 'image';
    const wpCfg = (live && live.settings && typeof live.settings === 'object') ? live.settings : {};
    const effVol = wpCfg.volume !== undefined ? Number(wpCfg.volume) : 0;
    const dxPropsObj = { ...(wpCfg.customValues || {}) };
    if (wpCfg.audioRecording !== undefined) dxPropsObj.__audioprocessing = Boolean(wpCfg.audioRecording);
    if (wpCfg.schemeColor) dxPropsObj.__schemecolor = String(wpCfg.schemeColor);
    const customValsJson = JSON.stringify(dxPropsObj);
    const mediaKey = `${live.category || live.type}|${live.id}|${mediaUrl}|${isDx11Scene ? customValsJson : ''}`;
    if (window.__AGY_SCENE_ENGINE__ && window.__AGY_SCENE_ENGINE__._ver !== 2 && layer.dataset.mediaKey === mediaKey) {
      layer.dataset.mediaKey = '';
    }
    if (layer.dataset.mediaKey !== mediaKey) {
      layer.dataset.mediaKey = mediaKey;
      const base = window.__AGY_MEDIA_BASE__ || '';
      const useDx11Stream = !IS_CODEX && !isDx11BlockedForCurrentHost() && isDx11Scene && Boolean(base && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');

      const useDoubleBuffer = useDx11Stream || IS_CODEX;
      if (!useDoubleBuffer) {
        stopStandaloneSceneEngine();
        stopVideoElement(layer.querySelector('video'));
        layer.style.background = '';
        layer.innerHTML = '';
      } else {
        layer.style.background = '';
        // Double-buffering: keep the old <video>/<canvas> live & animating underneath while the new wallpaper loads/transcodes!
        layer.querySelectorAll('video, canvas, iframe').forEach(el => {
          el.dataset.agyStale = '1';
          el.removeAttribute('id');
        });
      }
      const cleanupStaleLayer = (curL) => {
        if (!curL) return;
        curL.querySelectorAll('[data-agy-stale="1"]').forEach(el => {
          if (el.tagName === 'VIDEO') stopVideoElement(el);
          el.remove();
        });
      };

      const reqKey = mediaKey;
      if (live.type === 'web') {
        const iframe = document.createElement('iframe');
        iframe.id = 'agy-live-wp-web';
        iframe.src = mediaUrl;
        iframe.setAttribute('sandbox', 'allow-scripts');
        iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;display:block;';
        layer.appendChild(iframe);
      } else if (isDx11Scene) {
        const needsVideoEl = useDx11Stream || (IS_CODEX && mediaUrl.startsWith('https://agy-local.invalid/'));
        let video = null;
        if (needsVideoEl) {
          video = document.createElement('video');
          video.id = 'agy-live-wp-video';
          video.crossOrigin = 'anonymous';
          video.autoplay = true;
          video.muted = true;
          video.playsInline = true;
          video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;display:block;opacity:0;transition:opacity 0.24s ease;';
          const existingScrim = layer.querySelector('#agy-live-wp-scrim');
          if (existingScrim) layer.insertBefore(video, existingScrim);
          else layer.appendChild(video);
        }

        if (useDx11Stream) {
          const prevSlot = window.__AGY_WE_ACTIVE_SLOT__ || '';
          const nextSlot = prevSlot === 'AGY_BG_A' ? 'AGY_BG_B' : 'AGY_BG_A';
          window.__AGY_WE_ACTIVE_SLOT__ = nextSlot;
          const propsParam = Object.keys(dxPropsObj).length
            ? `&props=${encodeURIComponent(customValsJson)}`
            : '';
          const volParam = `&volume=${Math.max(0, Math.min(100, Math.round(Number.isFinite(effVol) ? effVol : 0)))}`;
          agyFetchJson(`/api/we/activate-scene?id=${encodeURIComponent(live.id)}${propsParam}${volParam}&slot=${nextSlot}&_t=${Date.now()}`)
            .then(async (data) => {
              const curLayer = document.getElementById('agy-live-wp-layer');
              if (!curLayer || curLayer.dataset.mediaKey !== reqKey) return;
              if (!data || !data.ok || !data.sourceId) {
                stopStandaloneSceneEngine();
                curLayer.querySelectorAll('[data-agy-stale="1"]').forEach(el => {
                  if (el.tagName === 'VIDEO') stopVideoElement(el);
                  el.remove();
                });
                const sc = curLayer.querySelector('#agy-live-wp-scrim');
                const vOld = curLayer.querySelector('#agy-live-wp-video');
                if (vOld) vOld.remove();
                mountStandaloneSceneEngine(curLayer, live, mediaUrl);
                if (sc) curLayer.appendChild(sc);
                return;
              }
              const curVid = curLayer.querySelector('#agy-live-wp-video');
              if (!curVid) return;
              try {
                const stream = await navigator.mediaDevices.getUserMedia({
                  audio: false,
                  video: {
                    mandatory: {
                      chromeMediaSource: 'desktop',
                      chromeMediaSourceId: data.sourceId,
                      minWidth: 1920,
                      maxWidth: 2560,
                      minHeight: 1080,
                      maxHeight: 1440,
                      minFrameRate: 30,
                      maxFrameRate: 60
                    }
                  }
                });
                if (curLayer.dataset.mediaKey !== reqKey) {
                  stream.getTracks().forEach(t => t.stop());
                  return;
                }
                stopVideoElement(curVid);
                curVid.onplaying = () => {
                  const probe = document.createElement('canvas');
                  probe.width = 16;
                  probe.height = 9;
                  const pctx = probe.getContext('2d', { willReadFrequently: true });
                  const startedAt = Date.now();
                  const reveal = () => {
                    if (!curVid.isConnected) return;
                    curVid.style.opacity = '1';
                    if (typeof scheduleAutoContrastUpdate === 'function') scheduleAutoContrastUpdate(true);
                    setTimeout(() => {
                      if (!curLayer.isConnected) return;
                      curLayer.querySelectorAll('[data-agy-stale="1"]').forEach(el => {
                        if (el.tagName === 'VIDEO') stopVideoElement(el);
                        el.remove();
                      });
                      if (prevSlot && prevSlot !== nextSlot) {
                        agyFetchJson(`/api/we/activate-scene?id=close&slot=${prevSlot}`).catch(() => {});
                      }
                      agyFetchJson('/api/we/visual-ready').catch(() => {});
                    }, 260);
                  };
                  const pollFrame = () => {
                    if (!curVid.isConnected || curLayer.dataset.mediaKey !== reqKey) return;
                    let nonBlack = false;
                    if (pctx && curVid.videoWidth > 0) {
                      try {
                        pctx.drawImage(curVid, 0, 0, 16, 9);
                        const px = pctx.getImageData(0, 0, 16, 9).data;
                        let sum = 0;
                        for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
                        if (sum / (16 * 9 * 3) > 3.5) nonBlack = true;
                      } catch (e) { nonBlack = true; }
                    }
                    if (nonBlack || Date.now() - startedAt > 1500) {
                      reveal();
                    } else {
                      setTimeout(pollFrame, 60);
                    }
                  };
                  setTimeout(pollFrame, 60);
                };
                curVid.srcObject = stream;
                curVid.addEventListener('loadeddata', () => {
                  if (typeof scheduleAutoContrastUpdate === 'function') scheduleAutoContrastUpdate(true);
                }, { once: true });
                const p = curVid.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
                setTimeout(() => {
                  if (curVid.isConnected && curLayer.dataset.mediaKey === reqKey && curVid.style.opacity === '0') {
                    if (curVid.videoWidth > 0) {
                      curVid.style.opacity = '1';
                      if (typeof scheduleAutoContrastUpdate === 'function') scheduleAutoContrastUpdate(true);
                      setTimeout(() => agyFetchJson('/api/we/visual-ready').catch(() => {}), 260);
                    } else {
                      agyFetchJson(`/api/we/activate-scene?id=close&slot=${nextSlot}`).catch(() => {});
                      stopVideoElement(curVid);
                      curVid.remove();
                      cleanupStaleLayer(curLayer);
                      const sc = curLayer.querySelector('#agy-live-wp-scrim');
                      mountStandaloneSceneEngine(curLayer, live, mediaUrl);
                      if (sc) curLayer.appendChild(sc);
                    }
                  }
                }, 4500);
              } catch (e) {
                if (e && (e.name === 'NotReadableError' || e.name === 'NotAllowedError')) {
                  window.__AGY_DX11_UNSUPPORTED__ = true;
                  const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
                  if (ua) {
                    try { localStorage.setItem(STORAGE_DX11_BLOCKED_UA, ua); } catch (_) {}
                    agyFetchJson(`/api/we/dx11-status?blocked=1&ua=${encodeURIComponent(ua)}&err=${encodeURIComponent(e.name || '')}`).catch(() => {});
                  }
                }
                agyFetchJson(`/api/we/activate-scene?id=close&slot=${nextSlot}`).catch(() => {});
                stopStandaloneSceneEngine();
                curLayer.querySelectorAll('[data-agy-stale="1"]').forEach(el => {
                  if (el.tagName === 'VIDEO') stopVideoElement(el);
                  el.remove();
                });
                const sc = curLayer.querySelector('#agy-live-wp-scrim');
                curVid.remove();
                mountStandaloneSceneEngine(curLayer, live, mediaUrl);
                if (sc) curLayer.appendChild(sc);
              }
            })
            .catch(() => {
              const curLayer = document.getElementById('agy-live-wp-layer');
              if (!curLayer || curLayer.dataset.mediaKey !== reqKey) return;
              stopStandaloneSceneEngine();
              curLayer.querySelectorAll('[data-agy-stale="1"]').forEach(el => {
                if (el.tagName === 'VIDEO') stopVideoElement(el);
                el.remove();
              });
              const sc = curLayer.querySelector('#agy-live-wp-scrim');
              const vOld = curLayer.querySelector('#agy-live-wp-video');
              if (vOld) vOld.remove();
              mountStandaloneSceneEngine(curLayer, live, mediaUrl);
              if (sc) curLayer.appendChild(sc);
              // Retry DX11 scene once after 3.5s in case Wallpaper Engine was still cold-starting
              if (!window.__AGY_DX11_RETRIED__?.[reqKey]) {
                window.__AGY_DX11_RETRIED__ = window.__AGY_DX11_RETRIED__ || {};
                window.__AGY_DX11_RETRIED__[reqKey] = true;
                setTimeout(() => {
                  const l2 = document.getElementById('agy-live-wp-layer');
                  if (l2 && l2.dataset.mediaKey === reqKey) {
                    l2.dataset.mediaKey = '';
                    applyTheme();
                  }
                }, 3500);
              }
            });
        } else {
          if (IS_CODEX && mediaUrl.startsWith('https://agy-local.invalid/')) {
            const isPkgVideo = Boolean(live.pkgSlice && live.pkgSlice.mediaKind === 'video');
            const fallbackToPreviewScene = () => {
              if (!live.previewFile) return;
              resolveCodexMediaUrl(live.id, live.previewFile, (prevUrl) => {
                const l2 = document.getElementById('agy-live-wp-layer');
                if (!prevUrl || !l2 || l2.dataset.mediaKey !== reqKey) return;
                stopVideoElement(video);
                try { video.remove(); } catch (e) {}
                const sc = l2.querySelector('#agy-live-wp-scrim');
                mountStandaloneSceneEngine(l2, live, prevUrl);
                if (sc) l2.appendChild(sc);
                cleanupStaleLayer(l2);
              }, true);
            };
            resolveCodexMediaUrl(live.id, live.relFile, (dataUrl) => {
              const curLayer = document.getElementById('agy-live-wp-layer');
              if (!curLayer || curLayer.dataset.mediaKey !== reqKey) return;
              if (dataUrl && isPkgVideo) {
                if (!video.isConnected) return;
                stopStandaloneSceneEngine();
                const revealVid = () => {
                  if (!video.isConnected || curLayer.dataset.mediaKey !== reqKey) return;
                  video.style.opacity = '1';
                  setTimeout(() => cleanupStaleLayer(curLayer), 240);
                };
                video.addEventListener('loadeddata', revealVid, { once: true });
                video.src = dataUrl;
                const p = video.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
                setTimeout(revealVid, 1200);
              } else if (dataUrl) {
                stopVideoElement(video);
                try { video.remove(); } catch (e) {}
                const sc = curLayer.querySelector('#agy-live-wp-scrim');
                mountStandaloneSceneEngine(curLayer, live, dataUrl);
                if (sc) curLayer.appendChild(sc);
                cleanupStaleLayer(curLayer);
              } else {
                fallbackToPreviewScene();
              }
            }, true);
          } else {
            if (video) {
              stopVideoElement(video);
              try { video.remove(); } catch (e) {}
            }
            const sc = layer.querySelector('#agy-live-wp-scrim');
            mountStandaloneSceneEngine(layer, live, mediaUrl);
            if (sc) layer.appendChild(sc);
            cleanupStaleLayer(layer);
          }
        }
      } else {
        const video = document.createElement('video');
        video.id = 'agy-live-wp-video';
        video.crossOrigin = 'anonymous';
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;display:block;will-change:transform;${IS_CODEX ? 'opacity:0;transition:opacity 0.24s ease;' : ''}`;
        const existingScrim = layer.querySelector('#agy-live-wp-scrim');
        if (existingScrim) layer.insertBefore(video, existingScrim);
        else layer.appendChild(video);
        if (IS_CODEX && mediaUrl.startsWith('https://agy-local.invalid/')) {
          resolveCodexMediaUrl(live.id, live.relFile, (dataUrl) => {
            const curLayer = document.getElementById('agy-live-wp-layer');
            if (!curLayer || curLayer.dataset.mediaKey !== reqKey) return;
            if (dataUrl) {
              if (!video.isConnected) return;
              stopStandaloneSceneEngine();
              const revealVid = () => {
                if (!video.isConnected || curLayer.dataset.mediaKey !== reqKey) return;
                video.style.opacity = '1';
                setTimeout(() => cleanupStaleLayer(curLayer), 240);
              };
              video.addEventListener('loadeddata', revealVid, { once: true });
              video.src = dataUrl;
              const p = video.play();
              if (p && typeof p.catch === 'function') p.catch(() => {});
              setTimeout(revealVid, 1200);
            } else if (live.previewFile) {
              // Video >28MB on Codex app://- sandbox: fall back to animated preview in standalone scene engine
              resolveCodexMediaUrl(live.id, live.previewFile, (prevUrl) => {
                const l2 = document.getElementById('agy-live-wp-layer');
                if (!prevUrl || !l2 || l2.dataset.mediaKey !== reqKey) return;
                stopVideoElement(video);
                try { video.remove(); } catch (e) {}
                const sc = l2.querySelector('#agy-live-wp-scrim');
                mountStandaloneSceneEngine(l2, live, prevUrl);
                if (sc) l2.appendChild(sc);
                cleanupStaleLayer(l2);
              }, true);
            }
          }, true);
        } else {
          video.addEventListener('loadeddata', () => {
            if (typeof scheduleAutoContrastUpdate === 'function') scheduleAutoContrastUpdate(true);
          }, { once: true });
          video.src = mediaUrl;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
        }
      }

      if (!layer.querySelector('#agy-live-wp-scrim')) {
        const scrim = document.createElement('div');
        scrim.id = 'agy-live-wp-scrim';
        scrim.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2;';
        layer.appendChild(scrim);
      }
    }

    const fitMode = wpCfg.fit || 'cover';
    const posX = wpCfg.posX !== undefined ? Number(wpCfg.posX) : 50;
    const posY = wpCfg.posY !== undefined ? Number(wpCfg.posY) : 50;
    const flipH = Boolean(wpCfg.flip);
    const speedPct = wpCfg.speed !== undefined ? Number(wpCfg.speed) : 100;
    const volPct = wpCfg.volume !== undefined ? Number(wpCfg.volume) : 0;
    const mouseParallax = wpCfg.mouseParallax !== undefined ? Boolean(wpCfg.mouseParallax) : true;
    const imgFilter = wpCfg.imageFilter || 'none';
    const showCol = Boolean(wpCfg.showColor);
    const brs = showCol && wpCfg.brightness !== undefined ? Number(wpCfg.brightness) : 100;
    const con = showCol && wpCfg.contrast !== undefined ? Number(wpCfg.contrast) : 100;
    const sat = showCol && wpCfg.saturate !== undefined ? Number(wpCfg.saturate) : 100;
    const hue = showCol && wpCfg.hue !== undefined ? Number(wpCfg.hue) : 0;

    const filterParts = [];
    if (brs !== 100) filterParts.push(`brightness(${brs}%)`);
    if (con !== 100) filterParts.push(`contrast(${con}%)`);
    if (sat !== 100) filterParts.push(`saturate(${sat}%)`);
    if (hue !== 0) filterParts.push(`hue-rotate(${hue}deg)`);
    if (imgFilter === 'sepia') filterParts.push('sepia(82%)');
    else if (imgFilter === 'grayscale') filterParts.push('grayscale(100%)');
    else if (imgFilter === 'invert') filterParts.push('invert(100%)');
    else if (imgFilter === 'crt') filterParts.push('contrast(118%) saturate(130%) brightness(94%)');
    const filterCss = filterParts.length ? filterParts.join(' ') : 'none';

    window.__AGY_WE_PARALLAX_ON__ = mouseParallax;
    window.__AGY_WE_FLIP_H__ = flipH;
    if (window.__AGY_WE_PARALLAX_FN__) {
      window.removeEventListener('mousemove', window.__AGY_WE_PARALLAX_FN__);
      window.__AGY_WE_PARALLAX_FN__ = null;
    }
    if (!mouseParallax) {
      window.__AGY_PARALLAX_LAST_TX__ = '';
      window.__AGY_PARALLAX_NX__ = 0;
      window.__AGY_PARALLAX_NY__ = 0;
    }
    if (mouseParallax) {
      window.__AGY_PARALLAX_RAF__ = window.__AGY_PARALLAX_RAF__ || 0;
      window.__AGY_PARALLAX_LAST_TX__ = '';
      window.__AGY_PARALLAX_LAST_TS__ = 0;
      window.__AGY_WE_PARALLAX_FN__ = (ev) => {
        if (!window.__AGY_WE_PARALLAX_ON__) return;
        window.__AGY_PARALLAX_NX__ = (ev.clientX / Math.max(1, window.innerWidth)) - 0.5;
        window.__AGY_PARALLAX_NY__ = (ev.clientY / Math.max(1, window.innerHeight)) - 0.5;
        if (window.__AGY_PARALLAX_RAF__) return;
        window.__AGY_PARALLAX_RAF__ = requestAnimationFrame((now) => {
          window.__AGY_PARALLAX_RAF__ = 0;
          if (!window.__AGY_WE_PARALLAX_ON__) return;
          if (now - (window.__AGY_PARALLAX_LAST_TS__ || 0) < 30) return;
          const el = window.__AGY_PARALLAX_EL__ && window.__AGY_PARALLAX_EL__.isConnected
            ? window.__AGY_PARALLAX_EL__
            : document.querySelector('#agy-live-wp-layer > #agy-live-wp-video, #agy-live-wp-layer > #agy-live-wp-webgl, #agy-live-wp-layer > #agy-live-wp-web');
          if (!el) return;
          window.__AGY_PARALLAX_EL__ = el;
          const sx = window.__AGY_WE_FLIP_H__ ? -1 : 1;
          const tx = Math.round(-(window.__AGY_PARALLAX_NX__ || 0) * 14);
          const ty = Math.round(-(window.__AGY_PARALLAX_NY__ || 0) * 10);
          const nextTf = `scale(${1.022 * sx}, 1.022) translate(${tx}px, ${ty}px)`;
          if (window.__AGY_PARALLAX_LAST_TX__ === nextTf) return;
          window.__AGY_PARALLAX_LAST_TX__ = nextTf;
          window.__AGY_PARALLAX_LAST_TS__ = now;
          el.style.transform = nextTf;
        });
      };
      window.addEventListener('mousemove', window.__AGY_WE_PARALLAX_FN__, { passive: true });
    }

    const mediaEl = layer.querySelector('#agy-live-wp-video, #agy-live-wp-webgl, #agy-live-wp-web');
    if (mediaEl) {
      window.__AGY_PARALLAX_EL__ = mediaEl;
      const cssFit = fitMode === 'free' ? 'cover' : fitMode;
      if (mediaEl.style.objectFit !== cssFit) mediaEl.style.objectFit = cssFit;
      const nextPos = `${posX}% ${posY}%`;
      if (mediaEl.style.objectPosition !== nextPos) mediaEl.style.objectPosition = nextPos;
      const baseTf = mouseParallax
        ? `scale(${1.022 * (flipH ? -1 : 1)}, 1.022)`
        : (flipH ? 'scaleX(-1)' : 'none');
      if (!mouseParallax || !window.__AGY_PARALLAX_LAST_TX__) {
        if (mediaEl.style.transform !== baseTf) mediaEl.style.transform = baseTf;
      }
      if (mediaEl.style.filter !== filterCss) mediaEl.style.filter = filterCss;
      const nextRender = imgFilter === 'pixelate' ? 'pixelated' : 'auto';
      if (mediaEl.style.imageRendering !== nextRender) mediaEl.style.imageRendering = nextRender;
    }

    if (window.__AGY_SCENE_ENGINE__) {
      if (typeof window.__AGY_SCENE_ENGINE__.setSpeed === 'function') {
        window.__AGY_SCENE_ENGINE__.setSpeed(speedPct);
      }
      if (typeof window.__AGY_SCENE_ENGINE__.setParallax === 'function') {
        window.__AGY_SCENE_ENGINE__.setParallax(mouseParallax);
      }
    }

    const hasActiveDx11Video = Boolean(layer.querySelector('#agy-live-wp-video')?.srcObject);
    if (isDx11Scene && hasActiveDx11Video && !isDx11BlockedForCurrentHost()) {
      const targetVol = Math.max(0, Math.min(100, Math.round(Number.isFinite(effVol) ? effVol : 68)));
      if (window.__AGY_LAST_WE_VOL__ !== targetVol) {
        window.__AGY_LAST_WE_VOL__ = targetVol;
        if (window.__AGY_VOL_TIMER__) clearTimeout(window.__AGY_VOL_TIMER__);
        window.__AGY_VOL_TIMER__ = setTimeout(() => {
          agyFetchJson(`/api/we/set-volume?volume=${targetVol}`).catch(() => {});
        }, 50);
      }
    }

    const scrim = layer.querySelector('#agy-live-wp-scrim');
    if (scrim) {
      const secondaryGlowStop = mainTheme.secondaryGlow
        ? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
        : '';
      scrim.style.background = mainTheme.clearBackdrop
        ? `rgba(${overlayRgb}, ${overlayAlpha})`
        : `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${(overlayAlpha * 0.85).toFixed(3)}) 0%, rgba(${overlayRgb}, ${overlayAlpha.toFixed(3)}) 100%)`;
    }

    const vid = layer.querySelector('video');
    if (vid) {
      const normVol = Math.max(0, Math.min(1, (Number.isFinite(volPct) ? volPct : 68) / 100));
      try { vid.volume = normVol; } catch (e) {}
      vid.muted = !st.liveAudio || normVol === 0;
      if (!vid.srcObject && Number.isFinite(speedPct) && speedPct >= 10 && speedPct <= 300) {
        try { vid.playbackRate = speedPct / 100; } catch (e) {}
      }
      const shouldPause = document.hidden || (st.livePauseBlur && !document.hasFocus());
      const videoRevealed = vid.readyState >= 2 && vid.videoWidth > 0 && vid.style.opacity !== '0';
      if (shouldPause && videoRevealed && !vid.paused) {
        try { vid.pause(); } catch (e) {}
      } else if (!shouldPause && vid.paused) {
        const p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }
    return true;
  }

  // Downscale user/agent avatar uploads to 192x192 WebP once so theme_config.json stays tiny
  function compressAvatarFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const size = 192;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const natW = img.naturalWidth || size;
          const natH = img.naturalHeight || size;
          const side = Math.min(natW, natH);
          const sx = Math.max(0, Math.floor((natW - side) / 2));
          const sy = Math.max(0, Math.floor((natH - side) / 2));
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          const out = canvas.toDataURL('image/webp', 0.88);
          callback(out && out.startsWith('data:image/webp') ? out : canvas.toDataURL('image/png'));
        } catch (e) {
          callback(String(reader.result || ''));
        }
      };
      img.onerror = () => callback(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  // Downscale custom wallpaper uploads to max 2560px WebP so localStorage (5MB limit) never throws QuotaExceededError
  function compressWallpaperFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxBytes = 1800000;
          let maxDim = 2560;
          let quality = 0.86;
          let out = '';
          for (let attempt = 0; attempt < 4; attempt++) {
            let w = img.naturalWidth || 1920;
            let h = img.naturalHeight || 1080;
            if (Math.max(w, h) > maxDim) {
              const scale = maxDim / Math.max(w, h);
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            out = canvas.toDataURL('image/webp', quality);
            if (!out || !out.startsWith('data:image/webp')) {
              out = canvas.toDataURL('image/jpeg', quality);
            }
            if (out.length <= maxBytes) break;
            maxDim = Math.round(maxDim * 0.78);
            quality = Math.max(0.62, quality - 0.08);
          }
          callback(out || String(reader.result || ''));
        } catch (e) {
          callback(String(reader.result || ''));
        }
      };
      img.onerror = () => callback(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function scheduleSaveConfig(st) {
    if (!window.agySaveThemeConfig || window.__AGY_SUPPRESS_SAVE__) return;
    let json = '';
    try { json = JSON.stringify(st); } catch (e) { return; }
    if (json === window.__AGY_LAST_SAVED_CFG__) return;
    if (window.__AGY_SAVE_CFG_TIMER__) clearTimeout(window.__AGY_SAVE_CFG_TIMER__);
    window.__AGY_SAVE_CFG_TIMER__ = setTimeout(() => {
      window.__AGY_SAVE_CFG_TIMER__ = 0;
      if (window.__AGY_SUPPRESS_SAVE__) return;
      try {
        window.__AGY_LAST_SAVED_CFG__ = json;
        window.agySaveThemeConfig(json);
      } catch (e) {}
    }, 120);
  }

  // Pre-bake L-shaped header/sidebar glass blur once per theme/dimming change to avoid per-frame GPU backdrop readback
  function syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, tintBg, blurStr) {
    const shell = document.querySelector('.agy-shell');
    if (!wpUrl) {
      if (shell) shell.style.removeProperty('--agy-l-glass-bg');
      return;
    }
    const key = `${wpUrl.slice(0, 64)}|${wpUrl.length}|${overlayRgb}|${overlayAlpha.toFixed(3)}|${tintBg}|${blurStr}`;
    window.__AGY_BLUR_CACHE__ = window.__AGY_BLUR_CACHE__ || {};
    const cached = window.__AGY_BLUR_CACHE__[key];
    if (cached) {
      if (shell) shell.style.setProperty('--agy-l-glass-bg', 'url("' + cached + '")');
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const w = 640;
        const h = Math.max(180, Math.round((img.naturalHeight || 1440) * (w / (img.naturalWidth || 2560))));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const pxMatch = String(blurStr !== undefined ? blurStr : '3px').match(/(\d+(?:\.\d+)?)/);
        const scaledBlur = Math.max(0, Math.min(16, Math.round((pxMatch ? parseFloat(pxMatch[1]) : 3) * 0.75)));
        ctx.filter = scaledBlur > 0 ? `blur(${scaledBlur}px)` : 'none';
        ctx.drawImage(img, -12, -12, w + 24, h + 24);
        ctx.filter = 'none';
        ctx.fillStyle = `rgba(${overlayRgb}, ${overlayAlpha})`;
        ctx.fillRect(0, 0, w, h);
        if (tintBg) {
          ctx.fillStyle = tintBg;
          ctx.fillRect(0, 0, w, h);
        }
        const baked = canvas.toDataURL('image/webp', 0.85);
        window.__AGY_BLUR_CACHE__[key] = baked;
        const blurKeys = Object.keys(window.__AGY_BLUR_CACHE__);
        while (blurKeys.length > 8) {
          delete window.__AGY_BLUR_CACHE__[blurKeys.shift()];
        }
        const curShell = document.querySelector('.agy-shell');
        if (curShell) curShell.style.setProperty('--agy-l-glass-bg', 'url("' + baked + '")');
      } catch (e) {}
    };
    img.src = wpUrl;
  }

  /** Scale rgb/rgba stops inside a CSS color or gradient while preserving stop ratios. */
  function scaleCssAlpha(cssStr, targetAlpha) {
    const str = String(cssStr || '');
    const clamped = Math.min(0.98, Math.max(0, Number(targetAlpha) || 0));
    const matches = [...str.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/gi)];
    if (!matches.length) return str;
    const maxAlpha = Math.max(0.01, ...matches.map(m => (m[4] !== undefined ? parseFloat(m[4]) : 1)));
    const ratio = clamped / maxAlpha;
    return str.replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/gi, (_, r, g, b, a) => {
      const orig = a !== undefined ? parseFloat(a) : 1;
      const next = Math.min(0.98, Math.max(0, orig * ratio));
      return `rgba(${r}, ${g}, ${b}, ${next.toFixed(2)})`;
    });
  }

  function applyTheme(overrides = {}) {
    if (window.__AGY_SESSION_DISABLED__) return;
    invalidateStateCache();
    const st = { ...getState(), ...overrides };
    const safeSetItem = (k, v) => {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (e) {
        return false;
      }
    };
    safeSetItem(STORAGE_THEME, st.themeName);
    safeSetItem(STORAGE_BUBBLE, st.bubbleName);
    safeSetItem(STORAGE_INPUT, st.inputStyle);
    safeSetItem(STORAGE_DIMMING, String(st.dimming));
    safeSetItem(STORAGE_CHAT_OPACITY, String(st.chatOpacity));
    safeSetItem(STORAGE_WP_ENABLED, String(st.wpEnabled));
    if (overrides.glassBlur !== undefined) safeSetItem(STORAGE_GLASS_BLUR, String(st.glassBlur));
    if (overrides.avatarSize !== undefined) safeSetItem(STORAGE_AVATAR_SIZE, String(st.avatarSize));
    if (overrides.avatarRadius !== undefined) safeSetItem(STORAGE_AVATAR_RADIUS, String(st.avatarRadius));
    if (overrides.liveWp !== undefined) {
      safeSetItem(STORAGE_LIVE_WP, overrides.liveWp ? JSON.stringify(overrides.liveWp) : '');
    } else if (st.liveWp && localStorage.getItem(STORAGE_LIVE_WP) === null) {
      safeSetItem(STORAGE_LIVE_WP, JSON.stringify(st.liveWp));
    }
    if (overrides.livePauseBlur !== undefined) safeSetItem(STORAGE_LIVE_PAUSE_BLUR, String(Boolean(overrides.livePauseBlur)));
    if (overrides.liveAudio !== undefined) safeSetItem(STORAGE_LIVE_AUDIO, String(Boolean(overrides.liveAudio)));
    if (overrides.autoContrast !== undefined) safeSetItem(STORAGE_AUTO_CONTRAST, String(Boolean(overrides.autoContrast)));
    // Isolate large image data URLs so a QuotaExceededError never aborts other settings above.
    if (overrides.customWp !== undefined && isSafeImageRef(overrides.customWp)) {
      if (!safeSetItem(STORAGE_CUSTOM_WP, overrides.customWp)) {
        st.customWp = '';
      }
    }
    if (overrides.userAvatar !== undefined && isSafeImageRef(overrides.userAvatar)) {
      safeSetItem(STORAGE_USER_AVATAR, overrides.userAvatar);
    }
    if (overrides.agentAvatar !== undefined && isSafeImageRef(overrides.agentAvatar)) {
      safeSetItem(STORAGE_AGENT_AVATAR, overrides.agentAvatar);
    }
    invalidateStateCache();

    scheduleSaveConfig(st);

    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
    const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
    const wpUrl = st.customWp || mainTheme.wallpaper || '';

    const oldLegacy = document.getElementById('antigravity-ho-ly-chibi-theme');
    if (oldLegacy) oldLegacy.remove();

    let styleEl = document.getElementById('antigravity-custom-theme-active');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'antigravity-custom-theme-active';
      document.head.appendChild(styleEl);
    }

    const overlayAlpha = mainTheme.clearBackdrop
      ? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
      : Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));
    const overlayRgb = mainTheme.overlayRgb || '10, 7, 6';
    const bgPosition = mainTheme.bgPosition || 'center center';
    const secondaryGlowStop = mainTheme.secondaryGlow
      ? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
      : '';

    const isLiveWpActive = syncLiveWallpaper(st, mainTheme, overlayRgb, overlayAlpha);
    const shellForWp = document.querySelector('.agy-shell');
    if (shellForWp) {
      if (!isLiveWpActive && st.wpEnabled && wpUrl) {
        if (window.__AGY_LAST_STATIC_WP__ !== wpUrl) {
          window.__AGY_LAST_STATIC_WP__ = wpUrl;
          shellForWp.style.setProperty('--agy-static-wp', `url("${wpUrl}")`);
        }
      } else if (window.__AGY_LAST_STATIC_WP__) {
        window.__AGY_LAST_STATIC_WP__ = '';
        shellForWp.style.removeProperty('--agy-static-wp');
      }
    }

    let bgLayers = '';
    if (wpUrl) {
      bgLayers = mainTheme.clearBackdrop
        ? `linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), var(--agy-static-wp, none)`
        : `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.85}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), var(--agy-static-wp, none)`;
    } else {
      bgLayers = mainTheme.pureBg || `radial-gradient(circle at 75% 30%, ${mainTheme.glow} 0%, transparent 60%), linear-gradient(160deg, rgba(${overlayRgb}, 0.96) 0%, #070910 100%)`;
    }

    const shellBgRule = isLiveWpActive
      ? 'background-color: #070910 !important; background-image: none !important;'
      : `background-image: ${bgLayers} !important; background-size: cover !important; background-position: ${bgPosition} !important; background-repeat: no-repeat !important; image-rendering: auto !important;`;

    const wpCss = st.wpEnabled ? `
      .agy-shell {
        position: relative !important;
        ${shellBgRule}
      }
      #agy-live-wp-layer {
        position: absolute !important;
        inset: 0 !important;
        z-index: 0 !important;
        pointer-events: none !important;
        overflow: hidden !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] #agy-live-wp-layer {
        clip-path: var(--agy-hole-clip, none) !important;
      }
      ${isLiveWpActive ? `
      .agy-shell > div {
        position: relative;
        z-index: 2;
      }
      ` : ''}
      /* Keep transparent scrollers on GPU composited-scrolling layers */
      .agy-shell .overflow-y-auto {
        will-change: scroll-position;
      }
      .agy-sheet,
      .agy-inset-shell,
      .browser-hole-opaque,
      [data-main-content-body="true"],
      [data-side-panel-body="true"],
      [class*="agy-inset-shell"],
      [class*="--shell-canvas"],
      .agy-shell div.absolute.bottom-0.pointer-events-none,
      .agy-shell [class*="z-50"] .pointer-events-none.right-full,
      .agy-shell .bg-background:not(.settings-modal-container):not(.settings-modal-container *):not(#agy-custom-theme-modal-backdrop *):not([data-selected="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      /* Browser split-pane hole cutout: keep wallpaper & L-glass visible outside [data-browser-hole] without covering live BrowserView */
      ${isLiveWpActive ? '' : `
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"]::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: ${bgLayers};
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        clip-path: var(--agy-hole-clip, none);
        will-change: transform;
      }
      `}
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] > :not([data-has-browser-hole="true"]):not([data-browser-hole]:not([data-browser-hole="false"])):not(.settings-modal-container),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] .browser-hole-opaque:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-pane-id]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-tiling-pane]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-main-content-header]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-side-panel-strip]:not([data-has-browser-hole="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] :is([data-main-content-body], [data-side-panel-body]):not([data-has-browser-hole="true"]) {
        box-shadow: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-split-sash] {
        background: rgba(56, 189, 248, 0.14) !important;
        background-image: none !important;
      }
    ` : `
      .agy-shell {
        background: #111113 !important;
      }
    `;

    const defaultCornerSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M2 20 L2 6 Q2 2 6 2 L20 2' stroke='%23fbbf24' stroke-width='1.5' fill='none' opacity='0.65'/%3E%3Ccircle cx='6' cy='6' r='2' fill='%23fbbf24' opacity='0.75'/%3E%3C/svg%3E";
    const cornerFiligreeUrl = bubbleTheme.cornerSvg || defaultCornerSvg;

    const bubbleStickerCss = bubbleTheme.sticker ? (bubbleTheme.isOrnament ? `
      .group\\/user-input-step {
        padding-top: 18px !important;
      }
      .agy-user-bubble-frame::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: ${bubbleTheme.stickerRight}px;
        width: ${bubbleTheme.stickerW}px;
        height: ${bubbleTheme.stickerH}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        z-index: 25;
        pointer-events: none;
        transition: transform 0.2s ease;
      }
    ` : `
      .group\\/user-input-step {
        padding-top: ${Math.max(36, Math.abs(bubbleTheme.stickerTop) + 8)}px !important;
      }
      .agy-user-bubble-frame::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: ${bubbleTheme.stickerRight}px;
        width: ${bubbleTheme.stickerW}px;
        height: ${bubbleTheme.stickerH}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: bottom center;
        background-repeat: no-repeat;
        z-index: 25;
        pointer-events: none;
        transition: transform 0.2s ease;
      }
    `) : `
      .agy-user-bubble-frame::before { display: none !important; }
    `;

    const showInputSticker = st.inputStyle !== 'minimal' && bubbleTheme.sticker;
    const inputStickerCss = showInputSticker ? (bubbleTheme.isOrnament ? `
      .surface-composer {
        margin-top: 16px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: 16px;
        width: ${bubbleTheme.stickerW + 8}px;
        height: ${bubbleTheme.stickerH + 2}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after {
        content: "";
        position: absolute;
        bottom: 3px;
        left: 4px;
        width: 16px;
        height: 16px;
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        transform: rotate(180deg);
        z-index: 25;
        pointer-events: none;
        opacity: 0.78;
      }
    ` : `
      .surface-composer {
        margin-top: 28px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop - 4}px;
        right: 16px;
        width: ${bubbleTheme.stickerW + 6}px;
        height: ${bubbleTheme.stickerH + 6}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: bottom center;
        background-repeat: no-repeat;
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after { display: none !important; }
    `) : `
      .surface-composer::before,
      .surface-composer::after { display: none !important; }
    `;

    const chatAlpha = Math.min(0.92, Math.max(0, (Number.isFinite(Number(st.chatOpacity)) ? Number(st.chatOpacity) : 28) / 100));
    const effectiveBubbleBg = scaleCssAlpha(bubbleTheme.bg, chatAlpha);
    const effectiveAiCardBg = mainTheme.aiCardBg ? scaleCssAlpha(mainTheme.aiCardBg, chatAlpha) : '';
    const effectiveSidePanelBg = scaleCssAlpha(mainTheme.aiCardBg || `rgba(${overlayRgb}, 0.72)`, chatAlpha);
    const rawInputCardBg =
      st.inputStyle === 'glass'
        ? (bubbleTheme.inputGlassBg || 'rgba(20, 15, 13, 0.52)')
        : st.inputStyle === 'double_gold'
        ? 'linear-gradient(145deg, rgba(44, 28, 20, 0.90) 0%, rgba(24, 15, 12, 0.92) 100%)'
        : (bubbleTheme.inputCardBg || 'rgba(28, 19, 16, 0.88)');
    const effectiveInputAlpha = st.inputStyle === 'glass' ? Math.max(0, chatAlpha * 0.65) : chatAlpha;
    const inputCardBg = scaleCssAlpha(rawInputCardBg, effectiveInputAlpha);

    const inputOuterBorder =
      st.inputStyle === 'double_gold'
        ? 'linear-gradient(135deg, #f59e0b 0%, rgba(217, 119, 6, 0.35) 50%, #fbbf24 100%)'
        : bubbleTheme.frameBg;

    const sidebarBg = mainTheme.sidebarBg || 'rgba(14, 10, 8, 0.68)';
    const sidebarHoverBg = mainTheme.sidebarHoverBg || 'rgba(255, 255, 255, 0.08)';
    const btnBg = mainTheme.btnBg || 'rgba(48, 30, 22, 0.62)';
    const modalBg = mainTheme.modalBg || 'rgba(14, 12, 12, 0.96)';
    const innerBubbleBorder = bubbleTheme.isScroll
      ? '2px solid #78350f'
      : (bubbleTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.06)');

    const isLight = Boolean(mainTheme.isLight);
    const uiInk = mainTheme.uiTextColor || (isLight ? '#0f172a' : 'rgba(248, 250, 252, 0.96)');
    const uiMutedInk = mainTheme.uiMutedColor || (isLight ? '#334155' : 'rgba(241, 245, 249, 0.92)');
    const uiShadow = isLight ? 'none' : '0 1px 4px rgba(0, 0, 0, 0.92), 0 0 8px rgba(0, 0, 0, 0.68)';
    const pillBg = mainTheme.pillBg || (isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(6, 11, 24, 0.78)');
    const pillHoverBg = mainTheme.pillHoverBg || (isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(10, 18, 38, 0.92)');
    const pillText = mainTheme.pillTextColor || (isLight ? '#0f172a' : '#f8fafc');
    const pillBorder = mainTheme.pillBorder || (isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.16)');
    const preCodeBg = isLight
      ? `rgba(${overlayRgb}, ${Math.min(0.88, Math.max(0.28, chatAlpha + 0.16)).toFixed(2)})`
      : `rgba(${overlayRgb}, ${Math.min(0.84, Math.max(0.24, chatAlpha + 0.18)).toFixed(2)})`;
    const isTransparentGlass = chatAlpha < 0.35;
    const transparentBorderColor = mainTheme.borderColor || bubbleTheme.borderColor || 'rgba(255, 255, 255, 0.28)';

    const autoContrastCss = st.autoContrast ? `
      /* Automatic High-Contrast Typography (samples wallpaper luminance & hue per region/message) */
      .agy-shell [data-agy-contrast]:not(.settings-modal-container):not(#agy-custom-theme-modal-backdrop) {
        --foreground: var(--agy-c-ink);
        --color-foreground: var(--agy-c-ink);
        --secondary-foreground: var(--agy-c-secondary);
        --color-secondary-foreground: var(--agy-c-secondary);
        --muted-foreground: var(--agy-c-muted);
        --color-muted-foreground: var(--agy-c-muted);
        --link: var(--agy-c-link);
        --color-link: var(--agy-c-link);
        --code-foreground: var(--agy-c-code);
        --editor-line-number-foreground: var(--agy-c-muted);
        --color-editorLineNumber-foreground: var(--agy-c-muted);
        color: var(--agy-c-ink);
        text-shadow: var(--agy-c-shadow);
      }
      .agy-shell [data-agy-contrast] :is(.surface-composer > :not(.surface-composer-card), .surface-composer > :not(.surface-composer-card) *, button[aria-label="Start Voice mode"], button[aria-label="Start Voice mode"] *, [class*="bg-primary"], [class*="bg-primary"] *, [class*="bg-foreground"], [class*="bg-foreground"] *) {
        text-shadow: none !important;
      }
      .agy-shell [data-agy-contrast]:not(.settings-modal-container):not(#agy-custom-theme-modal-backdrop) :is(p, li, h1, h2, h3, h4, h5, h6, strong, blockquote, dt, dd, td, th, label):not(.surface-composer > :not(.surface-composer-card) *) {
        color: var(--agy-c-ink) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell [data-agy-contrast] :is(.text-foreground, [class*="text-foreground"]):not(.surface-composer > :not(.surface-composer-card) *):not(pre *) {
        color: var(--agy-c-ink) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell [data-agy-contrast] :is(.text-secondary-foreground, [class*="text-secondary-foreground"]):not(.surface-composer > :not(.surface-composer-card) *):not(pre *) {
        color: var(--agy-c-secondary) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell [data-agy-contrast] :is(.text-muted-foreground, .text-tertiary, [class*="text-muted-foreground"]):not(.surface-composer > :not(.surface-composer-card) *):not(pre *) {
        color: var(--agy-c-muted) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell [data-agy-contrast] :is(.opacity-50, .opacity-60, .opacity-70, .opacity-75):not(.surface-composer > :not(.surface-composer-card) *) {
        opacity: 0.92 !important;
      }
      .agy-shell [data-agy-contrast] a:not([class*="bg-"]):not(.surface-composer > :not(.surface-composer-card) *),
      .agy-shell [data-agy-contrast] [class*="text-link"]:not(.surface-composer > :not(.surface-composer-card) *) {
        color: var(--agy-c-link) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell [data-agy-contrast] :not(pre) > code:not(.surface-composer > :not(.surface-composer-card) *) {
        color: var(--agy-c-code) !important;
        background: var(--agy-c-code-bg) !important;
        border: 1px solid var(--agy-c-code-border, rgba(255, 255, 255, 0.14)) !important;
        text-shadow: var(--agy-c-code-shadow, none) !important;
        border-radius: 5px !important;
        padding: 0 5px !important;
      }
      .agy-shell [data-agy-contrast] pre * {
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85) !important;
      }
      .agy-shell [data-agy-contrast] :is(.text-green-500, .text-red-500, .text-amber-500, .text-yellow-500, .text-blue-500) {
        text-shadow: var(--agy-c-shadow) !important;
      }
      /* Keep composer input, placeholder & footer controls crisp */
      .agy-shell .surface-composer-card[data-agy-contrast] :is([contenteditable="true"], textarea, input, p) {
        color: var(--agy-c-ink) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell .surface-composer-card[data-agy-contrast] p.pointer-events-none {
        color: var(--agy-c-muted) !important;
        opacity: 0.92 !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell .surface-composer-card[data-agy-contrast] .agy-composer-footer :is(button[aria-label*="Select model"], button[aria-label*="permissions"], button[aria-label="Add Context"], button[aria-label="上下文窗口"], button[aria-label*="Select model"] *, button[aria-label*="permissions"] *, button[aria-label="上下文窗口"] *) {
        color: var(--agy-c-secondary) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      .agy-shell .surface-composer-card[data-agy-contrast] .agy-composer-footer button[aria-label="会话统计"] {
        text-shadow: var(--agy-c-shadow) !important;
      }
      ${chatAlpha < 0.45 ? `
      html .agy-shell[class] [data-agy-contrast] .agy-user-bubble,
      html .agy-shell[class] [data-agy-contrast] .agy-user-bubble *:not(code) {
        color: var(--agy-c-ink) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      ` : ''}
      .agy-shell .bg-sidebar[data-agy-contrast] :is(a, span, button, div):not(#agy-custom-theme-sidebar-btn):not([class*="bg-primary"]) {
        text-shadow: var(--agy-c-shadow);
      }
      .agy-shell [class*="@container/titlebar"][data-agy-contrast] :is([data-testid="breadcrumb-segment"], [data-testid="pane-titlebar-toolbar"] button, [data-testid="pane-titlebar-toolbar"] span) {
        color: var(--agy-c-ink) !important;
        text-shadow: var(--agy-c-shadow) !important;
      }
      /* Per-Character Real-Time Independent Contrast Highlights (Retina-Sharp, Zero Foggy Halo!) */
      .agy-shell[data-agy-char-contrast="1"] [data-agy-contrast]:not(.settings-modal-container):not(#agy-custom-theme-modal-backdrop) :is(p, li, h1, h2, h3, h4, h5, h6, strong, em, span, blockquote, dt, dd, td, th, label, a, [contenteditable="true"]):not(pre):not(pre *):not(code):not(.animate-overview-panel):not(.animate-overview-panel *):not(.surface-composer > :not(.surface-composer-card) *):not([class*="bg-primary"] *):not([class*="bg-foreground"] *):not(#agy-custom-theme-sidebar-btn *):not(.text-green-500):not(.text-red-500):not(.text-amber-500):not(.text-yellow-500):not(.text-blue-500) {
        text-shadow: none !important;
      }
      /* Crisp Editorial Typography: NO wide 4px/7px/8px bloom fog that blurs Chinese strokes! */
      ::highlight(agy-ink-dark-clean) {
        color: #0f172a;
        text-shadow: none;
      }
      ::highlight(agy-ink-dark-halo) {
        color: #0f172a;
        text-shadow: 0 0.5px 1px rgba(255, 255, 255, 0.42);
      }
      ::highlight(agy-ink-light-clean) {
        color: #f8fafc;
        text-shadow: 0 1px 1.5px rgba(0, 0, 0, 0.55);
      }
      ::highlight(agy-ink-light-halo) {
        color: #ffffff;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
      }
      ::highlight(agy-muted-dark) {
        color: #1e293b;
        text-shadow: none;
      }
      ::highlight(agy-muted-light) {
        color: #f1f5f9;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.78);
      }
      ::highlight(agy-link-dark) {
        color: #1d4ed8;
        text-shadow: none;
      }
      ::highlight(agy-link-light) {
        color: #7dd3fc;
        text-shadow: 0 1px 1.5px rgba(0, 0, 0, 0.72);
      }
    ` : '';

    const effectiveUserAvatar = st.userAvatar === 'none' ? '' : (st.userAvatar || mainTheme.userAvatar || '');
    const effectiveAgentAvatar = st.agentAvatar === 'none' ? '' : (st.agentAvatar || mainTheme.agentAvatar || '');
    const avSize = Math.min(52, Math.max(22, Number(st.avatarSize) || 32));
    const avAgentSize = Math.max(22, avSize - 2);
    const avRadius = Math.min(50, Math.max(0, Number.isFinite(Number(st.avatarRadius)) ? Number(st.avatarRadius) : 50));

    const avatarCss = `
      ${effectiveUserAvatar ? `
      .agy-shell [data-testid="user-message"] {
        position: relative !important;
        padding-right: ${avSize + 10}px !important;
      }
      .agy-shell [data-testid="user-message"]::after {
        content: "";
        position: absolute;
        right: 0;
        bottom: 6px;
        width: ${avSize}px;
        height: ${avSize}px;
        border-radius: ${avRadius}%;
        background-image: url("${effectiveUserAvatar}");
        background-size: cover;
        background-position: center;
        border: 1.5px solid ${mainTheme.primary};
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 8px ${mainTheme.glow};
        pointer-events: none;
      }
      ` : ''}
      ${effectiveAgentAvatar ? `
      .agy-shell [data-testid="agent-response"] {
        position: relative !important;
        padding-left: ${avAgentSize + 22}px !important;
        min-height: ${avAgentSize + 20}px !important;
      }
      .agy-shell [data-testid="agent-response"]::before {
        content: "";
        position: absolute;
        top: 12px;
        left: 12px;
        width: ${avAgentSize}px;
        height: ${avAgentSize}px;
        border-radius: ${avRadius}%;
        background-image: url("${effectiveAgentAvatar}");
        background-size: cover;
        background-position: center;
        border: 1.5px solid ${mainTheme.secondary || mainTheme.primary};
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 8px ${mainTheme.secondaryGlow || mainTheme.glow};
        pointer-events: none;
      }
      ` : ''}
    `;

    const sidebarEnhanceCss = (mainTheme.sidebarEnhanceText || isLight) ? `
      .agy-shell .bg-sidebar a,
      .agy-shell .bg-sidebar span,
      .agy-shell .bg-sidebar button {
        color: ${isLight ? uiInk : 'inherit'};
        text-shadow: ${isLight ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.88)'};
      }
      .agy-shell .bg-sidebar .text-muted-foreground,
      .agy-shell .bg-sidebar .text-secondary-foreground {
        color: ${uiMutedInk} !important;
      }
    ` : '';

    const aiCardCss = mainTheme.aiCardBg ? `
      /* Translucent reading card for AI responses (zero live backdrop-filter for max 120fps scroll) */
      .agy-shell [data-testid="agent-response"] {
        background: ${effectiveAiCardBg} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)')} !important;
        border-radius: 14px !important;
        padding: 12px 16px !important;
        box-shadow: ${isLight ? '0 4px 14px rgba(15, 23, 42, 0.08)' : `0 4px 16px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, ${chatAlpha < 0.45 ? '0.10' : '0.05'})`} !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-bleed,
      .agy-shell [data-testid="agent-response"] .md-table-host {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        margin-inline: 0 !important;
        left: auto !important;
        right: auto !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame) {
        display: block !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        padding-bottom: 2px !important;
        box-sizing: border-box !important;
        /* Keep standard scrollbar-width: auto so Chromium does not disable ::-webkit-scrollbar */
        scrollbar-width: auto !important;
        scrollbar-color: auto !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-frame {
        /* .md-table-frame sits INSIDE .md-table-scroll; forcing width:100% + overflow:hidden hid overflow from .md-table-scroll */
        width: fit-content !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar {
        height: 8px !important;
        display: block !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-track,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-track {
        background: ${isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-thumb,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-thumb {
        background: ${isLight ? 'rgba(15, 23, 42, 0.34)' : 'rgba(148, 163, 184, 0.48)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-thumb:hover,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-thumb:hover {
        background: ${isLight ? 'rgba(15, 23, 42, 0.54)' : 'rgba(148, 163, 184, 0.72)'} !important;
      }
      .agy-shell [data-testid="agent-response"] table {
        width: 100% !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        table-layout: auto !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] :is(th, td) {
        max-width: none !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
        padding: 8px 12px !important;
      }
      .agy-shell [data-testid="agent-response"] :is(td, th) .inline-pill-wrap {
        min-width: 0 !important;
      }
      ${isLight ? `
      .agy-shell [data-main-content-body="true"],
      .agy-shell [data-testid="agent-response"] :is(p, li, span, code, h1, h2, h3, h4, strong, td, th) {
        color: ${uiInk};
      }
      ` : ''}
      .agy-shell [data-main-content-body="true"] h1,
      .agy-shell [data-main-content-body="true"] h2 {
        text-shadow: ${isLight ? 'none' : '0 2px 10px rgba(0, 0, 0, 0.85)'};
      }
      ${!isLight && chatAlpha < 0.48 ? `
      .agy-shell [data-testid="agent-response"] :is(h1, h2, h3, h4) {
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
      }
      ` : ''}
      .agy-shell [data-testid="agent-response"] pre {
        background: ${preCodeBg} !important;
      }
    ` : '';

    const useUnifiedGlass = Boolean(st.wpEnabled && (wpUrl || isLiveWpActive) && mainTheme.unifiedGlass);
    if (useUnifiedGlass && typeof syncShellMetrics === 'function') {
      syncShellMetrics();
    }
    if (useUnifiedGlass && !isLiveWpActive) {
      const effectiveBlur = Number.isFinite(st.glassBlur) ? `${st.glassBlur}px` : (mainTheme.headerBlur || '3px');
      syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, mainTheme.headerBg || '', effectiveBlur);
    } else {
      syncPrebakedGlass(null);
    }

    const sidePanelCss = st.wpEnabled ? `
      /* Frosted pre-baked glass + dark/light reading scrim for right-side Artifact / Text / Diff split panels */
      ${useUnifiedGlass ? `
      .agy-shell[data-agy-side-glass="1"]::before {
        clip-path: polygon(
          evenodd,
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%,
          0 0,
          var(--agy-side-l, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-t, 75px)
        ) !important;
      }
      ` : ''}
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) {
        background: ${effectiveSidePanelBg} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border-left: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
      }
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) pre {
        background: ${preCodeBg} !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        border-radius: 10px !important;
      }
      .agy-shell [data-side-panel-body="true"] :is(h1, h2, h3, h4) {
        ${isLight ? `color: ${uiInk} !important;` : ''}
        text-shadow: ${isLight ? 'none' : '0 1px 6px rgba(0, 0, 0, 0.85)'};
      }
    ` : '';

    const headerCss = mainTheme.headerBg ? `
      /* Frosted top titlebar & seamless L-shaped unified glass (zero live backdrop-filter) */
      ${useUnifiedGlass ? `
      .agy-shell {
        position: relative !important;
      }
      .agy-shell > div:first-of-type {
        position: relative !important;
        z-index: 3 !important;
      }
      .agy-shell > div:not(:first-of-type) {
        position: relative !important;
        z-index: 2 !important;
      }
      .agy-shell::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-color: ${mainTheme.headerBg};
        background-image: var(--agy-l-glass-bg, none);
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        backdrop-filter: none !important;
        will-change: transform;
        clip-path: polygon(
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%
        );
      }
      .agy-shell [class*="@container/titlebar"] {
        background: transparent !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.10)'} !important;
      }
      ` : `
      .agy-shell [class*="@container/titlebar"] {
        background: ${mainTheme.headerBg} !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.15)'} !important;
      }
      `}
      .agy-shell [class*="@container/titlebar"] [data-testid="breadcrumb-segment"],
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button,
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] span {
        color: ${uiInk} !important;
        text-shadow: ${uiShadow};
      }
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button.border {
        background: ${isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(6, 11, 24, 0.36)'} !important;
        border-color: ${pillBorder} !important;
      }
    ` : '';

    const sidebarOuterCss = useUnifiedGlass ? `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar {
        background: transparent !important;
        backdrop-filter: none !important;
      }
    ` : `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar {
        background: ${sidebarBg} !important;
        backdrop-filter: none !important;
      }
    `;

    const codexCss = IS_CODEX ? `
      /* Codex App Desktop shell transparency, zero live blur & themed composer/cards */
      .agy-shell main,
      .agy-shell .bg-surface,
      .agy-shell [class*="bg-(--header-tint)"],
      .agy-shell [class*="--app-shell-left-panel-width"],
      .agy-shell div.h-toolbar-sm {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      .agy-shell [class*="backdrop-blur"],
      .agy-shell .overflow-y-auto,
      .agy-shell aside.app-shell-left-panel,
      .agy-shell [class*="ComposerLayoutBody-"] {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      .agy-shell aside.app-shell-left-panel {
        background: ${useUnifiedGlass ? 'transparent' : sidebarBg} !important;
      }
      .agy-shell [class*="footer-"]::before,
      .agy-shell [class*="footer-"]::after,
      .agy-shell [class*="shiftWithTranscript-"]::before,
      .agy-shell [class*="shiftWithTranscript-"]::after {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        display: none !important;
      }
      .agy-shell [class*="ComposerLayoutRoot-"] {
        background: transparent !important;
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        position: relative !important;
        overflow: visible !important;
      }
      .agy-shell [class*="ComposerLayoutBody-"] {
        background: ${inputCardBg} !important;
        border: ${st.inputStyle === 'double_gold' ? '1.5px solid #fbbf24' : st.inputStyle === 'minimal' ? '1px solid rgba(255, 255, 255, 0.14)' : `1px solid ${bubbleTheme.borderColor || 'rgba(255, 255, 255, 0.16)'}`} !important;
        box-shadow: ${st.inputStyle === 'double_gold' ? '0 0 0 1px rgba(245, 158, 11, 0.28), 0 8px 28px rgba(0, 0, 0, 0.45), 0 0 14px rgba(251, 191, 36, 0.25)' : st.inputStyle === 'minimal' ? '0 4px 16px rgba(0, 0, 0, 0.28)' : `0 6px 24px rgba(0, 0, 0, 0.35), 0 0 12px ${bubbleTheme.glow || 'rgba(0,0,0,0.2)'}`} !important;
        border-radius: 22px !important;
        position: relative !important;
      }
      ${st.inputStyle !== 'minimal' && bubbleTheme.sticker ? `
      .agy-shell [class*="ComposerLayoutRoot-"]::after {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: ${bubbleTheme.stickerRight}px;
        width: ${bubbleTheme.stickerW + 8}px;
        height: ${bubbleTheme.stickerH + 2}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-repeat: no-repeat;
        background-position: right top;
        pointer-events: none;
        z-index: 6;
      }
      ` : ''}
      .agy-shell [class*="item-pgg3ON"] {
        background: ${effectiveAiCardBg || scaleCssAlpha('rgba(18, 18, 22, 0.68)', chatAlpha)} !important;
        border: 1px solid ${mainTheme.aiCardBorder || 'rgba(255, 255, 255, 0.12)'} !important;
      }
      .agy-shell [data-message-author-role="user"] {
        background: ${effectiveBubbleBg || scaleCssAlpha('rgba(30, 24, 22, 0.82)', chatAlpha)} !important;
        border: 1px solid ${bubbleTheme.borderColor || 'rgba(255, 255, 255, 0.16)'} !important;
        border-radius: 14px !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28), 0 0 10px ${bubbleTheme.glow || 'transparent'} !important;
      }
      .agy-shell [data-message-author-role="assistant"] {
        background: ${effectiveAiCardBg || scaleCssAlpha('rgba(18, 18, 22, 0.72)', chatAlpha)} !important;
        border: 1px solid ${mainTheme.aiCardBorder || 'rgba(255, 255, 255, 0.1)'} !important;
        border-radius: 14px !important;
        padding: 12px 16px !important;
      }
    ` : '';

    styleEl.textContent = `
      ${wpCss}
      ${codexCss}

      /* Translucent themed sidebar (unified via ::before when unifiedGlass is active) */
      ${sidebarOuterCss}
      .agy-shell .bg-sidebar .bg-sidebar,
      .agy-shell [data-sidebar="true"] .bg-sidebar,
      .agy-shell .bg-sidebar [class*="group/headerbtn"],
      .agy-shell .bg-sidebar [class*="group/section-header"] {
        background: transparent !important;
        backdrop-filter: none !important;
      }
      /* Preserve virtual list positioning; hide sticky headers only while scrolled */
      .agy-shell .bg-sidebar .agy-scrolled > .w-full.relative > .bg-sidebar[style*="position: sticky"] {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.14s ease !important;
      }
      .agy-shell .bg-sidebar [class*="group/headerbtn"]:hover,
      .agy-shell .bg-sidebar a:hover {
        background: ${sidebarHoverBg} !important;
      }
      .agy-shell .bg-sidebar [data-selected="true"],
      .agy-shell .bg-sidebar .bg-background[data-selected="true"] {
        background: ${mainTheme.cardSelectedBg || sidebarHoverBg} !important;
        border: 1px solid ${mainTheme.borderColor || 'rgba(255, 255, 255, 0.16)'} !important;
      }
      ${sidebarEnhanceCss}
      ${aiCardCss}
      ${sidePanelCss}
      ${avatarCss}
      ${headerCss}

      /* "+ New Conversation" button glow */
      .agy-button-custom.border.border-border {
        background: ${btnBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3) !important;
      }

      /* User Chat Bubble Double-Border Frame & Ornament (beat host html[data-agy-user-bubble] specificity) */
      html .agy-shell[class] [data-testid="user-input-step"] .agy-user-bubble-frame,
      .agy-shell .agy-user-bubble-frame {
        background: ${isTransparentGlass ? 'transparent' : bubbleTheme.frameBg} !important;
        border: ${isTransparentGlass ? `1.5px solid ${transparentBorderColor}` : 'none'} !important;
        border-radius: ${bubbleTheme.isScroll ? '6px' : '14px'} !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35), 0 0 12px ${bubbleTheme.glow} !important;
        position: relative !important;
        overflow: visible !important;
        padding: ${isTransparentGlass ? '0' : '1.2px'} !important;
      }

      .agy-user-bubble-frame::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: ${bubbleTheme.isOrnament ? '16px' : '14px'};
        height: ${bubbleTheme.isOrnament ? '16px' : '14px'};
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        pointer-events: none;
        opacity: ${bubbleTheme.isOrnament ? '0.85' : '0.65'};
      }

      html .agy-shell[class] [data-testid="user-input-step"] [data-testid="user-message-bubble"].agy-user-bubble,
      .agy-shell .agy-user-bubble {
        background: ${effectiveBubbleBg} !important;
        border-radius: ${bubbleTheme.isScroll ? '5px' : '13px'} !important;
        padding: 8px 16px !important;
        color: ${bubbleTheme.textColor} !important;
        border: ${isTransparentGlass ? 'none' : innerBubbleBorder} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, ${chatAlpha < 0.45 ? '0.12' : '0.06'}) !important;
        ${!isLight && chatAlpha < 0.48 ? 'text-shadow: 0 1px 2px rgba(0, 0, 0, 0.72);' : ''}
        overflow: visible !important;
        font-weight: 450 !important;
      }

      .agy-user-bubble * {
        color: ${bubbleTheme.textColor} !important;
      }

      /* Double-Border Input Composer */
      html .agy-shell .surface-composer,
      .surface-composer {
        background: ${isTransparentGlass ? 'transparent' : inputOuterBorder} !important;
        border: ${isTransparentGlass ? `1.5px solid ${st.inputStyle === 'double_gold' ? '#fbbf24' : transparentBorderColor}` : 'none'} !important;
        border-radius: 16px !important;
        padding: ${isTransparentGlass ? '0' : '1.5px'} !important;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.42), 0 0 14px ${bubbleTheme.glow} !important;
        position: relative !important;
      }

      html .agy-shell .surface-composer > .surface-composer-card,
      .surface-composer-card {
        background: ${inputCardBg} !important;
        backdrop-filter: none !important;
        border-radius: 14.5px !important;
        border: ${isTransparentGlass ? (st.inputStyle === 'minimal' ? 'none' : (bubbleTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.08)')) : (bubbleTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.14)')} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, ${chatAlpha < 0.45 ? '0.12' : '0.06'}) !important;
      }

      /* High-contrast pill badges for top composer bar (adaptive light/dark theme) */
      .surface-composer [data-testid="project-selector-trigger"],
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border: 1px solid ${pillBorder} !important;
        border-radius: 9999px !important;
        font-weight: 500 !important;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25) !important;
        margin: 1px 2px !important;
        transition: background-color 0.15s ease, border-color 0.15s ease !important;
      }
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:not([data-testid="project-selector-trigger"]),
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:not([data-testid="project-selector-trigger"]) {
        padding-left: 8px !important;
        padding-right: 7px !important;
        gap: 4px !important;
      }
      .surface-composer [data-testid="project-selector-trigger"]:hover,
      .surface-composer [data-testid="branch-pill-trigger"]:hover,
      .surface-composer [aria-label="Select Environment"]:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:hover {
        background: ${pillHoverBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        color: ${pillText} !important;
      }
      .surface-composer [data-testid="project-selector-trigger"] *,
      .surface-composer [data-testid="branch-pill-trigger"] *,
      .surface-composer [aria-label="Select Environment"] *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] * {
        color: ${pillText} !important;
      }
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] .ml-auto > * {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border-radius: 9999px !important;
        padding: 2px 8px !important;
      }

      ${bubbleStickerCss}
      ${inputStickerCss}

      @media (max-width: 640px) {
        .agy-user-bubble-frame::before,
        .surface-composer::before {
          transform: scale(0.78);
          transform-origin: bottom right;
        }
      }

      .settings-modal-container {
        background: ${modalBg} !important;
        border: 1px solid ${mainTheme.borderColor} !important;
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.75), 0 0 24px ${mainTheme.glow} !important;
        backdrop-filter: none !important;
      }

      #agy-custom-theme-modal-dialog {
        background: ${modalBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px ${mainTheme.glow} !important;
      }
      #agy-custom-theme-modal-header {
        background: ${mainTheme.modalHeaderBg || 'rgba(22, 16, 14, 0.85)'} !important;
      }
      #agy-custom-theme-badge {
        color: ${mainTheme.primary} !important;
        border-color: ${mainTheme.borderColor} !important;
        background: ${mainTheme.glow} !important;
      }
      #agy-custom-theme-sidebar-btn svg {
        color: ${mainTheme.primary} !important;
      }
      ${autoContrastCss}
    `;

    syncTitleBarOverlay(st);
    scheduleTitleBarSync(st);
    if (typeof scheduleAutoContrastUpdate === 'function') {
      scheduleAutoContrastUpdate(true);
    }
  }

  const AGY_SRGB_LUT = (() => {
    const lut = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const c = i / 255;
      lut[i] = c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return lut;
  })();

  const AGY_HL_KEYS = [
    'agy-ink-dark-clean', 'agy-ink-dark-halo', 'agy-ink-light-clean', 'agy-ink-light-halo',
    'agy-muted-dark', 'agy-muted-light', 'agy-link-dark', 'agy-link-light',
    'agy-ink-dark', 'agy-ink-light'
  ];
  const AGY_SOLID_BG_RE = /(?:^|\s)bg-(?:primary|foreground)(?:\/\d+)?(?:\s|$)/;
  const AGY_ANY_STATIC_BG_RE = /(?:^|\s)bg-[a-z0-9\[\]#-]+/;
  const AGY_SEMANTIC_TEXT_RE = /(?:^|\s)text-(?:green|red|amber|yellow|blue|emerald|rose)-(?:400|500|600)(?:\s|$)/;
  const AGY_SUPPORTS_HIGHLIGHTS = typeof CSS !== 'undefined' && Boolean(CSS.highlights) && typeof Highlight === 'function' && typeof StaticRange === 'function';
  let AGY_EMOJI_RE = null;
  try { AGY_EMOJI_RE = /\p{Extended_Pictographic}/u; } catch (e) { AGY_EMOJI_RE = null; }

  function clearPerCharHighlights() {
    if (AGY_SUPPORTS_HIGHLIGHTS) {
      for (let i = 0; i < AGY_HL_KEYS.length; i++) {
        try { CSS.highlights.delete(AGY_HL_KEYS[i]); } catch (e) {}
      }
    }
    const shell = document.querySelector('.agy-shell[data-agy-char-contrast]');
    if (shell) delete shell.dataset.agyCharContrast;
  }

  function clearAutoContrastDOM() {
    clearPerCharHighlights();
    document.querySelectorAll('[data-agy-contrast]').forEach((el) => {
      delete el.dataset.agyContrast;
      delete el.dataset.agyContrastSig;
      ['--agy-c-ink', '--agy-c-secondary', '--agy-c-muted', '--agy-c-link', '--agy-c-code', '--agy-c-code-bg', '--agy-c-shadow'].forEach((k) => {
        el.style.removeProperty(k);
      });
    });
    document.querySelectorAll('[data-agy-code-mode]').forEach((el) => {
      delete el.dataset.agyCodeMode;
      ['--agy-c-code', '--agy-c-code-bg', '--agy-c-code-border', '--agy-c-code-shadow'].forEach((k) => {
        el.style.removeProperty(k);
      });
    });
  }

  function drawFittedMedia(ctx, media, sw, sh, cw, ch, shellW, shellH, fitMode, posX, posY, flipH, filterCss) {
    if (!sw || !sh || !shellW || !shellH) return;
    ctx.save();
    if (filterCss && filterCss !== 'none') {
      try { ctx.filter = filterCss; } catch (e) {}
    }
    if (flipH) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }
    const mode = fitMode || 'cover';
    if (mode === 'fill') {
      ctx.drawImage(media, 0, 0, sw, sh, 0, 0, cw, ch);
      ctx.restore();
      return;
    }
    const px = Math.max(0, Math.min(100, Number.isFinite(posX) ? posX : 50)) / 100;
    const py = Math.max(0, Math.min(100, Number.isFinite(posY) ? posY : 50)) / 100;
    const srcAspect = sw / sh;
    const dstAspect = shellW / shellH;
    if (mode === 'contain') {
      let dw = cw, dh = ch, dx = 0, dy = 0;
      if (dstAspect > srcAspect) {
        dw = ch * srcAspect;
        dx = (cw - dw) * px;
      } else {
        dh = cw / srcAspect;
        dy = (ch - dh) * py;
      }
      ctx.drawImage(media, 0, 0, sw, sh, dx, dy, dw, dh);
    } else if (mode === 'none') {
      const dw = (sw / shellW) * cw;
      const dh = (sh / shellH) * ch;
      const dx = (cw - dw) * px;
      const dy = (ch - dh) * py;
      ctx.drawImage(media, 0, 0, sw, sh, dx, dy, dw, dh);
    } else {
      let sx = 0, sy = 0, sWidth = sw, sHeight = sh;
      if (dstAspect > srcAspect) {
        sHeight = sw / dstAspect;
        sy = (sh - sHeight) * py;
      } else {
        sWidth = sh * dstAspect;
        sx = (sw - sWidth) * px;
      }
      ctx.drawImage(media, sx, sy, sWidth, sHeight, 0, 0, cw, ch);
    }
    ctx.restore();
  }

  function parseTopColor(cssStr, fallbackAlpha) {
    const m = String(cssStr || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/i);
    if (!m) return { r: 10, g: 12, b: 20, a: fallbackAlpha || 0 };
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? parseFloat(m[4]) : 1 };
  }

  function sampleAutoContrastGrid(st, shellRect) {
    const W = 64;
    const H = 36;
    const canvas = window.__AGY_CONTRAST_CANVAS__ || (window.__AGY_CONTRAST_CANVAS__ = document.createElement('canvas'));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    const overlayRgb = mainTheme.overlayRgb || '10, 7, 6';
    const overlayAlpha = mainTheme.clearBackdrop
      ? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
      : Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));

    if (!st.wpEnabled) {
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, 0, W, H);
      try {
        return { w: W, h: H, data: ctx.getImageData(0, 0, W, H).data };
      } catch (e) { return null; }
    }

    const live = st.liveWp && st.liveWp.id && st.liveWp.relFile ? st.liveWp : null;
    const wpCfg = (live && live.settings && typeof live.settings === 'object') ? live.settings : {};
    const fitMode = live ? (wpCfg.fit || 'cover') : 'cover';
    const posX = live && wpCfg.posX !== undefined ? Number(wpCfg.posX) : 50;
    const posY = live && wpCfg.posY !== undefined ? Number(wpCfg.posY) : 50;
    const flipH = Boolean(live && wpCfg.flip);
    const showCol = Boolean(live && wpCfg.showColor);
    const filterParts = [];
    if (showCol) {
      const brs = wpCfg.brightness !== undefined ? Number(wpCfg.brightness) : 100;
      const con = wpCfg.contrast !== undefined ? Number(wpCfg.contrast) : 100;
      const sat = wpCfg.saturate !== undefined ? Number(wpCfg.saturate) : 100;
      const hue = wpCfg.hue !== undefined ? Number(wpCfg.hue) : 0;
      if (brs !== 100) filterParts.push(`brightness(${brs}%)`);
      if (con !== 100) filterParts.push(`contrast(${con}%)`);
      if (sat !== 100) filterParts.push(`saturate(${sat}%)`);
      if (hue !== 0) filterParts.push(`hue-rotate(${hue}deg)`);
    }
    const imgFilter = live ? (wpCfg.imageFilter || 'none') : 'none';
    if (imgFilter === 'sepia') filterParts.push('sepia(82%)');
    else if (imgFilter === 'grayscale') filterParts.push('grayscale(100%)');
    else if (imgFilter === 'invert') filterParts.push('invert(100%)');
    else if (imgFilter === 'crt') filterParts.push('contrast(118%) saturate(130%) brightness(94%)');
    const filterCss = filterParts.length ? filterParts.join(' ') : 'none';

    ctx.fillStyle = `rgb(${overlayRgb})`;
    ctx.fillRect(0, 0, W, H);

    let drew = false;
    if (live) {
      const vid = document.getElementById('agy-live-wp-video');
      if (vid && vid.videoWidth > 0 && vid.readyState >= 2) {
        try {
          drawFittedMedia(ctx, vid, vid.videoWidth, vid.videoHeight, W, H, shellRect.width, shellRect.height, fitMode, posX, posY, flipH, filterCss);
          drew = true;
        } catch (e) {}
      }
      if (!drew && window.__AGY_SCENE_ENGINE__ && window.__AGY_SCENE_ENGINE__._img) {
        const sImg = window.__AGY_SCENE_ENGINE__._img;
        if (sImg.complete && sImg.naturalWidth > 0) {
          try {
            drawFittedMedia(ctx, sImg, sImg.naturalWidth, sImg.naturalHeight, W, H, shellRect.width, shellRect.height, fitMode, posX, posY, flipH, filterCss);
            drew = true;
          } catch (e) {}
        }
      }
      if (!drew && live.previewFile) {
        const prevUrl = buildMediaUrl(live.id, live.previewFile);
        if (prevUrl) {
          const cache = window.__AGY_STATIC_SAMPLE_CACHE__ || {};
          if (cache.url === prevUrl && cache.img && cache.img.complete && cache.img.naturalWidth > 0) {
            try {
              drawFittedMedia(ctx, cache.img, cache.img.naturalWidth, cache.img.naturalHeight, W, H, shellRect.width, shellRect.height, fitMode, posX, posY, flipH, filterCss);
              drew = true;
            } catch (e) {}
          } else if (cache.loadingUrl !== prevUrl) {
            const pImg = new Image();
            pImg.crossOrigin = 'anonymous';
            window.__AGY_STATIC_SAMPLE_CACHE__ = { loadingUrl: prevUrl, img: pImg };
            pImg.onload = () => {
              window.__AGY_STATIC_SAMPLE_CACHE__ = { url: prevUrl, img: pImg };
              scheduleAutoContrastUpdate(true);
            };
            pImg.src = prevUrl;
          }
        }
      }
    } else {
      const wpUrl = st.customWp || mainTheme.wallpaper || '';
      if (wpUrl) {
        const cache = window.__AGY_STATIC_SAMPLE_CACHE__ || {};
        if (cache.url === wpUrl && cache.img && cache.img.complete && cache.img.naturalWidth > 0) {
          try {
            drawFittedMedia(ctx, cache.img, cache.img.naturalWidth, cache.img.naturalHeight, W, H, shellRect.width, shellRect.height, 'cover', 50, 50, false, 'none');
            drew = true;
          } catch (e) {}
        } else if (cache.loadingUrl !== wpUrl) {
          const sImg = new Image();
          sImg.crossOrigin = 'anonymous';
          window.__AGY_STATIC_SAMPLE_CACHE__ = { loadingUrl: wpUrl, img: sImg };
          sImg.onload = () => {
            window.__AGY_STATIC_SAMPLE_CACHE__ = { url: wpUrl, img: sImg };
            scheduleAutoContrastUpdate(true);
          };
          sImg.src = wpUrl;
        }
      } else if (mainTheme.isLight) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 0, W, H);
      }
    }

    ctx.fillStyle = `rgba(${overlayRgb}, ${overlayAlpha})`;
    ctx.fillRect(0, 0, W, H);

    try {
      const data = ctx.getImageData(0, 0, W, H).data;
      const prev = window.__AGY_CONTRAST_GRID__;
      let changed = true;
      if (prev && prev.w === W && prev.h === H && prev.data && prev.data.length === data.length) {
        let maxDiff = 0;
        const pData = prev.data;
        // Fast strided visual change check across 324 pixels (<0.02ms)
        for (let i = 0; i < data.length; i += 64) {
          const d = Math.abs(data[i] - pData[i]) + Math.abs(data[i + 1] - pData[i + 1]) + Math.abs(data[i + 2] - pData[i + 2]);
          if (d > maxDiff) maxDiff = d;
        }
        changed = maxDiff >= 28;
      }
      return { w: W, h: H, data, changed, lumCache: Object.create(null) };
    } catch (e) {
      return null;
    }
  }

  function getTintedLumGrid(grid, tint, cacheKey) {
    if (grid.lumCache && grid.lumCache[cacheKey]) return grid.lumCache[cacheKey];
    const { w, h, data } = grid;
    const n = w * h;
    const raw = new Float32Array(n);
    const ta = tint && tint.a > 0 ? Math.min(0.95, tint.a) : 0;
    const inv = 1 - ta;
    const tr = tint ? tint.r * ta : 0;
    const tg = tint ? tint.g * ta : 0;
    const tb = tint ? tint.b * ta : 0;
    for (let idx = 0, p = 0; idx < n; idx++, p += 4) {
      const r = ta > 0 ? ((data[p] * inv + tr + 0.5) | 0) : data[p];
      const g = ta > 0 ? ((data[p + 1] * inv + tg + 0.5) | 0) : data[p + 1];
      const b = ta > 0 ? ((data[p + 2] * inv + tb + 0.5) | 0) : data[p + 2];
      raw[idx] = 0.2126 * AGY_SRGB_LUT[r < 0 ? 0 : (r > 255 ? 255 : r)]
               + 0.7152 * AGY_SRGB_LUT[g < 0 ? 0 : (g > 255 ? 255 : g)]
               + 0.0722 * AGY_SRGB_LUT[b < 0 ? 0 : (b > 255 ? 255 : b)];
    }
    // 2-pass separable [0.25, 0.50, 0.25] spatial cohesion filter (~0.04ms on 64x36):
    // yields natural ~38px visual cohesion so painterly brush strokes never create blotchy camouflage spots!
    const tmp = new Float32Array(n);
    const out = new Float32Array(n);
    let src = raw;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        const row = y * w;
        tmp[row] = src[row] * 0.75 + src[row + 1] * 0.25;
        for (let x = 1; x < w - 1; x++) {
          tmp[row + x] = src[row + x - 1] * 0.25 + src[row + x] * 0.50 + src[row + x + 1] * 0.25;
        }
        tmp[row + w - 1] = src[row + w - 2] * 0.25 + src[row + w - 1] * 0.75;
      }
      for (let x = 0; x < w; x++) {
        out[x] = tmp[x] * 0.75 + tmp[w + x] * 0.25;
        for (let y = 1; y < h - 1; y++) {
          out[y * w + x] = tmp[(y - 1) * w + x] * 0.25 + tmp[y * w + x] * 0.50 + tmp[(y + 1) * w + x] * 0.25;
        }
        out[(h - 1) * w + x] = tmp[(h - 2) * w + x] * 0.25 + tmp[(h - 1) * w + x] * 0.75;
      }
      src = out;
    }
    if (grid.lumCache) grid.lumCache[cacheKey] = out;
    return out;
  }

  function sampleLumBilinear(lumArr, w, h, shellRect, x, y) {
    const fx = ((x - shellRect.left) / shellRect.width) * (w - 1);
    const fy = ((y - shellRect.top) / shellRect.height) * (h - 1);
    const cx = fx < 0 ? 0 : (fx > w - 1 ? w - 1 : fx);
    const cy = fy < 0 ? 0 : (fy > h - 1 ? h - 1 : fy);
    const x0 = cx | 0;
    const y0 = cy | 0;
    const x1 = x0 + 1 < w ? x0 + 1 : x0;
    const y1 = y0 + 1 < h ? y0 + 1 : y0;
    const tx = cx - x0;
    const ty = cy - y0;
    const r0 = y0 * w;
    const r1 = y1 * w;
    const top = lumArr[r0 + x0] + (lumArr[r0 + x1] - lumArr[r0 + x0]) * tx;
    const bot = lumArr[r1 + x0] + (lumArr[r1 + x1] - lumArr[r1 + x0]) * tx;
    return top + (bot - top) * ty;
  }

  function scanRectLumRange(lumArr, w, h, shellRect, rect) {
    const x0 = Math.max(0, Math.min(w - 1, Math.floor(((rect.left - shellRect.left) / shellRect.width) * w)));
    const x1 = Math.max(x0, Math.min(w - 1, Math.floor(((rect.right - shellRect.left) / shellRect.width) * w)));
    const y0 = Math.max(0, Math.min(h - 1, Math.floor(((rect.top - shellRect.top) / shellRect.height) * h)));
    const y1 = Math.max(y0, Math.min(h - 1, Math.floor(((rect.bottom - shellRect.top) / shellRect.height) * h)));
    let minL = 1.0;
    let maxL = 0.0;
    for (let y = y0; y <= y1; y++) {
      const row = y * w;
      for (let x = x0; x <= x1; x++) {
        const l = lumArr[row + x];
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
      }
    }
    return { minL, maxL };
  }

  function isExcludedElementFast(el) {
    const tag = el.tagName;
    if (tag === 'PRE' || tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CANVAS' || tag === 'VIDEO' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'IMG') {
      return true;
    }
    const id = el.id;
    if (id === 'agy-custom-theme-modal-backdrop' || id === 'agy-live-wp-layer' || id === 'agy-custom-theme-sidebar-btn') {
      return true;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls) {
      if (cls.indexOf('settings-modal-container') >= 0 || cls.indexOf('animate-overview-panel') >= 0) return true;
      if (AGY_SOLID_BG_RE.test(cls)) return true;
      if (AGY_SEMANTIC_TEXT_RE.test(cls)) return true;
    }
    if (tag === 'BUTTON' && el.getAttribute('aria-label') === 'Start Voice mode') return true;
    return false;
  }

  // Returns fixed surface luminance (0..1) if an element paints its own opaque/semi-opaque card background
  // (e.g. active dark sidebar pill rgba(20,38,70,0.74) or opaque floating card), else -1 to keep sampling wallpaper.
  function detectOpaqueSurfaceLum(el) {
    const tag = el.tagName;
    if (tag !== 'DIV' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'ASIDE' && tag !== 'SECTION') return -1;
    const cls = typeof el.className === 'string' ? el.className : '';
    const hasHint = cls.indexOf('bg-') >= 0 || cls.indexOf('surface-') >= 0 || cls.indexOf('popover') >= 0 || cls.indexOf('select-none') >= 0 || el.getAttribute('aria-selected') === 'true' || el.getAttribute('data-active') === 'true';
    if (!hasHint) return -1;
    // Do not short-circuit the main translucent glass shells themselves
    if (cls.indexOf('agy-shell') >= 0 || cls.indexOf('bg-sidebar') >= 0 || cls.indexOf('surface-composer-card') >= 0 || cls.indexOf('agy-user-bubble') >= 0) return -1;
    const bg = getComputedStyle(el).backgroundColor;
    if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') return -1;
    const c = parseTopColor(bg, 0);
    if (c.a < 0.58) return -1;
    return 0.2126 * AGY_SRGB_LUT[c.r] + 0.7152 * AGY_SRGB_LUT[c.g] + 0.0722 * AGY_SRGB_LUT[c.b];
  }

  function nextBucketFast(el, curBucket) {
    if (curBucket === 2) return 2;
    const tag = el.tagName;
    const cls = typeof el.className === 'string' ? el.className : '';
    if ((tag === 'A' && !AGY_ANY_STATIC_BG_RE.test(cls)) || (cls && cls.indexOf('text-link') >= 0)) return 2;
    if (curBucket === 1) return 1;
    if (cls && (cls.indexOf('text-muted-foreground') >= 0 || cls.indexOf('text-tertiary') >= 0 || (tag === 'P' && cls.indexOf('pointer-events-none') >= 0))) {
      return 1;
    }
    return curBucket;
  }

  function syncPerCharHighlights(grid, shell, shellRect, regions, surfaceLums) {
    if (!AGY_SUPPORTS_HIGHLIGHTS || !grid || !shell) return;
    const t0 = performance.now();
    const { w, h } = grid;
    const vw = window.innerWidth || 1920;
    const vh = window.innerHeight || 1080;
    const charCache = window.__AGY_CHAR_GEOM_CACHE__ || (window.__AGY_CHAR_GEOM_CACHE__ = new WeakMap());
    const mRange = window.__AGY_CHAR_MEASURE_RANGE__ || (window.__AGY_CHAR_MEASURE_RANGE__ = document.createRange());
    const lumUser = surfaceLums && surfaceLums.user;
    const lumComp = surfaceLums && surfaceLums.comp;
    const lumSide = surfaceLums && surfaceLums.side;
    const lumRaw = surfaceLums && surfaceLums.raw;

    // 4-mode primary ink: 0=light-clean, 1=light-halo, 2=dark-halo, 3=dark-clean
    const inkBuckets = [[], [], [], []];
    const mutedLight = [];
    const mutedDark = [];
    const linkLight = [];
    const linkDark = [];
    let measuredNewChars = 0;
    let deferred = false;
    let totalNodes = 0;
    let charEvalNodes = 0;
    const MAX_NEW_CHARS_PER_FRAME = 900;

    const pushRun = (bucket, tier, tn, s, e) => {
      if (e <= s) return;
      try {
        const sr = new StaticRange({ startContainer: tn, startOffset: s, endContainer: tn, endOffset: e });
        if (bucket === 0) {
          inkBuckets[tier].push(sr);
        } else if (bucket === 1) {
          if (tier >= 2) mutedDark.push(sr);
          else mutedLight.push(sr);
        } else {
          if (tier >= 2) linkDark.push(sr);
          else linkLight.push(sr);
        }
      } catch (err) {}
    };

    const classifyTier = (lum, prevTier) => {
      // APCA-calibrated perceptual sweet spot (0.41 <-> 0.50, center 0.46):
      // rich coral/teal/navy stays crisp pure white; bright cream/mint/ivory clouds switch cleanly to razor-sharp #0f172a!
      let isDark;
      if (prevTier >= 2 && prevTier <= 3) isDark = lum <= 0.41 ? false : true;
      else if (prevTier === 0 || prevTier === 1) isDark = lum >= 0.50 ? true : false;
      else isDark = lum >= 0.46;
      if (isDark) return lum >= 0.60 ? 3 : 2;
      return lum <= 0.22 ? 0 : 1;
    };

    const processTextNode = (tn, lumArr, bucket, fixedLum) => {
      const str = tn.nodeValue;
      if (!str || !str.trim()) return;

      mRange.selectNodeContents(tn);
      const rect = mRange.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1 || rect.bottom < -4 || rect.top > vh + 4 || rect.right < -4 || rect.left > vw + 4) {
        return;
      }
      totalNodes++;

      const len = str.length;
      const hasEmoji = Boolean(AGY_EMOJI_RE && AGY_EMOJI_RE.test(str));

      // Opaque card override (e.g. dark active sidebar pill): uniform crisp contrast against its own card color!
      if (fixedLum >= 0) {
        if (!hasEmoji) {
          pushRun(bucket, classifyTier(fixedLum, 255), tn, 0, len);
        }
        return;
      }

      const lr = scanRectLumRange(lumArr, w, h, shellRect, rect);

      // Uniform background fast-paths (zero per-character Range measurement!)
      if (!hasEmoji) {
        if (lr.maxL <= 0.22) { pushRun(bucket, 0, tn, 0, len); return; }
        if (lr.minL > 0.22 && lr.maxL < 0.40) { pushRun(bucket, 1, tn, 0, len); return; }
        if (lr.minL >= 0.60) { pushRun(bucket, 3, tn, 0, len); return; }
        if (lr.minL > 0.51 && lr.maxL < 0.60) { pushRun(bucket, 2, tn, 0, len); return; }
      }

      // Precision Per-Character Independent Evaluation (cached relative glyph centers in WeakMap!)
      charEvalNodes++;
      const sigSample = str.charCodeAt(0) + (str.charCodeAt(len - 1) << 16);
      let entry = charCache.get(tn);
      const cacheValid = entry
        && entry.len === len
        && entry.sig === sigSample
        && Math.abs(entry.w - rect.width) < 1.5
        && Math.abs(entry.h - rect.height) < 1.5;

      if (!cacheValid) {
        if (measuredNewChars >= MAX_NEW_CHARS_PER_FRAME) {
          deferred = true;
          const midL = sampleLumBilinear(lumArr, w, h, shellRect, (rect.left + rect.right) * 0.5, (rect.top + rect.bottom) * 0.5);
          if (!hasEmoji) pushRun(bucket, classifyTier(midL, 255), tn, 0, len);
          return;
        }

        const starts = [];
        const ends = [];
        const dxList = [];
        const dyList = [];
        const skipList = [];
        let budgetExceeded = false;
        for (let i = 0; i < len; ) {
          if (measuredNewChars >= MAX_NEW_CHARS_PER_FRAME) {
            budgetExceeded = true;
            deferred = true;
            break;
          }
          const cp = str.codePointAt(i);
          const step = cp > 0xFFFF ? 2 : 1;
          const nextI = Math.min(len, i + step);
          const ch = str.slice(i, nextI);
          if (ch <= ' ' || (AGY_EMOJI_RE && AGY_EMOJI_RE.test(ch))) {
            starts.push(i);
            ends.push(nextI);
            dxList.push(0);
            dyList.push(0);
            skipList.push(1);
            i = nextI;
            continue;
          }
          mRange.setStart(tn, i);
          mRange.setEnd(tn, nextI);
          const cr = mRange.getBoundingClientRect();
          measuredNewChars++;
          if (cr.width > 0.2 && cr.height > 0.2) {
            starts.push(i);
            ends.push(nextI);
            dxList.push((cr.left + cr.right) * 0.5 - rect.left);
            dyList.push((cr.top + cr.bottom) * 0.5 - rect.top);
            skipList.push(0);
          } else {
            starts.push(i);
            ends.push(nextI);
            dxList.push(0);
            dyList.push(0);
            skipList.push(1);
          }
          i = nextI;
        }
        if (budgetExceeded) {
          const midL = sampleLumBilinear(lumArr, w, h, shellRect, (rect.left + rect.right) * 0.5, (rect.top + rect.bottom) * 0.5);
          if (!hasEmoji) pushRun(bucket, classifyTier(midL, 255), tn, 0, len);
          return;
        }
        const count = starts.length;
        entry = {
          len,
          sig: sigSample,
          w: rect.width,
          h: rect.height,
          count,
          starts: new Uint32Array(starts),
          ends: new Uint32Array(ends),
          dx: new Float32Array(dxList),
          dy: new Float32Array(dyList),
          skip: new Uint8Array(skipList),
          prev: new Uint8Array(count).fill(255)
        };
        charCache.set(tn, entry);
      }

      // Pure arithmetic single-character judgment with anti-flicker hysteresis + contiguous run coalescing!
      const { count, starts, ends, dx, dy, skip, prev } = entry;
      let runTier = -1;
      let runStart = 0;
      let runEnd = 0;
      const flushRun = () => {
        if (runTier < 0 || runEnd <= runStart) return;
        pushRun(bucket, runTier, tn, runStart, runEnd);
        runTier = -1;
      };

      for (let k = 0; k < count; k++) {
        if (skip[k]) {
          const c0 = str.charCodeAt(starts[k]);
          if (c0 <= 32 && runTier >= 0 && starts[k] === runEnd) {
            runEnd = ends[k];
          } else {
            flushRun();
          }
          continue;
        }
        const cx = rect.left + dx[k];
        const cy = rect.top + dy[k];
        if (cy < -16 || cy > vh + 16) {
          flushRun();
          continue;
        }
        const lum = sampleLumBilinear(lumArr, w, h, shellRect, cx, cy);
        const tier = classifyTier(lum, prev[k]);
        prev[k] = tier;

        const effTier = bucket === 0 ? tier : (tier >= 2 ? 2 : 0);
        if (effTier === runTier && starts[k] === runEnd) {
          runEnd = ends[k];
        } else {
          flushRun();
          runTier = effTier;
          runStart = starts[k];
          runEnd = ends[k];
        }
      }
      flushRun();
    };

    const pendingCodeStyles = [];
    const styleInlineCodePill = (codeEl, lumArr, fixedLum) => {
      const cr = codeEl.getBoundingClientRect();
      if (cr.width < 2 || cr.height < 2 || cr.bottom < -4 || cr.top > vh + 4) return;
      const lum = fixedLum >= 0 ? fixedLum : sampleLumBilinear(lumArr, w, h, shellRect, (cr.left + cr.right) * 0.5, (cr.top + cr.bottom) * 0.5);
      const mode = lum >= 0.46 ? 'd' : 'l';
      if (codeEl.dataset.agyCodeMode === mode) return;
      pendingCodeStyles.push({ codeEl, mode });
    };

    const walkSubtree = (el, lumArr, bucket, pruneBlocks, fixedLum) => {
      for (let child = el.firstChild; child; child = child.nextSibling) {
        const nt = child.nodeType;
        if (nt === 3) {
          processTextNode(child, lumArr, bucket, fixedLum);
        } else if (nt === 1) {
          if (isExcludedElementFast(child)) continue;
          const tag = child.tagName;
          if (tag === 'CODE') {
            styleInlineCodePill(child, lumArr, fixedLum);
            continue;
          }
          // Dynamically switch tinted surface luminance grid when descending into specialized cards
          let childLum = lumArr;
          let childFixedLum = fixedLum;
          const tid = child.getAttribute('data-testid');
          if (tid === 'user-message' && lumUser) {
            childLum = lumUser;
          } else {
            const cls = typeof child.className === 'string' ? child.className : '';
            if (cls) {
              if (lumComp && cls.indexOf('surface-composer-card') >= 0) childLum = lumComp;
              else if (lumSide && cls.indexOf('bg-sidebar') >= 0) childLum = lumSide;
              else if (lumRaw && cls.indexOf('@container/titlebar') >= 0) childLum = lumRaw;
            }
          }
          if (childFixedLum < 0) {
            const opLum = detectOpaqueSurfaceLum(child);
            if (opLum >= 0) childFixedLum = opLum;
          }
          // Prune ONLY genuinely laid-out off-screen blocks; NEVER prune display:contents wrappers (0x0 rect)!
          if (pruneBlocks) {
            if (tag === 'DIV' || tag === 'LI' || tag === 'P' || tag === 'SECTION' || tag === 'ARTICLE' || tag === 'TR' || tag === 'TABLE' || tag === 'UL' || tag === 'OL' || tag === 'BLOCKQUOTE') {
              const cls = typeof child.className === 'string' ? child.className : '';
              if (cls.indexOf('contents') < 0) {
                const br = child.getBoundingClientRect();
                if (br.width > 0 && br.height > 0 && (br.bottom < -12 || br.top > vh + 12)) continue;
              }
            }
          }
          walkSubtree(child, childLum, nextBucketFast(child, bucket), pruneBlocks, childFixedLum);
        }
      }
    };

    for (let rIdx = 0; rIdx < regions.length; rIdx++) {
      const reg = regions[rIdx];
      if (!reg || !reg.root || !reg.lumArr) continue;
      const regRect = reg.rect || reg.root.getBoundingClientRect();
      if (!regRect || regRect.width < 2 || regRect.height < 2 || regRect.bottom < 0 || regRect.top > vh) continue;
      walkSubtree(reg.root, reg.lumArr, 0, regRect.height > 120, -1);
    }

    shell.dataset.agyCharContrast = '1';
    // Apply batched inline-code styles AFTER all layout reads finish to avoid read-write-read layout thrashing.
    for (let i = 0; i < pendingCodeStyles.length; i++) {
      const { codeEl, mode } = pendingCodeStyles[i];
      codeEl.dataset.agyCodeMode = mode;
      if (mode === 'd') {
        codeEl.style.setProperty('--agy-c-code', '#0f172a');
        codeEl.style.setProperty('--agy-c-code-bg', 'rgba(15, 23, 42, 0.09)');
        codeEl.style.setProperty('--agy-c-code-border', 'rgba(15, 23, 42, 0.16)');
        codeEl.style.setProperty('--agy-c-code-shadow', 'none');
      } else {
        codeEl.style.setProperty('--agy-c-code', '#e0f2fe');
        codeEl.style.setProperty('--agy-c-code-bg', 'rgba(15, 23, 42, 0.30)');
        codeEl.style.setProperty('--agy-c-code-border', 'rgba(255, 255, 255, 0.14)');
        codeEl.style.setProperty('--agy-c-code-shadow', '0 1px 1.5px rgba(0, 0, 0, 0.62)');
      }
    }

    const sets = [
      ['agy-ink-light-clean', inkBuckets[0]],
      ['agy-ink-light-halo', inkBuckets[1]],
      ['agy-ink-dark-halo', inkBuckets[2]],
      ['agy-ink-dark-clean', inkBuckets[3]],
      ['agy-muted-dark', mutedDark],
      ['agy-muted-light', mutedLight],
      ['agy-link-dark', linkDark],
      ['agy-link-light', linkLight],
    ];
    for (let i = 0; i < sets.length; i++) {
      const [key, list] = sets[i];
      if (list.length > 0) {
        try { CSS.highlights.set(key, new Highlight(...list)); } catch (e) {}
      } else {
        try { CSS.highlights.delete(key); } catch (e) {}
      }
    }
    try { CSS.highlights.delete('agy-ink-dark'); CSS.highlights.delete('agy-ink-light'); } catch (e) {}

    window.__AGY_CHAR_CONTRAST_PERF__ = {
      ms: Number((performance.now() - t0).toFixed(2)),
      totalNodes,
      charEvalNodes,
      measuredNewChars,
      darkRuns: inkBuckets[2].length + inkBuckets[3].length + mutedDark.length + linkDark.length,
      lightRuns: inkBuckets[0].length + inkBuckets[1].length + mutedLight.length + linkLight.length,
      cleanRuns: inkBuckets[0].length + inkBuckets[3].length,
      haloRuns: inkBuckets[1].length + inkBuckets[2].length,
      deferred
    };
    if (deferred) {
      scheduleAutoContrastUpdate(false, true);
    }
  }

  function analyzeRectContrast(grid, shellRect, rect, tint) {
    if (!grid || !shellRect || !rect || shellRect.width <= 0 || shellRect.height <= 0) return null;
    const { w, h, data } = grid;
    const x0 = Math.max(0, Math.min(w - 1, Math.floor(((rect.left - shellRect.left) / shellRect.width) * w)));
    const x1 = Math.max(x0, Math.min(w - 1, Math.floor(((rect.right - shellRect.left) / shellRect.width) * w)));
    const y0 = Math.max(0, Math.min(h - 1, Math.floor(((rect.top - shellRect.top) / shellRect.height) * h)));
    const y1 = Math.max(y0, Math.min(h - 1, Math.floor(((rect.bottom - shellRect.top) / shellRect.height) * h)));
    const ta = tint && tint.a > 0 ? Math.min(0.95, tint.a) : 0;
    const tr = tint ? tint.r : 0;
    const tg = tint ? tint.g : 0;
    const tb = tint ? tint.b : 0;

    const lums = [];
    let rs = 0, gs = 0, bs = 0, n = 0;
    const step = (x1 - x0) * (y1 - y0) > 400 ? 2 : 1;
    for (let y = y0; y <= y1; y += step) {
      for (let x = x0; x <= x1; x += step) {
        const i = (y * w + x) * 4;
        const r = ta > 0 ? ((data[i] * (1 - ta) + tr * ta + 0.5) | 0) : data[i];
        const g = ta > 0 ? ((data[i + 1] * (1 - ta) + tg * ta + 0.5) | 0) : data[i + 1];
        const b = ta > 0 ? ((data[i + 2] * (1 - ta) + tb * ta + 0.5) | 0) : data[i + 2];
        rs += r; gs += g; bs += b; n++;
        lums.push(
          0.2126 * AGY_SRGB_LUT[r < 0 ? 0 : (r > 255 ? 255 : r)]
          + 0.7152 * AGY_SRGB_LUT[g < 0 ? 0 : (g > 255 ? 255 : g)]
          + 0.0722 * AGY_SRGB_LUT[b < 0 ? 0 : (b > 255 ? 255 : b)]
        );
      }
    }
    if (!n) return null;
    lums.sort((a, b) => a - b);
    const avgL = lums.reduce((a, b) => a + b, 0) / n;
    const p15L = lums[Math.floor(lums.length * 0.15)];
    const p85L = lums[Math.floor(lums.length * 0.85)];
    const avgR = rs / n;
    const avgG = gs / n;
    const avgB = bs / n;
    const isCoolBg = (avgB > avgR + 12) || (avgG > avgR + 14);
    const isWarmBg = avgR > avgB + 16;

    if (avgL >= 0.46) {
      const link = isWarmBg ? '#0369a1' : (isCoolBg ? '#1e3a8a' : '#1d4ed8');
      const code = '#0f172a';
      const shadow = '0 1px 1px rgba(255,255,255,0.42)';
      return {
        mode: 'dark',
        ink: '#0f172a',
        secondary: '#1e293b',
        muted: '#334155',
        link,
        code,
        codeBg: 'rgba(15, 23, 42, 0.09)',
        shadow,
        sig: `d|${link}|${code}`
      };
    }

    const link = isCoolBg ? '#fde047' : '#7dd3fc';
    const code = '#e0f2fe';
    const shadow = '0 1px 1.5px rgba(0,0,0,0.68)';
    return {
      mode: 'light',
      ink: '#ffffff',
      secondary: '#f8fafc',
      muted: '#e2e8f0',
      link,
      code,
      codeBg: 'rgba(15, 23, 42, 0.30)',
      shadow,
      sig: `l|${link}|${code}`
    };
  }

  function syncAutoContrastDOM(resample = false, domDirty = true) {
    const st = getState();
    if (!st.autoContrast) {
      clearAutoContrastDOM();
      return;
    }
    const shell = ensureCodexShell() || document.querySelector('.agy-shell');
    if (!shell) return;
    const shellRect = shell.getBoundingClientRect();
    if (shellRect.width <= 0 || shellRect.height <= 0) return;

    if (resample || !window.__AGY_CONTRAST_GRID__) {
      const nextGrid = sampleAutoContrastGrid(st, shellRect);
      if (nextGrid) {
        if (!domDirty && window.__AGY_CONTRAST_GRID__ && nextGrid.changed === false) {
          return;
        }
        window.__AGY_CONTRAST_GRID__ = nextGrid;
      }
    }
    const grid = window.__AGY_CONTRAST_GRID__;
    if (!grid) return;

    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
    const chatAlpha = Math.min(0.92, Math.max(0, (Number.isFinite(Number(st.chatOpacity)) ? Number(st.chatOpacity) : 28) / 100));
    const effectiveInputAlpha = st.inputStyle === 'glass' ? Math.max(0, chatAlpha * 0.65) : chatAlpha;
    const aiTint = parseTopColor(mainTheme.aiCardBg, chatAlpha);
    aiTint.a = chatAlpha;
    const userTint = parseTopColor(bubbleTheme.bg, chatAlpha);
    userTint.a = chatAlpha;
    const compTint = parseTopColor(bubbleTheme.inputCardBg || mainTheme.aiCardBg, effectiveInputAlpha);
    compTint.a = effectiveInputAlpha;
    const sideTint = parseTopColor(mainTheme.sidebarBg, 0.2);
    const noTint = { r: 0, g: 0, b: 0, a: 0 };

    const targets = [];
    const charRegions = [];
    const lumAi = getTintedLumGrid(grid, aiTint, 'ai');
    const lumUser = getTintedLumGrid(grid, userTint, 'user');
    const lumComp = getTintedLumGrid(grid, compTint, 'comp');
    const lumSide = getTintedLumGrid(grid, sideTint, 'side');
    const lumRaw = getTintedLumGrid(grid, noTint, 'raw');

    const mainBody = shell.querySelector('[data-main-content-body="true"]');
    if (mainBody) {
      targets.push({ el: mainBody, rect: mainBody.getBoundingClientRect(), tint: aiTint });
    }
    const compCard = shell.querySelector('.surface-composer-card');
    if (compCard) {
      targets.push({ el: compCard, rect: compCard.getBoundingClientRect(), tint: compTint });
    }
    const sidebar = shell.querySelector('.bg-sidebar');
    if (sidebar) {
      targets.push({ el: sidebar, rect: sidebar.getBoundingClientRect(), tint: sideTint });
    }
    const sidePanel = shell.querySelector('[data-side-panel-body="true"]');
    if (sidePanel) {
      targets.push({ el: sidePanel, rect: sidePanel.getBoundingClientRect(), tint: aiTint });
    }
    const titlebar = shell.querySelector('[class*="@container/titlebar"]');
    if (titlebar) {
      targets.push({ el: titlebar, rect: titlebar.getBoundingClientRect(), tint: noTint });
    }

    if (mainBody) {
      const vh = window.innerHeight || 1080;
      const blocks = mainBody.querySelectorAll('[data-testid="agent-response"], [data-testid="user-message"]');
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const r = b.getBoundingClientRect();
        if (r.height > 4 && r.bottom > 0 && r.top < vh) {
          const isUser = b.getAttribute('data-testid') === 'user-message';
          targets.push({ el: b, rect: r, tint: isUser ? userTint : aiTint });
        }
      }
    }

    // Walk the entire .agy-shell once with viewport pruning & dynamic per-card surface luminance switching
    // (covers 100% of chat prose, user bubbles, tool/step status lines, aux-pane tabs, sidebar, composer & titlebar!)
    charRegions.push({ root: shell, rect: shellRect, lumArr: lumAi });

    // Read phase first (syncPerCharHighlights), then write phase (target CSS vars) to avoid forced sync layout!
    syncPerCharHighlights(grid, shell, shellRect, charRegions, { user: lumUser, comp: lumComp, side: lumSide, raw: lumRaw });

    for (let i = 0; i < targets.length; i++) {
      const { el, rect, tint } = targets[i];
      if (!rect || rect.width < 2 || rect.height < 2) continue;
      const res = analyzeRectContrast(grid, shellRect, rect, tint);
      if (!res) continue;
      if (el.dataset.agyContrastSig === res.sig && el.dataset.agyContrast === res.mode) continue;
      el.dataset.agyContrast = res.mode;
      el.dataset.agyContrastSig = res.sig;
      el.style.setProperty('--agy-c-ink', res.ink);
      el.style.setProperty('--agy-c-secondary', res.secondary);
      el.style.setProperty('--agy-c-muted', res.muted);
      el.style.setProperty('--agy-c-link', res.link);
      el.style.setProperty('--agy-c-code', res.code);
      el.style.setProperty('--agy-c-code-bg', res.codeBg);
      el.style.setProperty('--agy-c-shadow', res.shadow);
    }
  }

  function scheduleAutoContrastUpdate(resample = false, domDirty = true) {
    if (resample) window.__AGY_CONTRAST_RESAMPLE__ = true;
    if (domDirty) window.__AGY_CONTRAST_DOM_DIRTY__ = true;
    if (window.__AGY_CONTRAST_RAF__) return;
    window.__AGY_CONTRAST_RAF__ = requestAnimationFrame(() => {
      window.__AGY_CONTRAST_RAF__ = 0;
      const doResample = Boolean(window.__AGY_CONTRAST_RESAMPLE__);
      const isDirty = Boolean(window.__AGY_CONTRAST_DOM_DIRTY__);
      window.__AGY_CONTRAST_RESAMPLE__ = false;
      window.__AGY_CONTRAST_DOM_DIRTY__ = false;
      syncAutoContrastDOM(doResample, isDirty);
    });
  }

  function syncTitleBarOverlay(stOverride) {
    const st = stOverride || getState();
    const activeTh = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({
          color: st.wpEnabled ? '#00000000' : '#111114',
          symbolColor: (st.wpEnabled && activeTh.isLight) ? '#0f172a' : '#f8fafc'
        });
      } catch (e) {}
    }
  }

  function clearTitleBarTimers() {
    if (Array.isArray(window.__AGY_TBO_TIMERS__)) {
      window.__AGY_TBO_TIMERS__.forEach(id => clearTimeout(id));
    }
    window.__AGY_TBO_TIMERS__ = [];
  }

  function scheduleTitleBarSync(stOverride) {
    clearTitleBarTimers();
    const st = stOverride || getState();
    syncTitleBarOverlay(st);
    [300, 900, 2000, 4000, 7000].forEach(ms => {
      window.__AGY_TBO_TIMERS__.push(setTimeout(() => syncTitleBarOverlay(), ms));
    });
  }

  function removeCustomTheme() {
    window.__AGY_SESSION_DISABLED__ = true;
    clearTitleBarTimers();
    if (window.__AGY_TICK_TIMER__) {
      clearTimeout(window.__AGY_TICK_TIMER__);
      window.__AGY_TICK_TIMER__ = 0;
    }
    if (window.__AGY_SAVE_CFG_TIMER__) {
      clearTimeout(window.__AGY_SAVE_CFG_TIMER__);
      window.__AGY_SAVE_CFG_TIMER__ = 0;
    }
    if (window.__AGY_VOL_TIMER__) {
      clearTimeout(window.__AGY_VOL_TIMER__);
      window.__AGY_VOL_TIMER__ = 0;
    }
    if (window.__AGY_CONTRAST_MO_TIMER__) {
      clearTimeout(window.__AGY_CONTRAST_MO_TIMER__);
      window.__AGY_CONTRAST_MO_TIMER__ = 0;
    }
    if (window.__AGY_MODAL_OBSERVER__) {
      try { window.__AGY_MODAL_OBSERVER__.disconnect(); } catch (e) {}
      window.__AGY_MODAL_OBSERVER__ = null;
    }
    if (window.__AGY_SHELL_RO__) {
      try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
      window.__AGY_SHELL_RO__ = null;
    }
    if (window.__AGY_WE_CARD_OBSERVER__) {
      try { window.__AGY_WE_CARD_OBSERVER__.disconnect(); } catch (e) {}
      window.__AGY_WE_CARD_OBSERVER__ = null;
    }
    if (window.__AGY_WE_PARALLAX_FN__) {
      window.removeEventListener('mousemove', window.__AGY_WE_PARALLAX_FN__);
      window.__AGY_WE_PARALLAX_FN__ = null;
    }
    if (window.__AGY_PARALLAX_RAF__) {
      cancelAnimationFrame(window.__AGY_PARALLAX_RAF__);
      window.__AGY_PARALLAX_RAF__ = 0;
    }
    if (window.__AGY_CONTRAST_TIMER__) {
      clearInterval(window.__AGY_CONTRAST_TIMER__);
      window.__AGY_CONTRAST_TIMER__ = 0;
    }
    if (window.__AGY_CONTRAST_VIDEO_RAF__) {
      cancelAnimationFrame(window.__AGY_CONTRAST_VIDEO_RAF__);
      window.__AGY_CONTRAST_VIDEO_RAF__ = 0;
    }
    if (window.__AGY_CONTRAST_MO__) {
      try { window.__AGY_CONTRAST_MO__.disconnect(); } catch (e) {}
      window.__AGY_CONTRAST_MO__ = null;
    }
    if (window.__AGY_CONTRAST_RAF__) {
      cancelAnimationFrame(window.__AGY_CONTRAST_RAF__);
      window.__AGY_CONTRAST_RAF__ = 0;
    }
    if (window.__AGY_CODEX_MEDIA_CACHE__) {
      Object.values(window.__AGY_CODEX_MEDIA_CACHE__).forEach((u) => {
        if (u && String(u).startsWith('blob:')) {
          try { URL.revokeObjectURL(u); } catch (e) {}
        }
      });
      window.__AGY_CODEX_MEDIA_CACHE__ = {};
      window.__AGY_CODEX_MEDIA_KEYS__ = [];
    }
    clearAutoContrastDOM();
    window.__AGY_CONTRAST_GRID__ = null;
    if (window.__AGY_SCROLL_AC__) {
      try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
    }
    const styleEl = document.getElementById('antigravity-custom-theme-active');
    if (styleEl) styleEl.remove();
    const navBtn = document.getElementById('agy-custom-theme-sidebar-btn');
    if (navBtn) navBtn.remove();
    const settingsBtn = document.getElementById('agy-custom-theme-settings-btn');
    if (settingsBtn) settingsBtn.remove();
    const modal = document.getElementById('agy-custom-theme-modal-backdrop');
    if (modal) modal.remove();
    const liveLayer = document.getElementById('agy-live-wp-layer');
    if (liveLayer) {
      stopStandaloneSceneEngine();
      stopVideoElement(liveLayer.querySelector('video'));
      liveLayer.remove();
    }
    const shell = document.querySelector('.agy-shell');
    if (shell) {
      delete shell.dataset.agyHoleActive;
      shell.style.removeProperty('--agy-hole-clip');
      shell.style.removeProperty('--agy-l-glass-bg');
      shell.style.removeProperty('--agy-static-wp');
    }
    window.__AGY_LAST_STATIC_WP__ = '';
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({ color: '#111114', symbolColor: '#f8fafc' });
      } catch (e) {}
    }
  }

  window.__ANTIGRAVITY_APPLY_CUSTOM_THEME__ = applyTheme;
  window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ = removeCustomTheme;
  window.__ANTIGRAVITY_OPEN_THEME_MODAL__ = openCustomThemeModal;
  window.__ANTIGRAVITY_SYNC_EXTERNAL_CONFIG__ = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    window.__AGY_SUPPRESS_SAVE__ = true;
    try {
      applyTheme(cfg);
      window.__AGY_LAST_SAVED_CFG__ = JSON.stringify(getState());
    } finally {
      window.__AGY_SUPPRESS_SAVE__ = false;
    }
  };

  window.__AGY_SUPPRESS_SAVE__ = true;
  try {
    isDx11BlockedForCurrentHost();
    applyTheme();
    window.__AGY_LAST_SAVED_CFG__ = JSON.stringify(getState());
  } finally {
    window.__AGY_SUPPRESS_SAVE__ = false;
  }

  function openCustomThemeModal() {
    let backdrop = document.getElementById('agy-custom-theme-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'agy-custom-theme-modal-backdrop';
      backdrop.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px;
        background: rgba(4, 6, 12, 0.78);
        backdrop-filter: none;
      `;

      backdrop.innerHTML = `
        <div id="agy-custom-theme-modal-dialog" style="background: rgba(16, 12, 11, 0.97); border: 1.2px solid rgba(212, 148, 106, 0.35); border-radius: 18px; width: 95vw; max-width: 1260px; height: 90vh; max-height: 920px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px rgba(224, 142, 85, 0.25); font-family: system-ui, -apple-system, sans-serif;">
          <div id="agy-custom-theme-modal-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 14px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: rgba(22, 16, 14, 0.85);">
            <div style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 16.5px; font-weight: 600; color: #f4f4f5; letter-spacing: -0.2px;">自定义主题工作室</span>
                <span id="agy-custom-theme-badge" style="font-size: 11px; padding: 2px 8px; border-radius: 9999px; background: rgba(224, 142, 85, 0.2); color: #e08e55; font-weight: 500; border: 1px solid rgba(224, 142, 85, 0.3);">${THEME_KEYS.length} 套预设</span>
              </div>
              <div style="display: flex; align-items: center; gap: 6px; background: rgba(0, 0, 0, 0.36); padding: 3px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.1);">
                <button id="agy-tab-we-btn" type="button" style="padding: 5px 13px; border-radius: 7px; border: none; font-size: 12.5px; font-weight: 600; cursor: pointer; background: rgba(224, 142, 85, 0.24); color: #ffffff; transition: all 0.15s ease;">🎬 Wallpaper Engine 壁纸库</button>
                <button id="agy-tab-studio-btn" type="button" style="padding: 5px 13px; border-radius: 7px; border: none; font-size: 12.5px; font-weight: 500; cursor: pointer; background: transparent; color: #a1a1aa; transition: all 0.15s ease;">🎨 主题与界面控制</button>
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button id="agy-kill-restore-btn" type="button" title="立即恢复 Antigravity 原始默认界面，并在本次会话停止主题后台服务" style="padding: 5px 11px; border-radius: 8px; background: rgba(245, 158, 11, 0.16); border: 1px solid rgba(245, 158, 11, 0.45); color: #fcd34d; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;">⚡ 恢复默认界面</button>
              <button id="agy-kill-uninstall-btn" type="button" title="彻底停止后台服务、注销 Sidecar 插件并永久恢复 Antigravity 默认界面" style="padding: 5px 11px; border-radius: 8px; background: rgba(239, 68, 68, 0.18); border: 1px solid rgba(239, 68, 68, 0.5); color: #fca5a5; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;">💀 停用并卸载插件</button>
              <button id="agy-theme-modal-close-btn" type="button" title="关闭 (Esc)" style="background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #d4d4d8; cursor: pointer; width: 30px; height: 30px; border-radius: 8px; font-size: 15px; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;">✕</button>
            </div>
          </div>
          <div id="agy-theme-modal-body" style="flex: 1; overflow-y: auto; height: 100%;"></div>
        </div>
      `;

      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.style.display = 'none';
      });
      backdrop.querySelector('#agy-theme-modal-close-btn').addEventListener('click', () => {
        backdrop.style.display = 'none';
      });
      const killRestoreBtn = backdrop.querySelector('#agy-kill-restore-btn');
      if (killRestoreBtn) {
        killRestoreBtn.addEventListener('click', () => {
          agyFetchJson(`/api/theme/kill?mode=session`).catch(() => {});
          removeCustomTheme();
        });
      }
      const killUninstallBtn = backdrop.querySelector('#agy-kill-uninstall-btn');
      if (killUninstallBtn) {
        killUninstallBtn.addEventListener('click', () => {
          agyFetchJson(`/api/theme/kill?mode=uninstall`).catch(() => {});
          removeCustomTheme();
        });
      }
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.style.display !== 'none') {
          backdrop.style.display = 'none';
        }
      }, window.__AGY_SCROLL_AC__ ? { signal: window.__AGY_SCROLL_AC__.signal } : undefined);
    }

    backdrop.style.display = 'flex';
    const body = backdrop.querySelector('#agy-theme-modal-body');
    renderThemePanels(body);
  }

  function renderThemePanels(container) {
    const st = getState();
    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
    const effUserAv = st.userAvatar === 'none' ? '' : (st.userAvatar || mainTheme.userAvatar || '');
    const effAgentAv = st.agentAvatar === 'none' ? '' : (st.agentAvatar || mainTheme.agentAvatar || '');

    container.innerHTML = `
      <div id="agy-view-we" style="display: flex; flex-direction: column; height: 100%; padding: 18px 24px 22px 24px; box-sizing: border-box; color: #f4f4f5;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 12px 16px; margin-bottom: 14px; border-radius: 12px; border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || 'rgba(22, 16, 14, 0.72)'};">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <div id="agy-we-cat-bar" style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
              <button type="button" class="agy-we-cat-pill" data-cat="all" style="padding: 4px 10px; border-radius: 9999px; border: 1px solid #f4f4f5; background: rgba(255,255,255,0.16); color: #ffffff; font-size: 12px; font-weight: 600; cursor: pointer;">全部</button>
              <button type="button" class="agy-we-cat-pill" data-cat="video" style="padding: 4px 10px; border-radius: 9999px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); color: #d4d4d8; font-size: 12px; cursor: pointer;">60帧视频</button>
              <button type="button" class="agy-we-cat-pill" data-cat="scene" style="padding: 4px 10px; border-radius: 9999px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); color: #d4d4d8; font-size: 12px; cursor: pointer;">4K 场景</button>
              <button type="button" class="agy-we-cat-pill" data-cat="web" style="padding: 4px 10px; border-radius: 9999px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); color: #d4d4d8; font-size: 12px; cursor: pointer;">网页</button>
            </div>
            <span id="agy-we-status" style="font-size: 12px; color: #a1a1aa; margin-left: 4px;">正在扫描 Steam 创意工坊...</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <label title="调整全屏壁纸暗度遮罩（0%最亮）" style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #a1a1aa;">
              暗度
              <input id="agy-we-dim-slider" type="range" min="0" max="92" value="${st.dimming}" style="width: 78px; cursor: pointer; accent-color: #ffffff; height: 5px;" />
              <span id="agy-we-dim-val" style="min-width: 30px; text-align: right;">${st.dimming}%</span>
            </label>
            <label title="调整聊天回复卡片、用户气泡与输入框玻璃不透明度（0%为全透明）" style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #e4e4e7;">
              聊天玻璃
              <input id="agy-we-chat-opacity-slider" type="range" min="0" max="92" value="${st.chatOpacity}" style="width: 78px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
              <span id="agy-we-chat-opacity-val" style="min-width: 30px; text-align: right;">${st.chatOpacity}%</span>
            </label>
            <label title="保持玻璃透明的同时，自动采样壁纸与各区域明暗色调并切换高反差字体与轮廓" style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #e4e4e7; cursor: pointer;">
              <input id="agy-we-auto-contrast" type="checkbox" ${st.autoContrast ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
              自动反差
            </label>
            <label title="窗口失去焦点时自动暂停动态壁纸，以彻底节省 GPU 资源" style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
              <input id="agy-we-pause-blur" type="checkbox" ${st.livePauseBlur ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
              失焦省电
            </label>
            <label title="启用视频或动态壁纸的音轨播放" style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
              <input id="agy-we-audio" type="checkbox" ${st.liveAudio ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
              声音
            </label>
            <select id="agy-we-sort" style="background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.16); border-radius: 8px; padding: 5px 8px; color: #f4f4f5; font-size: 12px; cursor: pointer; outline: none;">
              <option value="newest">排序：最新下载</option>
              <option value="title">排序：名称 (A–Z)</option>
            </select>
            <input id="agy-we-search" type="text" placeholder="搜索壁纸..." style="background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; padding: 5px 11px; color: #f4f4f5; font-size: 12px; width: 175px; outline: none;" />
            <button id="agy-we-refresh-btn" type="button" title="重新扫描 Wallpaper Engine 目录以加载新下载的壁纸" style="padding: 5px 10px; border-radius: 8px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">↻ 刷新</button>
            <button id="agy-we-off-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: ${st.liveWp ? 'rgba(239, 68, 68, 0.16)' : 'rgba(255,255,255,0.08)'}; border: 1px solid ${st.liveWp ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255,255,255,0.16)'}; color: ${st.liveWp ? '#fca5a5' : '#d4d4d8'}; font-size: 12px; cursor: pointer; white-space: nowrap;">
              ${st.liveWp ? '停止动态壁纸' : '静态壁纸模式'}
            </button>
          </div>
        </div>
        <div style="flex: 1; display: flex; gap: 14px; min-height: 0; overflow: hidden;">
          <div id="agy-we-grid" style="flex: 1; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); grid-auto-rows: max-content; gap: 11px; overflow-y: auto; padding-right: 6px;"></div>
          <aside id="agy-we-inspector" style="width: 326px; flex-shrink: 0; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); background: #1c1d21; padding: 12px 14px 16px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; color: #e4e6eb; box-sizing: border-box;"></aside>
        </div>
      </div>

      <div id="agy-theme-scroll-container" style="display: none; padding: 24px 32px 48px 32px; max-width: 1100px; margin: 0 auto; overflow-y: auto; height: 100%; box-sizing: border-box; color: #f4f4f5;">
        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || 'rgba(22, 16, 14, 0.72)'}; border-radius: 12px; padding: 16px 20px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 14.5px; font-weight: 600; color: #f4f4f5; margin-bottom: 2px;">壁纸、预烘焙毛玻璃与配置</div>
              <div style="font-size: 12.5px; color: #a1a1aa;">自由调节壁纸通透度、120fps 预烘焙磨砂玻璃模糊度，或导入/导出 JSON 配置。</div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-wp-toggle" type="checkbox" ${st.wpEnabled ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                开启壁纸
              </label>
              <label title="调整全屏壁纸暗度遮罩（0%最亮）" style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #a1a1aa;">
                背景暗度
                <input id="agy-dim-slider" type="range" min="0" max="92" value="${st.dimming}" style="width: 88px; cursor: pointer; accent-color: #ffffff; height: 5px;" />
                <span id="agy-dim-val" style="min-width: 32px; text-align: right;">${st.dimming}%</span>
              </label>
              <label title="调整聊天回复卡片、用户气泡、右侧面板与输入框玻璃不透明度（0%为全透明，建议15%-35%）" style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #e4e4e7;">
                聊天底色
                <input id="agy-chat-opacity-slider" type="range" min="0" max="92" value="${st.chatOpacity}" style="width: 96px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
                <span id="agy-chat-opacity-val" style="min-width: 32px; text-align: right;">${st.chatOpacity}%</span>
              </label>
              <label title="保持玻璃透明的同时，自动采样壁纸与各区域明暗色调并切换高反差字体与轮廓" style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #e4e4e7; cursor: pointer;">
                <input id="agy-auto-contrast-toggle" type="checkbox" ${st.autoContrast ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                自动反差色
              </label>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #a1a1aa;">
                玻璃模糊
                <input id="agy-blur-slider" type="range" min="0" max="16" value="${st.glassBlur}" style="width: 78px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
                <span id="agy-blur-val" style="min-width: 30px; text-align: right;">${st.glassBlur}px</span>
              </label>
              <label style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                自定义图片
                <input id="agy-wp-upload" type="file" accept="image/*" style="display: none;" />
              </label>
              <button id="agy-export-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                导出 JSON
              </button>
              <button id="agy-import-toggle" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                导入 JSON
              </button>
              <button id="agy-reset-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.35); color: #fca5a5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                恢复默认
              </button>
            </div>
          </div>
          <div id="agy-import-box" style="display: none; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.08);">
            <textarea id="agy-import-text" rows="3" placeholder='在此粘贴导出的主题配置 JSON（例如 {"themeName":"WLOP Cosmic","dimming":45,...}）' style="width: 100%; box-sizing: border-box; background: rgba(0,0,0,0.35); color: #f4f4f5; border: 1px solid ${mainTheme.borderColor}; border-radius: 8px; padding: 8px 10px; font-family: monospace; font-size: 12px; resize: vertical;"></textarea>
            <div style="display: flex; justify-content: flex-end; align-items: center; gap: 8px;">
              <span id="agy-import-msg" style="font-size: 12px; color: #fca5a5;"></span>
              <button id="agy-import-apply" type="button" style="padding: 5px 12px; border-radius: 7px; background: ${mainTheme.primary}; color: #090d16; font-weight: 600; font-size: 12px; border: none; cursor: pointer;">应用配置</button>
            </div>
          </div>
        </div>

        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || 'rgba(22, 16, 14, 0.72)'}; border-radius: 12px; padding: 14px 20px; margin-bottom: 24px; display: flex; flex-direction: column; gap: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div>
              <div style="font-size: 14px; font-weight: 600; color: #f4f4f5; margin-bottom: 2px;">聊天头像（用户与 AI 助手）</div>
              <div style="font-size: 12px; color: #a1a1aa;">显示在聊天消息旁的个性头像（上传后自动压缩为 WebP）。</div>
            </div>
            <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <div id="agy-user-av-preview" style="width: 30px; height: 30px; border-radius: ${st.avatarRadius}%; border: 1.5px solid ${mainTheme.primary}; background: rgba(255,255,255,0.06) ${effUserAv && isSafeImageRef(effUserAv) ? `url('${escHtml(effUserAv)}') center/cover no-repeat` : ''}; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #a1a1aa;">${effUserAv ? '' : '我'}</div>
                <label style="padding: 4px 10px; border-radius: 7px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                  用户头像
                  <input id="agy-user-av-upload" type="file" accept="image/*" style="display: none;" />
                </label>
                <button id="agy-user-av-clear" type="button" style="padding: 4px 8px; border-radius: 7px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.14); color: #a1a1aa; font-size: 11.5px; cursor: pointer;">关闭</button>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div id="agy-agent-av-preview" style="width: 30px; height: 30px; border-radius: ${st.avatarRadius}%; border: 1.5px solid ${mainTheme.secondary || mainTheme.primary}; background: rgba(255,255,255,0.06) ${effAgentAv && isSafeImageRef(effAgentAv) ? `url('${escHtml(effAgentAv)}') center/cover no-repeat` : ''}; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #a1a1aa;">${effAgentAv ? '' : 'AI'}</div>
                <label style="padding: 4px 10px; border-radius: 7px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                  AI 头像
                  <input id="agy-agent-av-upload" type="file" accept="image/*" style="display: none;" />
                </label>
                <button id="agy-agent-av-clear" type="button" style="padding: 4px 8px; border-radius: 7px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.14); color: #a1a1aa; font-size: 11.5px; cursor: pointer;">关闭</button>
              </div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 20px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.07);">
            <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #a1a1aa;">
              头像大小
              <input id="agy-av-size" type="range" min="22" max="52" value="${st.avatarSize}" style="width: 100px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
              <span id="agy-av-size-val" style="min-width: 34px;">${st.avatarSize}px</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #a1a1aa;">
              圆角比例
              <input id="agy-av-rad" type="range" min="0" max="50" value="${st.avatarRadius}" style="width: 100px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
              <span id="agy-av-rad-val" style="min-width: 34px;">${st.avatarRadius}%</span>
            </label>
          </div>
        </div>

        <div style="margin-bottom: 28px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">用户聊天气泡</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">可独立于当前壁纸，自由混搭任意主题的聊天气泡边框与装饰挂件。</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${THEME_KEYS.map(name => {
              const th = THEMES[name];
              const isSelected = name === st.bubbleName;
              const stickerTop = th.isOrnament ? Math.round((th.stickerTop || 0) * 0.85) : Math.round((th.stickerTop || 0) * 0.74);
              const stickerW = Math.round((th.stickerW || 0) * 0.78);
              const stickerH = th.isOrnament ? Math.round((th.stickerH || 0) * 0.8) : Math.round((th.stickerH || 0) * 0.78);
              return `
                <div class="agy-bubble-card" data-name="${escHtml(name)}" style="position: relative; border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: ${isSelected ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)'}; padding: 24px 18px 14px 18px; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; min-height: 112px; transition: border-color 0.15s ease, background-color 0.15s ease;">
                  <div style="display: flex; justify-content: center; align-items: center; width: 100%; margin-top: 6px; margin-bottom: 10px;">
                    <div style="position: relative; width: 192px; height: 46px; padding: 1.2px; border-radius: ${th.isScroll ? '6px' : '12px'}; background: ${th.frameBg}; box-shadow: 0 4px 14px rgba(0,0,0,0.45), 0 0 10px ${th.glow};">
                      <div style="position: relative; width: 100%; height: 100%; background: ${th.bg}; border: ${th.innerBorder || '1px solid ' + th.borderColor}; border-radius: ${th.isScroll ? '4px' : '11px'}; display: flex; align-items: center; padding: 0 16px;">
                        ${th.sticker ? `<div style="position: absolute; top: ${stickerTop}px; right: 8px; width: ${stickerW}px; height: ${stickerH}px; background-image: url('${th.sticker}'); background-size: contain; background-position: ${th.isOrnament ? 'center' : 'bottom center'}; background-repeat: no-repeat; pointer-events: none;"></div>` : ''}
                        <span style="font-size: 13.5px; font-weight: 500; color: ${th.textColor};">你好 ✨</span>
                      </div>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${escHtml(th.displayName || name)}</span>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div style="margin-bottom: 28px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">输入框样式</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">自定义底部对话输入框边框样式，不影响任何快捷键或附件功能。</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${Object.entries(INPUT_STYLES).map(([key, item]) => {
              const isSelected = key === st.inputStyle;
              const activeBubbleTh = THEMES[st.bubbleName] || mainTheme;
              const previewStickerStyle = activeBubbleTh.isOrnament
                ? 'top: -12px; right: 10px; width: 72px; height: 22px; background-position: center;'
                : 'top: -22px; right: 10px; width: 32px; height: 28px; background-position: bottom center;';
              const previewInnerBg = key === 'glass'
                ? (activeBubbleTh.inputGlassBg || 'rgba(20, 15, 13, 0.45)')
                : (activeBubbleTh.inputCardBg || 'rgba(26, 18, 15, 0.92)');
              return `
                <div class="agy-input-card" data-style="${key}" style="border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: ${isSelected ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)'}; padding: 16px 18px; cursor: pointer; display: flex; flex-direction: column; gap: 12px; transition: border-color 0.15s ease, background-color 0.15s ease;">
                  <div class="agy-input-preview-outer" style="position: relative; margin-top: 8px; padding: 1.5px; border-radius: 10px; background: ${key === 'double_gold' ? 'linear-gradient(135deg, #f59e0b, #fbbf24)' : activeBubbleTh.frameBg};">
                    <div class="agy-input-preview-sticker" style="position: absolute; ${previewStickerStyle} background-image: url('${activeBubbleTh.sticker || ''}'); background-size: contain; background-repeat: no-repeat; display: ${key !== 'minimal' && activeBubbleTh.sticker ? 'block' : 'none'}; pointer-events: none;"></div>
                    <div class="agy-input-preview-inner" style="background: ${previewInnerBg}; border-radius: 9px; padding: 8px 12px; font-size: 12px; color: #a1a1aa; display: flex; justify-content: space-between; align-items: center;">
                      <span>输入任何问题，@ 可提及文件或上下文...</span>
                      <span class="agy-input-preview-turbo" style="color: ${activeBubbleTh.primary}; font-size: 11px;">发送 →</span>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${item.label}</div>
                      <div style="font-size: 11.5px; color: #a1a1aa;">${item.desc}</div>
                    </div>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div>
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">主题预设 (${THEME_KEYS.length})</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">包含完整壁纸、主题配色、统一 L 型毛玻璃与配套装饰挂件。</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${THEME_KEYS.map(name => {
              const th = THEMES[name];
              const isSelected = name === st.themeName;
              const thumbBg = th.wallpaper
                ? `linear-gradient(180deg, rgba(0,0,0,0.15), rgba(14,12,12,0.85)), url('${th.wallpaper}')`
                : (th.pureBg || th.bg);
              const thumbOrnamentStyle = th.isOrnament
                ? 'right: 10px; bottom: 8px; width: 76px; height: 24px; background-position: center;'
                : 'right: 12px; bottom: 4px; width: 42px; height: 38px; background-position: bottom center;';
              return `
                <div class="agy-preset-card" data-name="${escHtml(name)}" style="border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: rgba(14, 12, 12, 0.82); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; transition: border-color 0.15s ease;">
                  <div style="height: 68px; width: 100%; background-image: ${thumbBg}; background-size: cover; background-position: ${th.bgPosition || 'center'}; position: relative; display: flex; align-items: flex-end; padding: 8px 14px;">
                    ${th.sticker ? `<div style="position: absolute; ${thumbOrnamentStyle} background-image: url('${th.sticker}'); background-size: contain; background-repeat: no-repeat; pointer-events: none;"></div>` : ''}
                    <span style="font-size: 13.5px; font-weight: 600; color: #fff;">${escHtml(th.displayName || name)}</span>
                  </div>
                  <div style="padding: 10px 14px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: #a1a1aa;">${escHtml(th.concept || '')}</span>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    function updateInputPreviews(bName) {
      const activeTh = THEMES[bName] || THEMES[DEFAULT_THEME_KEY];
      container.querySelectorAll('.agy-input-card').forEach(card => {
        const key = card.dataset.style;
        const outer = card.querySelector('.agy-input-preview-outer');
        if (outer) {
          outer.style.background = key === 'double_gold'
            ? 'linear-gradient(135deg, #f59e0b, #fbbf24)'
            : activeTh.frameBg;
        }
        const inner = card.querySelector('.agy-input-preview-inner');
        if (inner) {
          inner.style.background = key === 'glass'
            ? (activeTh.inputGlassBg || 'rgba(20, 15, 13, 0.45)')
            : (activeTh.inputCardBg || 'rgba(26, 18, 15, 0.92)');
        }
        const sticker = card.querySelector('.agy-input-preview-sticker');
        if (sticker) {
          if (key !== 'minimal' && activeTh.sticker) {
            sticker.style.display = 'block';
            sticker.style.backgroundImage = `url('${activeTh.sticker}')`;
            if (activeTh.isOrnament) {
              sticker.style.top = '-12px';
              sticker.style.width = '72px';
              sticker.style.height = '22px';
              sticker.style.backgroundPosition = 'center';
            } else {
              sticker.style.top = '-22px';
              sticker.style.width = '32px';
              sticker.style.height = '28px';
              sticker.style.backgroundPosition = 'bottom center';
            }
          } else {
            sticker.style.display = 'none';
          }
        }
        const turbo = card.querySelector('.agy-input-preview-turbo');
        if (turbo) {
          turbo.style.color = activeTh.primary;
        }
      });
    }

    const viewWe = container.querySelector('#agy-view-we');
    const viewStudio = container.querySelector('#agy-theme-scroll-container');
    const tabWeBtn = document.getElementById('agy-tab-we-btn');
    const tabStudioBtn = document.getElementById('agy-tab-studio-btn');

    function switchModalTab(tab) {
      const isWe = tab === 'we';
      if (viewWe) viewWe.style.display = isWe ? 'flex' : 'none';
      if (viewStudio) viewStudio.style.display = isWe ? 'none' : 'block';
      if (tabWeBtn) {
        tabWeBtn.style.background = isWe ? 'rgba(224, 142, 85, 0.24)' : 'transparent';
        tabWeBtn.style.color = isWe ? '#ffffff' : '#a1a1aa';
        tabWeBtn.style.fontWeight = isWe ? '600' : '500';
      }
      if (tabStudioBtn) {
        tabStudioBtn.style.background = !isWe ? 'rgba(224, 142, 85, 0.24)' : 'transparent';
        tabStudioBtn.style.color = !isWe ? '#ffffff' : '#a1a1aa';
        tabStudioBtn.style.fontWeight = !isWe ? '600' : '500';
      }
    }
    if (tabWeBtn) tabWeBtn.onclick = () => switchModalTab('we');
    if (tabStudioBtn) tabStudioBtn.onclick = () => switchModalTab('studio');
    switchModalTab('we');

    const slider = container.querySelector('#agy-dim-slider');
    const valLabel = container.querySelector('#agy-dim-val');
    const weDimSlider = container.querySelector('#agy-we-dim-slider');
    const weDimVal = container.querySelector('#agy-we-dim-val');
    function onDimInput(v) {
      if (slider) slider.value = v;
      if (valLabel) valLabel.textContent = v + '%';
      if (weDimSlider) weDimSlider.value = v;
      if (weDimVal) weDimVal.textContent = v + '%';
      applyTheme({ dimming: v });
    }
    if (slider) slider.addEventListener('input', (e) => onDimInput(parseInt(e.target.value, 10)));
    if (weDimSlider) weDimSlider.addEventListener('input', (e) => onDimInput(parseInt(e.target.value, 10)));

    const chatOpacitySlider = container.querySelector('#agy-chat-opacity-slider');
    const chatOpacityVal = container.querySelector('#agy-chat-opacity-val');
    const weChatOpacitySlider = container.querySelector('#agy-we-chat-opacity-slider');
    const weChatOpacityVal = container.querySelector('#agy-we-chat-opacity-val');
    function onChatOpacityInput(v) {
      if (chatOpacitySlider) chatOpacitySlider.value = v;
      if (chatOpacityVal) chatOpacityVal.textContent = v + '%';
      if (weChatOpacitySlider) weChatOpacitySlider.value = v;
      if (weChatOpacityVal) weChatOpacityVal.textContent = v + '%';
      applyTheme({ chatOpacity: v });
    }
    if (chatOpacitySlider) chatOpacitySlider.addEventListener('input', (e) => onChatOpacityInput(parseInt(e.target.value, 10)));
    if (weChatOpacitySlider) weChatOpacitySlider.addEventListener('input', (e) => onChatOpacityInput(parseInt(e.target.value, 10)));

    const autoContrastToggle = container.querySelector('#agy-auto-contrast-toggle');
    const weAutoContrastToggle = container.querySelector('#agy-we-auto-contrast');
    function onAutoContrastChange(checked) {
      if (autoContrastToggle) autoContrastToggle.checked = checked;
      if (weAutoContrastToggle) weAutoContrastToggle.checked = checked;
      applyTheme({ autoContrast: checked });
    }
    if (autoContrastToggle) autoContrastToggle.addEventListener('change', (e) => onAutoContrastChange(e.target.checked));
    if (weAutoContrastToggle) weAutoContrastToggle.addEventListener('change', (e) => onAutoContrastChange(e.target.checked));

    const wpToggle = container.querySelector('#agy-wp-toggle');
    wpToggle.addEventListener('change', (e) => {
      applyTheme({ wpEnabled: e.target.checked });
    });

    const wpUpload = container.querySelector('#agy-wp-upload');
    wpUpload.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      compressWallpaperFile(file, (dataUrl) => {
        applyTheme({ customWp: dataUrl, wpEnabled: true, liveWp: null });
        updateWeOffButton(null);
        renderWeCards(weSearch ? weSearch.value : '');
        const toggle = container.querySelector('#agy-wp-toggle');
        if (toggle) toggle.checked = true;
      });
    });

    const userAvUpload = container.querySelector('#agy-user-av-upload');
    const userAvPreview = container.querySelector('#agy-user-av-preview');
    const userAvClear = container.querySelector('#agy-user-av-clear');
    const agentAvUpload = container.querySelector('#agy-agent-av-upload');
    const agentAvPreview = container.querySelector('#agy-agent-av-preview');
    const agentAvClear = container.querySelector('#agy-agent-av-clear');

    function syncAvPreview(el, url, fallbackText) {
      if (!el) return;
      if (url) {
        el.style.backgroundImage = `url("${url}")`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.textContent = '';
      } else {
        el.style.backgroundImage = 'none';
        el.textContent = fallbackText;
      }
    }

    if (userAvUpload) {
      userAvUpload.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressAvatarFile(file, (dataUrl) => {
          applyTheme({ userAvatar: dataUrl });
          syncAvPreview(userAvPreview, dataUrl, '我');
        });
      });
    }
    if (userAvClear) {
      userAvClear.addEventListener('click', () => {
        applyTheme({ userAvatar: 'none' });
        syncAvPreview(userAvPreview, '', '我');
      });
    }
    if (agentAvUpload) {
      agentAvUpload.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressAvatarFile(file, (dataUrl) => {
          applyTheme({ agentAvatar: dataUrl });
          syncAvPreview(agentAvPreview, dataUrl, 'AI');
        });
      });
    }
    if (agentAvClear) {
      agentAvClear.addEventListener('click', () => {
        applyTheme({ agentAvatar: 'none' });
        syncAvPreview(agentAvPreview, '', 'AI');
      });
    }

    const blurSlider = container.querySelector('#agy-blur-slider');
    const blurLabel = container.querySelector('#agy-blur-val');
    if (blurSlider) {
      blurSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (blurLabel) blurLabel.textContent = v + 'px';
        applyTheme({ glassBlur: v });
      });
    }

    const avSizeSlider = container.querySelector('#agy-av-size');
    const avSizeVal = container.querySelector('#agy-av-size-val');
    if (avSizeSlider) {
      avSizeSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (avSizeVal) avSizeVal.textContent = v + 'px';
        applyTheme({ avatarSize: v });
      });
    }

    const avRadSlider = container.querySelector('#agy-av-rad');
    const avRadVal = container.querySelector('#agy-av-rad-val');
    if (avRadSlider) {
      avRadSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (avRadVal) avRadVal.textContent = v + '%';
        if (userAvPreview) userAvPreview.style.borderRadius = v + '%';
        if (agentAvPreview) agentAvPreview.style.borderRadius = v + '%';
        applyTheme({ avatarRadius: v });
      });
    }

    const exportBtn = container.querySelector('#agy-export-btn');
    const importToggle = container.querySelector('#agy-import-toggle');
    const importBox = container.querySelector('#agy-import-box');
    const importText = container.querySelector('#agy-import-text');
    const importApply = container.querySelector('#agy-import-apply');
    const importMsg = container.querySelector('#agy-import-msg');

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const json = JSON.stringify(getState(), null, 2);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(json).then(() => {
            exportBtn.textContent = '已复制 ✓';
            setTimeout(() => { exportBtn.textContent = '导出 JSON'; }, 1500);
          }).catch(() => {
            if (importBox && importText) {
              importBox.style.display = 'flex';
              importText.value = json;
              importText.select();
            }
          });
        } else if (importBox && importText) {
          importBox.style.display = 'flex';
          importText.value = json;
          importText.select();
        }
      });
    }
    if (importToggle && importBox) {
      importToggle.addEventListener('click', () => {
        importBox.style.display = importBox.style.display === 'none' ? 'flex' : 'none';
        if (importMsg) importMsg.textContent = '';
      });
    }
    if (importApply && importText) {
      importApply.addEventListener('click', () => {
        try {
          const parsed = JSON.parse(importText.value.trim());
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('配置必须是一个有效的 JSON 对象');
          }
          const allowed = {};
          const keys = ['themeName', 'bubbleName', 'inputStyle', 'dimming', 'chatOpacity', 'wpEnabled', 'customWp', 'userAvatar', 'agentAvatar', 'glassBlur', 'avatarSize', 'avatarRadius', 'liveWp', 'livePauseBlur', 'liveAudio', 'autoContrast'];
          keys.forEach((k) => {
            if (parsed[k] !== undefined) {
              if ((k === 'customWp' || k === 'userAvatar' || k === 'agentAvatar') && !isSafeImageRef(parsed[k])) {
                return;
              }
              allowed[k] = parsed[k];
            }
          });
          applyTheme(allowed);
          renderThemePanels(container);
        } catch (err) {
          if (importMsg) importMsg.textContent = 'JSON 格式无效：' + err.message;
        }
      });
    }

    const resetBtn = container.querySelector('#agy-reset-btn');
    resetBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_CUSTOM_WP);
      localStorage.removeItem(STORAGE_USER_AVATAR);
      localStorage.removeItem(STORAGE_AGENT_AVATAR);
      localStorage.removeItem(STORAGE_GLASS_BLUR);
      localStorage.removeItem(STORAGE_AVATAR_SIZE);
      localStorage.removeItem(STORAGE_AVATAR_RADIUS);
      localStorage.removeItem(STORAGE_THEME);
      localStorage.removeItem(STORAGE_BUBBLE);
      localStorage.removeItem(STORAGE_INPUT);
      localStorage.removeItem(STORAGE_DIMMING);
      localStorage.removeItem(STORAGE_CHAT_OPACITY);
      localStorage.removeItem(STORAGE_WP_ENABLED);
      localStorage.removeItem(STORAGE_LIVE_WP);
      localStorage.removeItem(STORAGE_LIVE_PAUSE_BLUR);
      localStorage.removeItem(STORAGE_LIVE_AUDIO);
      localStorage.removeItem(STORAGE_AUTO_CONTRAST);
      applyTheme({
        themeName: DEFAULT_THEME_KEY,
        bubbleName: DEFAULT_THEME_KEY,
        inputStyle: 'sync',
        dimming: 69,
        chatOpacity: 28,
        wpEnabled: true,
        customWp: '',
        userAvatar: '',
        agentAvatar: '',
        glassBlur: 3,
        avatarSize: 32,
        avatarRadius: 50,
        liveWp: null,
        livePauseBlur: false,
        liveAudio: false,
        autoContrast: true
      });
      const defTh = THEMES[DEFAULT_THEME_KEY] || {};
      syncAvPreview(userAvPreview, defTh.userAvatar || '', '我');
      syncAvPreview(agentAvPreview, defTh.agentAvatar || '', 'AI');
      if (userAvPreview) userAvPreview.style.borderRadius = '50%';
      if (agentAvPreview) agentAvPreview.style.borderRadius = '50%';
      if (slider) slider.value = 69;
      if (valLabel) valLabel.textContent = '69%';
      if (weDimSlider) weDimSlider.value = 69;
      if (weDimVal) weDimVal.textContent = '69%';
      if (chatOpacitySlider) chatOpacitySlider.value = 28;
      if (chatOpacityVal) chatOpacityVal.textContent = '28%';
      if (weChatOpacitySlider) weChatOpacitySlider.value = 28;
      if (weChatOpacityVal) weChatOpacityVal.textContent = '28%';
      if (blurSlider) blurSlider.value = 3;
      if (blurLabel) blurLabel.textContent = '3px';
      if (avSizeSlider) avSizeSlider.value = 32;
      if (avSizeVal) avSizeVal.textContent = '32px';
      if (avRadSlider) avRadSlider.value = 50;
      if (avRadVal) avRadVal.textContent = '50%';
      if (wpToggle) wpToggle.checked = true;
      if (autoContrastToggle) autoContrastToggle.checked = true;
      if (weAutoContrastToggle) weAutoContrastToggle.checked = true;
      const pauseBlurEl = container.querySelector('#agy-we-pause-blur');
      const liveAudioEl = container.querySelector('#agy-we-audio');
      if (pauseBlurEl) pauseBlurEl.checked = false;
      if (liveAudioEl) liveAudioEl.checked = false;

      container.querySelectorAll('.agy-preset-card').forEach(c => {
        const isSel = c.dataset.name === DEFAULT_THEME_KEY;
        c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
        const slot = c.querySelector('.agy-card-check-slot');
        if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
      });
      container.querySelectorAll('.agy-bubble-card').forEach(b => {
        const isSel = b.dataset.name === DEFAULT_THEME_KEY;
        b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
        b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
        const slot = b.querySelector('.agy-card-check-slot');
        if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
      });
      container.querySelectorAll('.agy-input-card').forEach(c => {
        const isSel = c.dataset.style === 'sync';
        c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
        c.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
        const slot = c.querySelector('.agy-card-check-slot');
        if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
      });
      updateInputPreviews(DEFAULT_THEME_KEY);
    });

    const weGrid = container.querySelector('#agy-we-grid');
    const weInspector = container.querySelector('#agy-we-inspector');
    const weStatus = container.querySelector('#agy-we-status');
    const weSearch = container.querySelector('#agy-we-search');
    const weSort = container.querySelector('#agy-we-sort');
    const weRefreshBtn = container.querySelector('#agy-we-refresh-btn');
    const weOffBtn = container.querySelector('#agy-we-off-btn');
    const wePauseBlurToggle = container.querySelector('#agy-we-pause-blur');
    const weAudioToggle = container.querySelector('#agy-we-audio');
    const weCatPills = container.querySelectorAll('.agy-we-cat-pill');
    let weAllItems = [];
    let weActiveCat = 'all';

    const WE_TAG_MAP = {
      'Nature': '自然', 'Abstract': '抽象', 'Animal': '动物', 'Animals': '动物',
      'Anime': '动漫', 'Cartoon': '卡通', 'CGI': 'CG 渲染', 'Cyberpunk': '赛博朋克',
      'Fantasy': '奇幻', 'Game': '游戏', 'Girls': '女生', 'Guys': '男生',
      'Landscape': '风景', 'Medieval': '中世纪', 'MMD': 'MMD', 'Music': '音乐',
      'Pixel art': '像素艺术', 'Pixel Art': '像素艺术', 'Relaxing': '舒缓', 'Retro': '复古',
      'Sci-Fi': '科幻', 'Space': '太空', 'Sports': '运动', 'Technology': '科技',
      'Television': '影视', 'Vehicle': '载具', 'Unspecified': '未分类',
      'Scene': '场景', 'Video': '视频', 'Web': '网页',
      'Audio responsive': '音频响应', 'G - All ages': 'G - 全年龄',
      'PG13 - Parental guidance': 'PG13 - 家长指导', 'R - Mature': 'R - 成人级',
      'Customizable': '可自定义', 'Puppet Warp': '骨骼变形'
    };
    const translateWeTag = (tg) => WE_TAG_MAP[tg] || tg;
    const formatWeAuthor = (name) => {
      const raw = String(name || '').trim();
      if (!raw) return '创意工坊作者';
      const m = raw.match(/^Workshop_(\d+)$/);
      return m ? `创意工坊_${m[1]}` : raw;
    };

    function renderWeInspector() {
      if (!weInspector) return;
      const curLive = getState().liveWp;
      if (!curLive || !curLive.id) {
        weInspector.innerHTML = `
          <div style="font-size: 14px; font-weight: 600; color: #f4f4f5;">壁纸设置</div>
          <div style="font-size: 12px; color: #9ca3af; line-height: 1.55;">请在左侧列表中选择任意壁纸，即可在此显示 Wallpaper Engine 配置面板（音频录制、方案颜色、音量、播放速度、鼠标视差、对齐方式、位置、镜像翻转、图像滤镜、颜色微调及壁纸专属属性）。</div>
        `;
        return;
      }

      const catalogItem = weAllItems.find(x => x.id === curLive.id) || curLive;
      const customProps = Array.isArray(catalogItem.customProps) ? catalogItem.customProps : [];
      const savedWe = (catalogItem.savedWeProps && typeof catalogItem.savedWeProps === 'object') ? catalogItem.savedWeProps : {};
      const codexCache = (typeof window !== 'undefined' && window.__AGY_CODEX_MEDIA_CACHE__) ? window.__AGY_CODEX_MEDIA_CACHE__ : null;
      const prevCacheKey = catalogItem.previewFile ? `${catalogItem.id}|${catalogItem.previewFile}` : '';
      const prevUrl = catalogItem.previewFile
        ? (IS_CODEX ? ((codexCache && codexCache[prevCacheKey]) || '') : buildMediaUrl(catalogItem.id, catalogItem.previewFile))
        : '';
      const cfg = (curLive.settings && typeof curLive.settings === 'object') ? curLive.settings : {};

      const audioRecording = cfg.audioRecording !== undefined
        ? Boolean(cfg.audioRecording)
        : (savedWe.audioprocessing !== undefined ? Boolean(savedWe.audioprocessing) : Boolean(catalogItem.supportsAudio));
      const schemeColor = cfg.schemeColor || catalogItem.schemeColor || '#19191d';
      const volume = cfg.volume !== undefined ? Number(cfg.volume) : 0;
      const speed = cfg.speed !== undefined ? Number(cfg.speed) : 100;
      const mouseParallax = cfg.mouseParallax !== undefined ? Boolean(cfg.mouseParallax) : true;
      const fit = cfg.fit || 'cover';
      const posX = cfg.posX !== undefined ? Number(cfg.posX) : 50;
      const posY = cfg.posY !== undefined ? Number(cfg.posY) : 50;
      const flip = Boolean(cfg.flip);
      const imageFilter = cfg.imageFilter || 'none';
      const showColor = Boolean(cfg.showColor);
      const brs = cfg.brightness !== undefined ? Number(cfg.brightness) : 100;
      const con = cfg.contrast !== undefined ? Number(cfg.contrast) : 100;
      const sat = cfg.saturate !== undefined ? Number(cfg.saturate) : 100;
      const hue = cfg.hue !== undefined ? Number(cfg.hue) : 0;
      const customValues = (cfg.customValues && typeof cfg.customValues === 'object') ? cfg.customValues : {};

      const typeLabel = catalogItem.category === 'scene' || catalogItem.category === 'scene-video'
        ? '场景'
        : (catalogItem.type === 'video' ? '视频' : '网页');
      const resLabel = catalogItem.resolution || '3840 x 2160 - 4K';
      const sizeLabel = catalogItem.sizeMb || '17 MB';
      const authorName = formatWeAuthor(catalogItem.author);
      const subCount = catalogItem.subCount || 120;
      const tags = (Array.isArray(catalogItem.tags) && catalogItem.tags.length
        ? catalogItem.tags
        : [typeLabel, 'G - 全年龄', ...(customProps.length ? ['可自定义'] : [])]
      ).map(translateWeTag);

      let favMap = {};
      try {
        favMap = JSON.parse(localStorage.getItem('agy_we_favs_v1') || '{}') || {};
      } catch (e) {}
      const isFav = Boolean(favMap[catalogItem.id]);

      const weBlue = '#2b7de9';

      weInspector.innerHTML = `
        <style>
          #agy-we-inspector::-webkit-scrollbar { width: 5px; }
          #agy-we-inspector::-webkit-scrollbar-track { background: #16171a; }
          #agy-we-inspector::-webkit-scrollbar-thumb { background: #2b7de9; border-radius: 9999px; }
          #agy-we-inspector .we-row { display: flex; justify-content: space-between; align-items: center; min-height: 28px; gap: 8px; font-size: 12.5px; color: #d8dade; }
          #agy-we-inspector .we-lbl { display: flex; align-items: center; gap: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          #agy-we-inspector .we-ico { width: 15px; text-align: center; color: #c4c7ce; font-size: 13px; flex-shrink: 0; }
          #agy-we-inspector .we-chk { width: 17px; height: 17px; accent-color: ${weBlue}; cursor: pointer; border-radius: 4px; flex-shrink: 0; }
          #agy-we-inspector .we-rng-wrap { display: flex; align-items: center; gap: 8px; width: 150px; flex-shrink: 0; }
          #agy-we-inspector .we-rng { flex: 1; height: 4px; accent-color: ${weBlue}; cursor: pointer; }
          #agy-we-inspector .we-num { width: 28px; text-align: right; font-size: 12px; color: #e4e6eb; font-variant-numeric: tabular-nums; }
          #agy-we-inspector .we-sel { width: 146px; background: #2b2d33; border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; padding: 4px 8px; color: #e4e6eb; font-size: 12px; outline: none; cursor: pointer; }
        </style>

        <div id="agy-we-inspector-prev" style="position: relative; height: 162px; width: 100%; border-radius: 6px; overflow: hidden; background: #141519 ${prevUrl ? `url('${prevUrl}') center/cover no-repeat` : ''}; flex-shrink: 0;">
          <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(28,29,33,0) 55%, rgba(28,29,33,0.92) 100%);"></div>
        </div>

        <div style="margin-top: -6px; display: flex; flex-direction: column; gap: 7px;">
          <div style="font-size: 15.5px; font-weight: 600; color: #ffffff; line-height: 1.3; word-break: break-word;">${escapeHtml(catalogItem.title)}</div>

          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 7px; min-width: 0;">
              <div style="width: 22px; height: 22px; border-radius: 50%; background: #2b2d33 ${prevUrl ? `url('${prevUrl}') center/cover no-repeat` : ''}; border: 1px solid rgba(255,255,255,0.2); flex-shrink: 0;"></div>
              <span style="font-size: 13px; color: #3b82f6; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(authorName)}</span>
            </div>
            <span style="padding: 2px 9px; border-radius: 9999px; background: #2b2d33; color: #d8dade; font-size: 11.5px; font-weight: 500; flex-shrink: 0;">👥 ${escapeHtml(subCount)}</span>
          </div>

          <div style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #c4c7ce;">
            <span style="color: #4ade80;">🏆</span>
            <span>${escapeHtml(typeLabel)} &middot; ${escapeHtml(resLabel)} &middot; ${escapeHtml(sizeLabel)}</span>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-top: 1px;">
            ${tags.map(tg => `<span style="padding: 2.5px 9px; border-radius: 9999px; background: #2b2d33; color: #c4c7ce; font-size: 11.5px;">${escapeHtml(tg)}</span>`).join('')}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 2px;">
            <div style="color: ${weBlue}; font-size: 16px; letter-spacing: 5px; user-select: none;">★★★★★</div>
            <button id="agy-insp-fav-btn" type="button" title="收藏" style="width: 34px; height: 26px; border-radius: 4px; border: none; background: #2b2d33; color: ${isFav ? '#ef4444' : '#ffffff'}; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center;">♥</button>
          </div>

          <div style="display: flex; align-items: center; gap: 5px; position: relative;">
            <button type="button" style="flex: 1; height: 28px; border-radius: 4px; border: none; background: #2b2d33; color: #e4e6eb; font-size: 12px; font-weight: 500; display: flex; align-items: center; justify-content: center; gap: 5px; cursor: default;">✓ 已订阅</button>
            <button id="agy-insp-steam-btn" type="button" title="在 Steam 创意工坊中打开" style="width: 32px; height: 28px; border-radius: 4px; border: none; background: #2b2d33; color: #e4e6eb; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center;">❂</button>
            <button id="agy-insp-menu-btn" type="button" title="创意工坊文件夹选项" style="width: 32px; height: 28px; border-radius: 4px; border: none; background: #2b2d33; color: #e4e6eb; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center;">☰</button>
            <div id="agy-insp-ctx-menu" style="display: none; position: absolute; right: 0; top: 32px; z-index: 20; background: #25272c; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,0.65); min-width: 196px; flex-direction: column; gap: 2px;">
              <button id="agy-insp-open-dir" type="button" style="text-align: left; padding: 6px 10px; border: none; border-radius: 4px; background: transparent; color: #e4e6eb; font-size: 12px; cursor: pointer; white-space: nowrap;">📂 在资源管理器中打开</button>
              <button id="agy-insp-copy-id" type="button" style="text-align: left; padding: 6px 10px; border: none; border-radius: 4px; background: transparent; color: #e4e6eb; font-size: 12px; cursor: pointer; white-space: nowrap;">📋 复制创意工坊 ID (${escapeHtml(catalogItem.id)})</button>
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; margin-top: 6px;">
          <span style="font-size: 13px; font-weight: 500; color: #e4e6eb; white-space: nowrap;">壁纸设置</span>
          <div style="flex: 1; height: 1px; background: #26436c;"></div>
          <button id="agy-insp-reset" type="button" style="padding: 3px 9px; border-radius: 4px; background: #2b2d33; border: none; color: #e4e6eb; font-size: 11.5px; cursor: pointer; display: flex; align-items: center; gap: 4px; white-space: nowrap;">↻ 恢复默认</button>
        </div>
        ${catalogItem.category === 'scene' ? `
          <div style="font-size: 11.5px; line-height: 1.45; color: #93c5fd; background: rgba(43, 125, 233, 0.12); border: 1px solid rgba(43, 125, 233, 0.28); border-radius: 6px; padding: 6px 8px;">
            兼容提示：当前为 4K 场景(.pkg)，因应用视图限制桌面捕获，已按无畸变原图 + 动态粒子渲染（变速仅作用于粒子）。如需完整 60fps 动态与变速，请选择左侧带「视频」或「场景 60FPS」标签的壁纸。
          </div>
        ` : ''}

        <div style="display: flex; flex-direction: column; gap: 8px;">
          <label class="we-row" style="cursor: pointer;">
            <span class="we-lbl"><span class="we-ico">🎙</span><span>音频录制</span></span>
            <input id="agy-insp-audiorec" class="we-chk" type="checkbox" ${audioRecording ? 'checked' : ''} />
          </label>

          <label class="we-row" style="cursor: pointer;">
            <span class="we-lbl"><span class="we-ico">🎨</span><span>方案颜色</span></span>
            <input id="agy-insp-schemecolor" type="color" value="${escapeHtml(schemeColor)}" style="width: 38px; height: 22px; padding: 0; border: 1px solid rgba(255,255,255,0.22); border-radius: 4px; background: #141519; cursor: pointer;" />
          </label>

          <div class="we-row">
            <span class="we-lbl"><span class="we-ico">🔊</span><span>音量</span></span>
            <div class="we-rng-wrap">
              <input id="agy-insp-vol" class="we-rng" type="range" min="0" max="100" value="${volume}" />
              <span id="agy-insp-vol-val" class="we-num">${volume}</span>
            </div>
          </div>

          <div class="we-row">
            <span class="we-lbl"><span class="we-ico">▶</span><span>播放速度</span></span>
            <div class="we-rng-wrap">
              <input id="agy-insp-speed" class="we-rng" type="range" min="10" max="200" value="${speed}" />
              <span id="agy-insp-speed-val" class="we-num">${speed}</span>
            </div>
          </div>

          <label class="we-row" style="cursor: pointer;" title="开启后背景会随鼠标移动产生视差晃动与角度偏移；取消勾选即可固定背景不随鼠标晃动">
            <span class="we-lbl"><span class="we-ico">🖱</span><span>鼠标视差</span></span>
            <input id="agy-insp-parallax" class="we-chk" type="checkbox" ${mouseParallax ? 'checked' : ''} />
          </label>

          <div class="we-row">
            <span class="we-lbl"><span class="we-ico">🖼</span><span>对齐方式</span></span>
            <select id="agy-insp-fit" class="we-sel">
              <option value="cover" ${fit === 'cover' ? 'selected' : ''}>覆盖填充</option>
              <option value="none" ${fit === 'none' ? 'selected' : ''}>居中</option>
              <option value="contain" ${fit === 'contain' ? 'selected' : ''}>适应包含</option>
              <option value="fill" ${fit === 'fill' ? 'selected' : ''}>拉伸</option>
              <option value="free" ${fit === 'free' ? 'selected' : ''}>自由调整</option>
            </select>
          </div>

          <div class="we-row">
            <span class="we-lbl"><span class="we-ico">↔</span><span>水平位置</span></span>
            <div class="we-rng-wrap">
              <input id="agy-insp-posx" class="we-rng" type="range" min="0" max="100" value="${posX}" />
              <span id="agy-insp-posx-val" class="we-num">${posX}</span>
            </div>
          </div>

          <div id="agy-insp-posy-row" class="we-row" style="display: ${fit === 'free' ? 'flex' : 'none'};">
            <span class="we-lbl"><span class="we-ico">↕</span><span>垂直位置</span></span>
            <div class="we-rng-wrap">
              <input id="agy-insp-posy" class="we-rng" type="range" min="0" max="100" value="${posY}" />
              <span id="agy-insp-posy-val" class="we-num">${posY}</span>
            </div>
          </div>

          <label class="we-row" style="cursor: pointer;">
            <span class="we-lbl"><span class="we-ico">⇄</span><span>镜像翻转</span></span>
            <input id="agy-insp-flip" class="we-chk" type="checkbox" ${flip ? 'checked' : ''} />
          </label>

          <div class="we-row">
            <span class="we-lbl"><span class="we-ico">🫧</span><span>图像滤镜</span></span>
            <select id="agy-insp-imgfilter" class="we-sel">
              <option value="none" ${imageFilter === 'none' ? 'selected' : ''}>无</option>
              <option value="pixelate" ${imageFilter === 'pixelate' ? 'selected' : ''}>像素化</option>
              <option value="bilinear" ${imageFilter === 'bilinear' ? 'selected' : ''}>双线性</option>
              <option value="sepia" ${imageFilter === 'sepia' ? 'selected' : ''}>怀旧棕褐</option>
              <option value="grayscale" ${imageFilter === 'grayscale' ? 'selected' : ''}>黑白灰度</option>
              <option value="invert" ${imageFilter === 'invert' ? 'selected' : ''}>反色</option>
              <option value="crt" ${imageFilter === 'crt' ? 'selected' : ''}>CRT 增强</option>
            </select>
          </div>

          <label class="we-row" style="cursor: pointer;">
            <span class="we-lbl"><span>显示颜色微调</span></span>
            <input id="agy-insp-color-toggle" class="we-chk" type="checkbox" ${showColor ? 'checked' : ''} />
          </label>

          <div id="agy-insp-color-box" style="display: ${showColor ? 'flex' : 'none'}; flex-direction: column; gap: 7px; padding: 8px 10px; border-radius: 6px; background: #151619; border: 1px solid rgba(255,255,255,0.07);">
            <div class="we-row">
              <span class="we-lbl"><span class="we-ico">☀</span><span>亮度</span></span>
              <div class="we-rng-wrap">
                <input id="agy-insp-brs" class="we-rng" type="range" min="50" max="150" value="${brs}" />
                <span id="agy-insp-brs-val" class="we-num">${brs}</span>
              </div>
            </div>
            <div class="we-row">
              <span class="we-lbl"><span class="we-ico">◑</span><span>对比度</span></span>
              <div class="we-rng-wrap">
                <input id="agy-insp-con" class="we-rng" type="range" min="50" max="150" value="${con}" />
                <span id="agy-insp-con-val" class="we-num">${con}</span>
              </div>
            </div>
            <div class="we-row">
              <span class="we-lbl"><span class="we-ico">💧</span><span>饱和度</span></span>
              <div class="we-rng-wrap">
                <input id="agy-insp-sat" class="we-rng" type="range" min="0" max="200" value="${sat}" />
                <span id="agy-insp-sat-val" class="we-num">${sat}</span>
              </div>
            </div>
            <div class="we-row">
              <span class="we-lbl"><span class="we-ico">🌈</span><span>色相</span></span>
              <div class="we-rng-wrap">
                <input id="agy-insp-hue" class="we-rng" type="range" min="0" max="360" value="${hue}" />
                <span id="agy-insp-hue-val" class="we-num">${hue}</span>
              </div>
            </div>
          </div>
        </div>

        ${customProps.length ? `
          <div style="height: 1px; background: #26436c; margin: 4px 0;"></div>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${customProps.map(p => {
              const curVal = customValues[p.key] !== undefined
                ? customValues[p.key]
                : (savedWe[p.key] !== undefined ? savedWe[p.key] : p.value);
              if (p.type === 'bool') {
                return `
                  <label class="we-row" style="cursor: pointer;">
                    <span class="we-lbl" title="${escapeHtml(p.text)}">${escapeHtml(p.text)}</span>
                    <input class="agy-insp-cprop we-chk" data-key="${escapeHtml(p.key)}" data-type="bool" type="checkbox" ${curVal ? 'checked' : ''} />
                  </label>
                `;
              }
              if (p.type === 'slider') {
                const numV = Number(curVal) || 0;
                return `
                  <div class="we-row">
                    <span class="we-lbl" title="${escapeHtml(p.text)}">${escapeHtml(p.text)}</span>
                    <div class="we-rng-wrap">
                      <input class="agy-insp-cprop we-rng" data-key="${escapeHtml(p.key)}" data-type="slider" type="range" min="${Number(p.min) || 0}" max="${Number(p.max) || 100}" step="${Number(p.step) || 1}" value="${numV}" />
                      <span class="we-num">${numV}</span>
                    </div>
                  </div>
                `;
              }
              if (p.type === 'color') {
                const hexV = String(curVal || '#2b7de9').startsWith('#') ? curVal : '#2b7de9';
                return `
                  <label class="we-row" style="cursor: pointer;">
                    <span class="we-lbl" title="${escapeHtml(p.text)}">${escapeHtml(p.text)}</span>
                    <input class="agy-insp-cprop" data-key="${escapeHtml(p.key)}" data-type="color" type="color" value="${escapeHtml(hexV)}" style="width: 38px; height: 22px; padding: 0; border: 1px solid rgba(255,255,255,0.22); border-radius: 4px; background: #141519; cursor: pointer;" />
                  </label>
                `;
              }
              if (p.type === 'combo' && p.options.length) {
                return `
                  <div class="we-row">
                    <span class="we-lbl" title="${escapeHtml(p.text)}">${escapeHtml(p.text)}</span>
                    <select class="agy-insp-cprop we-sel" data-key="${escapeHtml(p.key)}" data-type="combo">
                      ${p.options.map(opt => `<option value="${escapeHtml(opt.value)}" ${String(curVal) === String(opt.value) ? 'selected' : ''}>${escapeHtml(opt.label || opt.value)}</option>`).join('')}
                    </select>
                  </div>
                `;
              }
              return '';
            }).join('')}
          </div>
        ` : ''}

        <div style="display: flex; align-items: center; gap: 8px; margin-top: 6px;">
          <span style="font-size: 13px; font-weight: 500; color: #e4e6eb; white-space: nowrap;">壁纸预设</span>
          <div style="flex: 1; height: 1px; background: #26436c;"></div>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <button id="agy-insp-preset-load" type="button" style="flex: 1; height: 28px; border-radius: 4px; border: none; background: #2b2d33; color: #e4e6eb; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">📁 加载</button>
          <button id="agy-insp-preset-save" type="button" style="flex: 1; height: 28px; border-radius: 4px; border: none; background: #2b2d33; color: #e4e6eb; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">💾 保存</button>
        </div>
      `;

      function patchLiveSettings(patch, rebuildScene = false) {
        const latest = getState().liveWp;
        if (!latest) return;
        const nextSettings = { ...(latest.settings || {}), ...patch };
        const nextLive = { ...catalogItem, ...latest, settings: nextSettings };
        if (!rebuildScene) {
          const layer = document.getElementById('agy-live-wp-layer');
          if (layer) {
            const isDx11 = nextLive.category === 'scene' || nextLive.type === 'image';
            const mUrl = buildMediaUrl(nextLive.id, nextLive.relFile);
            const dxObj = { ...(nextSettings.customValues || {}) };
            if (nextSettings.audioRecording !== undefined) dxObj.__audioprocessing = Boolean(nextSettings.audioRecording);
            if (nextSettings.schemeColor) dxObj.__schemecolor = String(nextSettings.schemeColor);
            layer.dataset.mediaKey = `${nextLive.category || nextLive.type}|${nextLive.id}|${mUrl}|${isDx11 ? JSON.stringify(dxObj) : ''}`;
          }
        }
        applyTheme({ liveWp: nextLive });
      }

      if (IS_CODEX && catalogItem.previewFile && !prevUrl) {
        const inspPrev = weInspector.querySelector('#agy-we-inspector-prev');
        if (inspPrev) {
          resolveCodexMediaUrl(catalogItem.id, catalogItem.previewFile, (dataUrl) => {
            if (!dataUrl || !inspPrev.isConnected) return;
            inspPrev.style.background = `#141519 url('${dataUrl}') center/cover no-repeat`;
          });
        }
      }

      const favBtn = weInspector.querySelector('#agy-insp-fav-btn');
      if (favBtn) {
        favBtn.addEventListener('click', () => {
          try {
            const m = JSON.parse(localStorage.getItem('agy_we_favs_v1') || '{}') || {};
            m[catalogItem.id] = !m[catalogItem.id];
            localStorage.setItem('agy_we_favs_v1', JSON.stringify(m));
            favBtn.style.color = m[catalogItem.id] ? '#ef4444' : '#ffffff';
          } catch (e) {}
        });
      }

      const steamBtn = weInspector.querySelector('#agy-insp-steam-btn');
      if (steamBtn) {
        steamBtn.addEventListener('click', () => {
          window.open(`steam://url/CommunityFilePage/${encodeURIComponent(catalogItem.id)}`, '_self');
        });
      }

      const menuBtn = weInspector.querySelector('#agy-insp-menu-btn');
      const ctxMenu = weInspector.querySelector('#agy-insp-ctx-menu');
      if (menuBtn && ctxMenu) {
        menuBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          ctxMenu.style.display = ctxMenu.style.display === 'none' ? 'flex' : 'none';
        });
      }
      const openDirBtn = weInspector.querySelector('#agy-insp-open-dir');
      if (openDirBtn) {
        openDirBtn.addEventListener('click', () => {
          agyFetchJson(`/api/we/open-folder?id=${encodeURIComponent(catalogItem.id)}`).catch(() => {});
          if (ctxMenu) ctxMenu.style.display = 'none';
        });
      }
      const copyIdBtn = weInspector.querySelector('#agy-insp-copy-id');
      if (copyIdBtn) {
        copyIdBtn.addEventListener('click', () => {
          if (navigator.clipboard) navigator.clipboard.writeText(catalogItem.id).catch(() => {});
          if (ctxMenu) ctxMenu.style.display = 'none';
        });
      }

      const resetInsp = weInspector.querySelector('#agy-insp-reset');
      if (resetInsp) {
        resetInsp.addEventListener('click', () => {
          const latest = getState().liveWp;
          if (!latest) return;
          const resetVals = {};
          customProps.forEach(p => { resetVals[p.key] = p.value; });
          applyTheme({
            liveWp: {
              ...catalogItem,
              settings: {
                audioRecording: Boolean(catalogItem.supportsAudio),
                schemeColor: catalogItem.schemeColor || '#19191d',
                customValues: resetVals
              }
            }
          });
          renderWeInspector();
        });
      }

      const audioRecEl = weInspector.querySelector('#agy-insp-audiorec');
      if (audioRecEl) {
        audioRecEl.addEventListener('change', (e) => {
          patchLiveSettings({ audioRecording: e.target.checked }, true);
        });
      }

      const schemeColEl = weInspector.querySelector('#agy-insp-schemecolor');
      if (schemeColEl) {
        schemeColEl.addEventListener('change', (e) => {
          patchLiveSettings({ schemeColor: e.target.value }, true);
        });
      }

      const volEl = weInspector.querySelector('#agy-insp-vol');
      const volVal = weInspector.querySelector('#agy-insp-vol-val');
      if (volEl) {
        volEl.addEventListener('input', (e) => {
          const v = parseInt(e.target.value, 10);
          if (volVal) volVal.textContent = String(v);
          if (v > 0 && !getState().liveAudio) {
            if (weAudioToggle) weAudioToggle.checked = true;
            applyTheme({ liveAudio: true });
          }
          patchLiveSettings({ volume: v }, false);
        });
      }

      const spEl = weInspector.querySelector('#agy-insp-speed');
      const spVal = weInspector.querySelector('#agy-insp-speed-val');
      if (spEl) {
        spEl.addEventListener('input', (e) => {
          const v = parseInt(e.target.value, 10);
          if (spVal) spVal.textContent = String(v);
          patchLiveSettings({ speed: v }, false);
        });
      }

      const parEl = weInspector.querySelector('#agy-insp-parallax');
      if (parEl) {
        parEl.addEventListener('change', (e) => {
          patchLiveSettings({ mouseParallax: e.target.checked }, false);
        });
      }

      const fitEl = weInspector.querySelector('#agy-insp-fit');
      const posyRow = weInspector.querySelector('#agy-insp-posy-row');
      if (fitEl) {
        fitEl.addEventListener('change', (e) => {
          const val = e.target.value;
          if (posyRow) posyRow.style.display = val === 'free' ? 'flex' : 'none';
          patchLiveSettings({ fit: val }, false);
        });
      }

      const pxEl = weInspector.querySelector('#agy-insp-posx');
      const pxVal = weInspector.querySelector('#agy-insp-posx-val');
      if (pxEl) {
        pxEl.addEventListener('input', (e) => {
          const v = parseInt(e.target.value, 10);
          if (pxVal) pxVal.textContent = String(v);
          patchLiveSettings({ posX: v }, false);
        });
      }

      const pyEl = weInspector.querySelector('#agy-insp-posy');
      const pyVal = weInspector.querySelector('#agy-insp-posy-val');
      if (pyEl) {
        pyEl.addEventListener('input', (e) => {
          const v = parseInt(e.target.value, 10);
          if (pyVal) pyVal.textContent = String(v);
          patchLiveSettings({ posY: v }, false);
        });
      }

      const flipEl = weInspector.querySelector('#agy-insp-flip');
      if (flipEl) {
        flipEl.addEventListener('change', (e) => patchLiveSettings({ flip: e.target.checked }, false));
      }

      const imgFilterEl = weInspector.querySelector('#agy-insp-imgfilter');
      if (imgFilterEl) {
        imgFilterEl.addEventListener('change', (e) => patchLiveSettings({ imageFilter: e.target.value }, false));
      }

      const colTog = weInspector.querySelector('#agy-insp-color-toggle');
      const colBox = weInspector.querySelector('#agy-insp-color-box');
      if (colTog && colBox) {
        colTog.addEventListener('change', (e) => {
          colBox.style.display = e.target.checked ? 'flex' : 'none';
          patchLiveSettings({ showColor: e.target.checked }, false);
        });
      }

      ['brs', 'con', 'sat', 'hue'].forEach(k => {
        const mapKey = { brs: 'brightness', con: 'contrast', sat: 'saturate', hue: 'hue' }[k];
        const el = weInspector.querySelector('#agy-insp-' + k);
        const valSpan = weInspector.querySelector('#agy-insp-' + k + '-val');
        if (el) {
          el.addEventListener('input', (e) => {
            const v = parseInt(e.target.value, 10);
            if (valSpan) valSpan.textContent = String(v);
            patchLiveSettings({ [mapKey]: v }, false);
          });
        }
      });

      weInspector.querySelectorAll('.agy-insp-cprop').forEach(el => {
        const pType = el.dataset.type;
        if (pType === 'slider') {
          el.addEventListener('input', () => {
            const numSpan = el.parentElement && el.parentElement.querySelector('.we-num');
            if (numSpan) numSpan.textContent = String(el.value);
          });
        }
        el.addEventListener('change', () => {
          const key = el.dataset.key;
          const val = pType === 'bool' ? el.checked : (pType === 'slider' ? Number(el.value) : el.value);
          const latest = getState().liveWp;
          const prevCustom = (latest && latest.settings && latest.settings.customValues) || {};
          patchLiveSettings({ customValues: { ...prevCustom, [key]: val } }, true);
        });
      });

      const presetSaveBtn = weInspector.querySelector('#agy-insp-preset-save');
      const presetLoadBtn = weInspector.querySelector('#agy-insp-preset-load');
      if (presetSaveBtn) {
        presetSaveBtn.addEventListener('click', () => {
          try {
            const latest = getState().liveWp;
            if (!latest) return;
            const map = JSON.parse(localStorage.getItem('agy_we_presets_v1') || '{}') || {};
            map[catalogItem.id] = latest.settings || {};
            localStorage.setItem('agy_we_presets_v1', JSON.stringify(map));
            presetSaveBtn.textContent = '✓ 已保存';
            setTimeout(() => { presetSaveBtn.textContent = '💾 保存'; }, 1200);
          } catch (e) {}
        });
      }
      if (presetLoadBtn) {
        presetLoadBtn.addEventListener('click', () => {
          try {
            const map = JSON.parse(localStorage.getItem('agy_we_presets_v1') || '{}') || {};
            const savedCfg = map[catalogItem.id];
            if (savedCfg) {
              applyTheme({ liveWp: { ...catalogItem, settings: savedCfg } });
              renderWeInspector();
            } else {
              presetLoadBtn.textContent = '暂无预设';
              setTimeout(() => { presetLoadBtn.textContent = '📁 加载'; }, 1200);
            }
          } catch (e) {}
        });
      }
    }

    if (wePauseBlurToggle) {
      wePauseBlurToggle.addEventListener('change', (e) => {
        applyTheme({ livePauseBlur: e.target.checked });
      });
    }
    if (weAudioToggle) {
      weAudioToggle.addEventListener('change', (e) => {
        applyTheme({ liveAudio: e.target.checked });
      });
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function updateWeOffButton(activeLive) {
      if (!weOffBtn) return;
      weOffBtn.textContent = activeLive ? '停止动态壁纸' : '静态壁纸模式';
      weOffBtn.style.background = activeLive ? 'rgba(239, 68, 68, 0.16)' : 'rgba(255,255,255,0.08)';
      weOffBtn.style.borderColor = activeLive ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255,255,255,0.16)';
      weOffBtn.style.color = activeLive ? '#fca5a5' : '#d4d4d8';
    }

    function updateCatPillCounts() {
      const nAll = weAllItems.length;
      const nVid = weAllItems.filter(x => x.type === 'video').length;
      const nScene = weAllItems.filter(x => x.category === 'scene').length;
      const nWeb = weAllItems.filter(x => x.type === 'web').length;
      const labels = { all: `全部 (${nAll})`, video: `60帧视频 (${nVid})`, scene: `4K 场景 (${nScene})`, web: `网页 (${nWeb})` };
      weCatPills.forEach(p => {
        const c = p.dataset.cat;
        if (labels[c]) p.textContent = labels[c];
        const isSel = c === weActiveCat;
        p.style.border = isSel ? '1px solid #f4f4f5' : '1px solid rgba(255,255,255,0.14)';
        p.style.background = isSel ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.05)';
        p.style.color = isSel ? '#ffffff' : '#d4d4d8';
        p.style.fontWeight = isSel ? '600' : '400';
      });
    }

    weCatPills.forEach(pill => {
      pill.addEventListener('click', () => {
        weActiveCat = pill.dataset.cat || 'all';
        updateCatPillCounts();
        renderWeCards(weSearch ? weSearch.value : '');
      });
    });

    if (weSort) {
      weSort.addEventListener('change', () => renderWeCards(weSearch ? weSearch.value : ''));
    }

    function renderWeCards(filterText) {
      if (!weGrid) return;
      const curLive = getState().liveWp;
      const q = String(filterText || '').trim().toLowerCase();
      let list = weAllItems.filter(it => {
        if (weActiveCat === 'video' && it.type !== 'video') return false;
        if (weActiveCat === 'scene' && it.category !== 'scene') return false;
        if (weActiveCat === 'web' && it.type !== 'web') return false;
        const catZh = it.category === 'scene-video' ? '场景视频' : it.category === 'scene' ? '场景' : it.type === 'web' ? '网页' : '视频';
        if (q && !it.title.toLowerCase().includes(q) && !it.id.includes(q) && !String(it.category || it.type).includes(q) && !catZh.includes(q)) return false;
        return true;
      });

      const sortMode = weSort ? weSort.value : 'newest';
      list = list.slice().sort((a, b) => {
        if (sortMode === 'title') return a.title.localeCompare(b.title);
        return (b.mtimeMs || 0) - (a.mtimeMs || 0);
      });

      if (!list.length) {
        weGrid.innerHTML = `<div style="grid-column: 1 / -1; padding: 32px; font-size: 13px; color: #a1a1aa; border: 1px dashed rgba(255,255,255,0.14); border-radius: 12px; text-align: center;">当前分类下未找到匹配的壁纸。</div>`;
        return;
      }
      const codexCache = (typeof window !== 'undefined' && window.__AGY_CODEX_MEDIA_CACHE__) ? window.__AGY_CODEX_MEDIA_CACHE__ : null;
      weGrid.innerHTML = list.map(it => {
        const isSel = Boolean(curLive && curLive.id === it.id);
        const prevCacheKey = it.previewFile ? `${it.id}|${it.previewFile}` : '';
        const prevUrl = it.previewFile
          ? (IS_CODEX ? ((codexCache && codexCache[prevCacheKey]) || '') : buildMediaUrl(it.id, it.previewFile))
          : '';
        let badgeText = '视频';
        let badgeBg = 'rgba(56, 189, 248, 0.32)';
        let badgeColor = '#7dd3fc';
        if (it.category === 'scene-video') {
          badgeText = '场景 60FPS';
          badgeBg = 'rgba(16, 185, 129, 0.34)';
          badgeColor = '#6ee7b7';
        } else if (it.category === 'scene') {
          badgeText = '场景 4K';
          badgeBg = 'rgba(245, 158, 11, 0.32)';
          badgeColor = '#fcd34d';
        } else if (it.type === 'web') {
          badgeText = '网页';
          badgeBg = 'rgba(168, 85, 247, 0.32)';
          badgeColor = '#d8b4fe';
        }
        return `
          <div class="agy-we-card" data-we-id="${escapeHtml(it.id)}" style="border-radius: 11px; border: ${isSel ? '2px solid #fbbf24' : '1px solid rgba(255, 255, 255, 0.12)'}; background: rgba(14, 12, 12, 0.88); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; box-shadow: ${isSel ? '0 0 16px rgba(251, 191, 36, 0.35)' : '0 4px 12px rgba(0,0,0,0.35)'}; transition: transform 0.14s ease, border-color 0.15s ease;">
            <div class="agy-we-card-thumb" data-we-id="${escapeHtml(it.id)}" data-we-prev="${escapeHtml(it.previewFile || '')}" style="height: 124px; width: 100%; position: relative; background: #141418 ${prevUrl ? `url('${prevUrl}') center/cover no-repeat` : ''};">
              <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(10,10,14,0.78) 100%);"></div>
              <span style="position: absolute; top: 7px; left: 7px; font-size: 10px; font-weight: 700; letter-spacing: 0.3px; padding: 2px 7px; border-radius: 9999px; background: ${badgeBg}; color: ${badgeColor}; border: 1px solid rgba(255,255,255,0.16); backdrop-filter: none;">${badgeText}</span>
              <div class="agy-we-check-slot" style="position: absolute; top: 7px; right: 7px;">${isSel ? CHECK_SVG : ''}</div>
            </div>
            <div style="padding: 9px 11px; font-size: 12.5px; font-weight: 500; color: #f4f4f5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(it.title)}">${escapeHtml(it.title)}</div>
          </div>
        `;
      }).join('');

      weGrid.querySelectorAll('.agy-we-card').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.weId;
          const item = weAllItems.find(x => x.id === id);
          if (!item) return;
          applyTheme({ liveWp: item, wpEnabled: true });
          updateWeOffButton(item);
          if (wpToggle) wpToggle.checked = true;
          renderWeCards(weSearch ? weSearch.value : '');
        });
      });

      if (IS_CODEX) {
        if (window.__AGY_WE_CARD_OBSERVER__) {
          try { window.__AGY_WE_CARD_OBSERVER__.disconnect(); } catch (e) {}
        }
        const loadThumb = (el) => {
          const id = el.dataset.weId;
          const prevFile = el.dataset.wePrev;
          if (!id || !prevFile || el.dataset.weLoaded === '1') return;
          el.dataset.weLoaded = '1';
          resolveCodexMediaUrl(id, prevFile, (dataUrl) => {
            if (!dataUrl || !el.isConnected) return;
            el.style.background = `#141418 url('${dataUrl}') center/cover no-repeat`;
          });
        };
        if (typeof IntersectionObserver !== 'undefined') {
          const obs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                obs.unobserve(entry.target);
                loadThumb(entry.target);
              }
            });
          }, { root: weGrid.parentElement || null, rootMargin: '180px' });
          window.__AGY_WE_CARD_OBSERVER__ = obs;
          weGrid.querySelectorAll('.agy-we-card-thumb').forEach(el => {
            if (el.dataset.wePrev && (!codexCache || !codexCache[`${el.dataset.weId}|${el.dataset.wePrev}`])) {
              obs.observe(el);
            }
          });
        } else {
          weGrid.querySelectorAll('.agy-we-card-thumb').forEach(loadThumb);
        }
      }
      renderWeInspector();
    }

    if (weOffBtn) {
      weOffBtn.addEventListener('click', () => {
        applyTheme({ liveWp: null });
        updateWeOffButton(null);
        renderWeCards(weSearch ? weSearch.value : '');
      });
    }
    if (weSearch) {
      weSearch.addEventListener('input', () => renderWeCards(weSearch.value));
    }

    const mediaBase = window.__AGY_MEDIA_BASE__ || '';
    function loadWeList(force = false) {
      if (!mediaBase || !weGrid) {
        if (weStatus) weStatus.textContent = '请重启主题守护进程以启用本地 Wallpaper Engine 媒体服务。';
        return;
      }
      if (weStatus) weStatus.textContent = '正在扫描 Wallpaper Engine 壁纸目录...';
      agyFetchJson(`/api/we/list?${force ? 'refresh=1&' : ''}_t=${Date.now()}`)
        .then(data => {
          weAllItems = Array.isArray(data.items) ? data.items : [];
          updateCatPillCounts();
          if (weStatus) {
            weStatus.textContent = weAllItems.length
              ? `已就绪 ${weAllItems.length} 款创意工坊壁纸`
              : (data.workshopDir ? '创意工坊目录中未找到可用壁纸。' : '未检测到 Wallpaper Engine 创意工坊目录。');
          }
          renderWeCards(weSearch ? weSearch.value : '');
        })
        .catch(() => {
          if (weStatus) weStatus.textContent = '无法连接本地 Wallpaper Engine 媒体服务。';
        });
    }
    if (weRefreshBtn) {
      weRefreshBtn.addEventListener('click', () => loadWeList(true));
    }
    loadWeList(false);

    container.querySelectorAll('.agy-preset-card').forEach(card => {
      card.addEventListener('click', () => {
        const name = card.dataset.name;
        applyTheme({ themeName: name, bubbleName: name, customWp: '', liveWp: null });
        updateWeOffButton(null);
        renderWeCards(weSearch ? weSearch.value : '');

        container.querySelectorAll('.agy-preset-card').forEach(c => {
          const isSel = c.dataset.name === name;
          c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          const slot = c.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });

        container.querySelectorAll('.agy-bubble-card').forEach(b => {
          const isSel = b.dataset.name === name;
          b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
          const slot = b.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });

        updateInputPreviews(name);
      });
    });

    container.querySelectorAll('.agy-bubble-card').forEach(card => {
      card.addEventListener('click', () => {
        const name = card.dataset.name;
        applyTheme({ bubbleName: name });

        container.querySelectorAll('.agy-bubble-card').forEach(b => {
          const isSel = b.dataset.name === name;
          b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
          const slot = b.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });

        updateInputPreviews(name);
      });
    });

    container.querySelectorAll('.agy-input-card').forEach(card => {
      card.addEventListener('click', () => {
        const styleKey = card.dataset.style;
        applyTheme({ inputStyle: styleKey });

        container.querySelectorAll('.agy-input-card').forEach(c => {
          const isSel = c.dataset.style === styleKey;
          c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          c.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
          const slot = c.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });
      });
    });
  }

  function injectMainSidebarButton() {
    if (document.getElementById('agy-custom-theme-sidebar-btn')) return;

    if (IS_CODEX) {
      const menubar = document.querySelector('[role="menubar"]');
      if (!menubar) return;
      const btn = document.createElement('button');
      btn.id = 'agy-custom-theme-sidebar-btn';
      btn.type = 'button';
      btn.className = 'no-drag rounded-md border border-transparent px-2.5 py-1 text-base font-normal leading-none outline-none text-tertiary hover:text-primary cursor-pointer select-none';
      btn.style.cssText = 'display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:#fbbf24;background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.28);margin-left:4px;';
      btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg><span>自定义主题</span>`;
      menubar.appendChild(btn);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
      });
      return;
    }

    const splitLeft = document.querySelector('[data-testid="sidebar-split"]')?.firstElementChild;
    const candidates = [splitLeft, ...Array.from(document.querySelectorAll('.bg-sidebar'))].filter(Boolean);
    let anchorEl = null;
    for (const root of candidates) {
      anchorEl = root.querySelector('a[href="/customizations"]');
      if (anchorEl) break;
      const spans = Array.from(root.querySelectorAll('span'));
      anchorEl = spans.find(s => ['Customizations', 'Plugins', '插件', '自定义', '定制'].includes(s.textContent?.trim())) || null;
      if (anchorEl) break;
    }
    if (!anchorEl) return;

    let row = anchorEl.closest('a, button, div[role="button"], .group\\/headerbtn') || anchorEl.parentElement;
    const navContainer = row?.closest?.('[data-testid="sidebar-navigation-items"]');
    if (navContainer) {
      while (row?.parentElement && row.parentElement !== navContainer) {
        row = row.parentElement;
      }
    } else {
      while (row?.parentElement && row.parentElement !== document.body && row.parentElement !== document.documentElement) {
        const parentStyle = window.getComputedStyle?.(row.parentElement);
        const isHorizFlex = parentStyle && /^(inline-)?flex$/.test(parentStyle.display) && /^row(-reverse)?$/.test(parentStyle.flexDirection);
        if (!isHorizFlex) break;
        row = row.parentElement;
      }
    }
    if (!row || !row.parentNode) return;

    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-sidebar-btn';
    btn.type = 'button';
    btn.className = 'w-full flex items-center gap-2.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer select-none';
    btn.style.cssText = 'text-align: left;';
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">自定义主题</span>
    `;

    row.parentNode.insertBefore(btn, row.nextSibling);

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
    });
  }

  function injectSettingsModalButton() {
    const modal = document.querySelector('.settings-modal-container');
    if (!modal || document.getElementById('agy-custom-theme-settings-btn')) return;

    const headers = Array.from(modal.querySelectorAll('h2, h3'));
    const appearanceHeader = headers.find(h => ['Appearance', '外观'].includes(h.textContent?.trim()));
    if (!appearanceHeader) return;

    let targetContainer = appearanceHeader.parentElement;
    while (targetContainer && !targetContainer.className.includes('justify-between') && targetContainer !== modal) {
      targetContainer = targetContainer.parentElement;
    }

    if (!targetContainer || !targetContainer.parentNode) return;

    Array.from(targetContainer.parentNode.children).forEach(child => {
      if (child.id === 'agy-custom-theme-settings-btn') child.remove();
    });

    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-settings-btn';
    btn.type = 'button';
    btn.className = 'select-none rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer text-white';
    btn.style.cssText = 'background: linear-gradient(135deg, #e08e55 0%, #b45309 100%); border: 1px solid rgba(251, 191, 36, 0.4); box-shadow: 0 2px 10px rgba(224, 142, 85, 0.3); margin-top: 8px; margin-bottom: 8px; display: inline-flex; align-items: center; gap: 6px;';
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span>打开自定义主题工作室</span>
    `;

    targetContainer.parentNode.insertBefore(btn, targetContainer.nextSibling);

    btn.addEventListener('click', () => {
      window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
    });
  }

  function hookSidebarScroll() {
    if (!window.__AGY_SCROLL_AC__) return;
    const scrollers = document.querySelectorAll('.agy-shell .bg-sidebar .overflow-y-auto');
    scrollers.forEach(sc => {
      if (sc.dataset.agyScrollBound) return;
      sc.dataset.agyScrollBound = '1';
      const sync = () => sc.classList.toggle('agy-scrolled', sc.scrollTop > 2);
      sync();
      sc.addEventListener('scroll', sync, { passive: true, signal: window.__AGY_SCROLL_AC__.signal });
    });
    // Fast capture-phase scroll + live typing listeners handle ALL panes at native VSync (6ms @ 165Hz)!
    if (!window.__AGY_CAPTURE_SCROLL_BOUND__) {
      window.__AGY_CAPTURE_SCROLL_BOUND__ = true;
      const onFastEvent = (ev) => {
        const t = ev && ev.target;
        if (t && t.closest && t.closest('#agy-custom-theme-modal-backdrop, .settings-modal-container')) return;
        scheduleAutoContrastUpdate(false, true);
      };
      document.addEventListener('scroll', onFastEvent, { capture: true, passive: true, signal: window.__AGY_SCROLL_AC__.signal });
      document.addEventListener('input', onFastEvent, { capture: true, passive: true, signal: window.__AGY_SCROLL_AC__.signal });
    }
  }

  function syncShellMetrics() {
    const shell = ensureCodexShell() || document.querySelector('.agy-shell');
    if (!shell) return;
    const split = shell.querySelector('[data-testid="sidebar-split"]');
    const sidebarPane = IS_CODEX ? shell.querySelector('aside.app-shell-left-panel') : (split ? split.firstElementChild : null);
    const titleBar = IS_CODEX ? shell.querySelector('div.h-toolbar-sm') : shell.querySelector('[class*="@container/titlebar"]');
    const sw = sidebarPane ? Math.round(sidebarPane.getBoundingClientRect().width) : 0;
    const shellRect = shell.getBoundingClientRect();
    const hdrBottom = titleBar ? Math.round(titleBar.getBoundingClientRect().bottom - shellRect.top) : 35;
    shell.style.setProperty('--agy-sidebar-w', sw + 'px');
    shell.style.setProperty('--agy-hdr-h', hdrBottom + 'px');

    const hasHoleAttr = document.body.getAttribute('data-has-browser-hole') === 'true';
    const holeEl = hasHoleAttr ? shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])') : null;
    if (holeEl) {
      if (window.__AGY_SHELL_RO__ && window.__AGY_HOLE_EL__ !== holeEl) {
        try { window.__AGY_SHELL_RO__.observe(holeEl); } catch (e) {}
        window.__AGY_HOLE_EL__ = holeEl;
      }
      const hRect = holeEl.getBoundingClientRect();
      if (hRect.width > 1 && hRect.height > 1) {
        const l = Math.max(0, Math.round(hRect.left - shellRect.left));
        const t = Math.max(0, Math.round(hRect.top - shellRect.top));
        const r = Math.max(l, Math.round(hRect.right - shellRect.left));
        const b = Math.max(t, Math.round(hRect.bottom - shellRect.top));
        shell.style.setProperty(
          '--agy-hole-clip',
          `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`
        );
        shell.dataset.agyHoleActive = '1';
        delete shell.dataset.agySideGlass;
        return;
      }
    }
    window.__AGY_HOLE_EL__ = null;
    delete shell.dataset.agyHoleActive;
    shell.style.removeProperty('--agy-hole-clip');

    const sideBody = shell.querySelector('[data-side-panel-body="true"]');
    if (sideBody) {
      if (window.__AGY_SHELL_RO__ && window.__AGY_SIDE_EL__ !== sideBody) {
        try { window.__AGY_SHELL_RO__.observe(sideBody); } catch (e) {}
        window.__AGY_SIDE_EL__ = sideBody;
      }
      const sRect = sideBody.getBoundingClientRect();
      const hasContent = sideBody.children.length > 0;
      if (hasContent && sRect.width > 24 && sRect.height > 24 && sRect.left < shellRect.right - 8 && sRect.right > shellRect.left + 8) {
        const sl = Math.max(sw, Math.round(sRect.left - shellRect.left));
        const st = Math.max(hdrBottom, Math.round(sRect.top - shellRect.top));
        const sr = Math.min(Math.round(shellRect.width), Math.max(sl, Math.round(sRect.right - shellRect.left)));
        const sb = Math.min(Math.round(shellRect.height), Math.max(st, Math.round(sRect.bottom - shellRect.top)));
        if (sr - sl > 20 && sb - st > 20) {
          shell.style.setProperty('--agy-side-l', sl + 'px');
          shell.style.setProperty('--agy-side-t', st + 'px');
          shell.style.setProperty('--agy-side-r', sr + 'px');
          shell.style.setProperty('--agy-side-b', sb + 'px');
          shell.dataset.agySideGlass = '1';
          return;
        }
      }
    }
    delete shell.dataset.agySideGlass;
  }

  function hookShellMetrics() {
    const shell = document.querySelector('.agy-shell');
    if (!shell) return;
    let needsMeasure = false;
    if (!shell.dataset.agyTboMounted) {
      shell.dataset.agyTboMounted = '1';
      scheduleTitleBarSync();
      needsMeasure = true;
    }
    if (!window.__AGY_SHELL_RO__ && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncShellMetrics);
      ro.observe(shell);
      const sidebarPane = IS_CODEX ? shell.querySelector('aside.app-shell-left-panel') : shell.querySelector('[data-testid="sidebar-split"]')?.firstElementChild;
      if (sidebarPane) ro.observe(sidebarPane);
      window.__AGY_SHELL_RO__ = ro;
      needsMeasure = true;
    }
    const hasHoleAttr = document.body.getAttribute('data-has-browser-hole') === 'true';
    const holeEl = hasHoleAttr ? shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])') : null;
    const sideBody = shell.querySelector('[data-side-panel-body="true"]');
    const sideCount = sideBody ? sideBody.children.length : 0;
    if (window.__AGY_HOLE_EL__ !== holeEl || window.__AGY_SIDE_EL__ !== sideBody || window.__AGY_SIDE_COUNT__ !== sideCount) {
      window.__AGY_SIDE_COUNT__ = sideCount;
      needsMeasure = true;
    }
    if (needsMeasure) {
      syncShellMetrics();
      scheduleAutoContrastUpdate(true);
    }
  }

  function tick() {
    if (window.__AGY_SESSION_DISABLED__) return;
    ensureCodexShell();
    injectMainSidebarButton();
    injectSettingsModalButton();
    hookSidebarScroll();
    hookShellMetrics();
    const st = getState();
    if (st.wpEnabled && st.liveWp && st.liveWp.id && !document.getElementById('agy-live-wp-layer')) {
      applyTheme();
    }
    if (st.autoContrast) {
      scheduleAutoContrastUpdate(false);
    }
  }

  function scheduleTick() {
    if (window.__AGY_SESSION_DISABLED__) return;
    // Fast-path on first .agy-shell mount (or missing live wallpaper layer): skip 420ms debounce!
    const fastShell = ensureCodexShell() || document.querySelector('.agy-shell');
    if (fastShell) {
      let needsFastMount = !fastShell.dataset.agyTboMounted;
      if (!needsFastMount && !document.getElementById('agy-live-wp-layer')) {
        const st = getState();
        if (st.wpEnabled && st.liveWp && st.liveWp.id && st.liveWp.relFile && buildMediaUrl(st.liveWp.id, st.liveWp.relFile)) {
          needsFastMount = true;
        }
      }
      if (needsFastMount) {
        if (window.__AGY_TICK_TIMER__) {
          clearTimeout(window.__AGY_TICK_TIMER__);
          window.__AGY_TICK_TIMER__ = 0;
        }
        if (!window.__AGY_FAST_MOUNT_PENDING__) {
          window.__AGY_FAST_MOUNT_PENDING__ = true;
          queueMicrotask(() => {
            window.__AGY_FAST_MOUNT_PENDING__ = false;
            tick();
          });
        }
        return;
      }
    }
    if (window.__AGY_TICK_TIMER__) return;
    window.__AGY_TICK_TIMER__ = setTimeout(() => {
      window.__AGY_TICK_TIMER__ = 0;
      tick();
    }, IS_CODEX ? 480 : 420);
  }

  clearTitleBarTimers();
  window.__AGY_FAST_MOUNT_PENDING__ = false;
  if (window.__AGY_TICK_RAF__) {
    cancelAnimationFrame(window.__AGY_TICK_RAF__);
    window.__AGY_TICK_RAF__ = 0;
  }
  if (window.__AGY_TICK_TIMER__) {
    clearTimeout(window.__AGY_TICK_TIMER__);
    window.__AGY_TICK_TIMER__ = 0;
  }
  if (window.__AGY_SHELL_RO__) {
    try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
    window.__AGY_SHELL_RO__ = null;
  }
  if (window.__AGY_CONTRAST_TIMER__) {
    clearInterval(window.__AGY_CONTRAST_TIMER__);
    window.__AGY_CONTRAST_TIMER__ = 0;
  }
  if (window.__AGY_CONTRAST_VIDEO_RAF__) {
    cancelAnimationFrame(window.__AGY_CONTRAST_VIDEO_RAF__);
    window.__AGY_CONTRAST_VIDEO_RAF__ = 0;
  }
  if (window.__AGY_CONTRAST_MO__) {
    try { window.__AGY_CONTRAST_MO__.disconnect(); } catch (e) {}
    window.__AGY_CONTRAST_MO__ = null;
  }
  if (window.__AGY_CONTRAST_RAF__) {
    cancelAnimationFrame(window.__AGY_CONTRAST_RAF__);
    window.__AGY_CONTRAST_RAF__ = 0;
  }
  if (window.__AGY_CONTRAST_MO_TIMER__) {
    clearTimeout(window.__AGY_CONTRAST_MO_TIMER__);
    window.__AGY_CONTRAST_MO_TIMER__ = 0;
  }
  window.__AGY_CAPTURE_SCROLL_BOUND__ = false;

  // Lightweight 5 FPS (200ms) timer — zero idle rAF / zero localStorage churn when static or WebGL wallpaper is active!
  window.__AGY_CONTRAST_TIMER__ = setInterval(() => {
    if (window.__AGY_SESSION_DISABLED__ || document.hidden) return;
    const vid = document.getElementById('agy-live-wp-video');
    if (!vid || vid.videoWidth <= 0 || vid.paused) return;
    const st = getState();
    if (!st.autoContrast || !st.wpEnabled) return;
    scheduleAutoContrastUpdate(true, false);
  }, 200);

  // Coalesced Streaming-Text / Typing Observer (60ms debounce prevents O(N^2) per-token layout storms!)
  if (typeof MutationObserver !== 'undefined') {
    window.__AGY_CONTRAST_MO__ = new MutationObserver((muts) => {
      if (window.__AGY_SESSION_DISABLED__) return;
      const st = getState();
      if (!st.autoContrast) return;
      for (let i = 0; i < muts.length; i++) {
        const tgt = muts[i].target;
        const el = tgt && tgt.nodeType === 1 ? tgt : (tgt && tgt.parentElement);
        if (el && el.closest && el.closest('#agy-custom-theme-modal-backdrop, .settings-modal-container')) continue;
        if (!window.__AGY_CONTRAST_MO_TIMER__) {
          window.__AGY_CONTRAST_MO_TIMER__ = setTimeout(() => {
            window.__AGY_CONTRAST_MO_TIMER__ = 0;
            if (!window.__AGY_SESSION_DISABLED__) scheduleAutoContrastUpdate(false, true);
          }, 60);
        }
        return;
      }
    });
    window.__AGY_CONTRAST_MO__.observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }
  if (window.__AGY_SCROLL_AC__) {
    try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
  }
  window.__AGY_SCROLL_AC__ = new AbortController();
  window.addEventListener('storage', () => invalidateStateCache(), { signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && String(e.key).toLowerCase() === 't') {
      e.preventDefault();
      const bd = document.getElementById('agy-custom-theme-modal-backdrop');
      if (bd && bd.style.display !== 'none') bd.style.display = 'none';
      else window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
    }
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('load', () => scheduleTitleBarSync(), { signal: window.__AGY_SCROLL_AC__.signal });
  function syncVideoPlaybackState() {
    const st = getState();
    const shouldPause = document.hidden || (st.livePauseBlur && !document.hasFocus());
    if (window.__AGY_SCENE_ENGINE__) {
      if (shouldPause) window.__AGY_SCENE_ENGINE__.pause();
      else window.__AGY_SCENE_ENGINE__.resume();
    }
    const vid = document.getElementById('agy-live-wp-video');
    if (!vid) return;
    const videoRevealed = vid.readyState >= 2 && vid.videoWidth > 0 && vid.style.opacity !== '0';
    if (shouldPause && videoRevealed && !vid.paused) {
      try { vid.pause(); } catch (e) {}
    } else if (!shouldPause && vid.paused) {
      const p = vid.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }
  window.addEventListener('focus', () => {
    syncTitleBarOverlay();
    syncVideoPlaybackState();
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('blur', () => {
    syncVideoPlaybackState();
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('visibilitychange', () => {
    syncVideoPlaybackState();
    if (!document.hidden) syncTitleBarOverlay();
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  document.querySelectorAll('[data-agy-scroll-bound]').forEach(el => delete el.dataset.agyScrollBound);
  document.querySelectorAll('[data-agy-contrast-scroll-bound]').forEach(el => delete el.dataset.agyContrastScrollBound);
  document.querySelectorAll('[data-agy-tbo-mounted]').forEach(el => delete el.dataset.agyTboMounted);
  const staleBackdrop = document.getElementById('agy-custom-theme-modal-backdrop');
  const wasModalOpen = Boolean(staleBackdrop && staleBackdrop.style.display !== 'none');
  if (staleBackdrop) staleBackdrop.remove();
  const staleSidebarBtn = document.getElementById('agy-custom-theme-sidebar-btn');
  if (staleSidebarBtn) staleSidebarBtn.remove();
  const staleSettingsBtn = document.getElementById('agy-custom-theme-settings-btn');
  if (staleSettingsBtn) staleSettingsBtn.remove();

  window.__AGY_HOLE_EL__ = null;
  if (window.__AGY_MODAL_OBSERVER__) {
    window.__AGY_MODAL_OBSERVER__.disconnect();
  }
  window.__AGY_MODAL_OBSERVER__ = new MutationObserver(scheduleTick);
  window.__AGY_MODAL_OBSERVER__.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-has-browser-hole', 'data-browser-hole']
  });
  tick();
  if (wasModalOpen) {
    openCustomThemeModal();
  }

  return 'Antigravity Custom Theme Engine Ready!';
})();
