/* PlayForge Client-Side Physics Engine + 3:4 (900x1200) Xiaohongshu Poster Renderer */
(function () {
  "use strict";

  // --- Safe localStorage helpers (incognito / restricted storage fallback) ---
  function safeStorageGet(key, fallback = null) {
    try {
      const val = window.localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
      try { window.dispatchEvent(new CustomEvent("playforge:storage", { detail: { key } })); } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  // --- Zero-Dependency Web Audio Retro Tactile Synth ---
  const SOUND_STORAGE_KEY = "pf_sound_muted";
  const SoundFX = (() => {
    let ctx = null;
    let muted = safeStorageGet(SOUND_STORAGE_KEY) === "1";

    function ensureContext() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        if (!ctx) ctx = new AudioCtx();
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      } catch (_) {
        return null;
      }
    }

    function playTone(opts) {
      const ac = ensureContext();
      if (!ac) return;
      try {
        const now = ac.currentTime + (opts.delay || 0);
        const dur = Math.max(0.02, opts.duration || 0.08);
        const peak = opts.gain || 0.08;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = opts.type || "triangle";
        osc.frequency.setValueAtTime(opts.freq || 440, now);
        if (opts.endFreq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.01, dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {
        // Silent fallback when audio is blocked or unsupported
      }
    }

    function playNoiseBurst(opts) {
      const ac = ensureContext();
      if (!ac || typeof ac.createBuffer !== "function" || typeof ac.createBiquadFilter !== "function") return;
      try {
        const dur = Math.max(0.025, opts.duration || 0.075);
        const now = ac.currentTime + (opts.delay || 0);
        const sampleCount = Math.max(1, Math.floor(ac.sampleRate * dur));
        const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount * 0.35);
        }
        const src = ac.createBufferSource();
        src.buffer = buffer;

        const filter = ac.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(opts.freq || 2200, now);
        if (opts.endFreq) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(120, opts.endFreq), now + dur);
        }
        filter.Q.setValueAtTime(opts.q || 1.6, now);

        const gain = ac.createGain();
        const peak = opts.gain || 0.085;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        src.start(now);
        src.stop(now + dur + 0.02);
      } catch (_) {
        // Silent fallback when Web Audio noise nodes are unsupported
      }
    }

    return {
      isMuted() {
        return muted;
      },
      setMuted(nextMuted) {
        muted = Boolean(nextMuted);
        safeStorageSet(SOUND_STORAGE_KEY, muted ? "1" : "0");
      },
      toggle() {
        this.setMuted(!muted);
        if (!muted) this.playChoice();
        return muted;
      },
      playSteer(dir) {
        playTone({
          type: "triangle",
          freq: dir < 0 ? 310 : 370,
          endFreq: dir < 0 ? 270 : 410,
          duration: 0.045,
          gain: 0.055
        });
      },
      playMilestone() {
        playTone({ type: "triangle", freq: 659.25, duration: 0.08, gain: 0.08, delay: 0 });
        playTone({ type: "triangle", freq: 880.0, duration: 0.13, gain: 0.085, delay: 0.085 });
      },
      playCrash() {
        playTone({ type: "sawtooth", freq: 340, endFreq: 110, duration: 0.26, gain: 0.075, delay: 0 });
        playTone({ type: "triangle", freq: 160, endFreq: 68, duration: 0.18, gain: 0.07, delay: 0.16 });
      },
      playChoice() {
        playTone({ type: "sine", freq: 520, endFreq: 640, duration: 0.055, gain: 0.065 });
      },
      playReveal() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          playTone({ type: "triangle", freq: n, duration: 0.22, gain: 0.07, delay: idx * 0.065 });
        });
      },
      playShutter() {
        playTone({ type: "square", freq: 1200, endFreq: 320, duration: 0.032, gain: 0.05, delay: 0 });
        playTone({ type: "triangle", freq: 1650, endFreq: 480, duration: 0.04, gain: 0.06, delay: 0.045 });
      },
      playDrawStart() {
        playTone({ type: "sine", freq: 580, endFreq: 660, duration: 0.04, gain: 0.045 });
      },
      playInvalid() {
        playTone({ type: "triangle", freq: 260, endFreq: 180, duration: 0.09, gain: 0.06, delay: 0 });
        playTone({ type: "triangle", freq: 190, endFreq: 130, duration: 0.11, gain: 0.055, delay: 0.08 });
      },
      playPencilScratch() {
        playNoiseBurst({ freq: 2550, endFreq: 1900, q: 1.85, duration: 0.072, gain: 0.085 });
      },
      playErase() {
        playNoiseBurst({ freq: 1050, endFreq: 640, q: 1.15, duration: 0.09, gain: 0.075 });
      },
      playCoffeePourPulse(fillRatio) {
        const clamped = Math.max(0, Math.min(1, Number(fillRatio) || 0));
        const baseFreq = 290 + clamped * 440;
        playNoiseBurst({
          freq: 920 + clamped * 1280,
          endFreq: 1080 + clamped * 1360,
          q: 2.1,
          duration: 0.075,
          gain: 0.042
        });
        playTone({
          type: "sine",
          freq: baseFreq,
          endFreq: baseFreq * 1.12,
          duration: 0.068,
          gain: 0.036
        });
      },
      playBlindTick(sec) {
        const freq = sec >= 3 ? 740 : (sec === 2 ? 620 : 540);
        playTone({
          type: "sine",
          freq: freq,
          endFreq: freq * 0.94,
          duration: 0.055,
          gain: 0.05
        });
      },
      playCakeSlice() {
        playNoiseBurst({ freq: 3200, endFreq: 1400, q: 1.5, duration: 0.085, gain: 0.095 });
        playTone({ type: "triangle", freq: 880, endFreq: 1320, duration: 0.09, gain: 0.075, delay: 0.03 });
        playTone({ type: "sine", freq: 1174.66, duration: 0.11, gain: 0.055, delay: 0.07 });
      },
      playHueHit(combo) {
        const step = Math.max(0, Math.min(20, Math.floor(Number(combo) || 1) - 1));
        const baseFreq = Math.min(1320, 440 * Math.pow(1.06, step));
        playTone({ type: "triangle", freq: baseFreq, endFreq: baseFreq * 1.16, duration: 0.07, gain: 0.07, delay: 0 });
        playTone({ type: "sine", freq: baseFreq * 1.5, duration: 0.085, gain: 0.045, delay: 0.035 });
      }
    };
  })();

  function syncSoundToggleButton() {
    const btn = document.getElementById("btnSoundToggle");
    if (!btn) return;
    const isMuted = SoundFX.isMuted();
    btn.textContent = isMuted ? "🔇 静音" : "🔊 音效开";
    btn.setAttribute("aria-pressed", isMuted ? "false" : "true");
    try { window.dispatchEvent(new CustomEvent("playforge:sound", { detail: { muted: isMuted } })); } catch (_) {}
  }

  // --- Shared 3:4 (900x1200) Viral Result Poster Generator + Preview Modal ---
  let posterModalEl = null;
  let posterPreviewImgEl = null;
  let posterDownloadBtnEl = null;
  let posterSaveStatusEl = null;
  let posterPreviewUrl = null;
  let posterActiveCanvas = null;
  let posterActiveFilename = "playforge-result.png";
  let posterReturnFocusEl = null;

  function setPosterSaveStatus(text, tone) {
    const el = posterSaveStatusEl || document.getElementById("posterSaveStatus");
    if (!el) return;
    el.classList.remove("is-ok", "is-cancel", "is-err");
    if (!text) {
      el.textContent = "";
      el.hidden = true;
      return;
    }
    el.textContent = text;
    if (tone) el.classList.add("is-" + tone);
    el.hidden = false;
  }

  function revokePosterPreviewUrl() {
    if (posterPreviewUrl) {
      try {
        URL.revokeObjectURL(posterPreviewUrl);
      } catch (_) {
        // Ignore revoke errors in restricted environments
      }
      posterPreviewUrl = null;
    }
  }

  async function triggerCanvasPngDownload(canvasEl, filename) {
    if (!canvasEl) return { status: "error" };
    const safeName = filename || "playforge-result.png";
    const triggerAnchor = (href, shouldRevoke) => {
      const a = document.createElement("a");
      a.href = href;
      a.download = safeName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (shouldRevoke) {
        window.setTimeout(() => {
          try {
            URL.revokeObjectURL(href);
          } catch (_) {
            // Ignore revoke errors
          }
        }, 1200);
      }
    };

    const canvasToPngBlob = () =>
      new Promise((resolve) => {
        if (typeof canvasEl.toBlob === "function") {
          try {
            canvasEl.toBlob((blob) => resolve(blob || null), "image/png");
            return;
          } catch (_) {}
        }
        resolve(null);
      });

    if (typeof canvasEl.toBlob === "function" && typeof window !== "undefined" && typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: safeName,
          types: [
            {
              description: "PNG 图片",
              accept: { "image/png": [".png"] }
            }
          ]
        });
        const blob = await canvasToPngBlob();
        if (!blob) {
          throw new Error("PNG encode returned empty blob");
        }
        const writable = await handle.createWritable();
        try {
          await writable.write(blob);
          await writable.close();
        } catch (writeErr) {
          if (writable && typeof writable.abort === "function") {
            try {
              await writable.abort();
            } catch (_) {}
          }
          throw writeErr;
        }
        const savedName = (handle && handle.name) || safeName;
        setPosterSaveStatus("已保存到本地：" + savedName, "ok");
        return { status: "saved", method: "picker", name: savedName };
      } catch (err) {
        if (err && err.name === "AbortError") {
          setPosterSaveStatus("已取消保存", "cancel");
          return { status: "cancelled", method: "picker", name: safeName };
        }
        // Gracefully fall back to browser download for non-cancel picker errors
      }
    }

    if (typeof canvasEl.toBlob === "function" && window.URL && typeof URL.createObjectURL === "function") {
      const blob = await canvasToPngBlob();
      if (blob) {
        const url = URL.createObjectURL(blob);
        triggerAnchor(url, true);
        setPosterSaveStatus("已触发浏览器下载：" + safeName, "ok");
        return { status: "saved", method: "download", name: safeName };
      }
    }

    triggerAnchor(canvasEl.toDataURL("image/png"), false);
    setPosterSaveStatus("已触发浏览器下载：" + safeName, "ok");
    return { status: "saved", method: "dataurl", name: safeName };
  }

  function closePosterModal() {
    if (!posterModalEl || posterModalEl.hidden) return;
    posterModalEl.hidden = true;
    setPosterSaveStatus("", "");
    if (posterPreviewImgEl) {
      posterPreviewImgEl.removeAttribute("src");
    }
    revokePosterPreviewUrl();
    posterActiveCanvas = null;
    const returnEl = posterReturnFocusEl;
    posterReturnFocusEl = null;
    if (returnEl && returnEl.isConnected && typeof returnEl.focus === "function") {
      try {
        returnEl.focus();
      } catch (_) {}
    }
  }

  function ensurePosterModal() {
    if (posterModalEl) return posterModalEl;

    const modal = document.createElement("div");
    modal.id = "posterModal";
    modal.className = "poster-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "posterModalTitle");
    modal.hidden = true;

    const sheet = document.createElement("div");
    sheet.className = "poster-sheet";

    const header = document.createElement("div");
    header.className = "poster-header";

    const title = document.createElement("h3");
    title.id = "posterModalTitle";
    title.className = "poster-title";
    title.textContent = "3:4 成绩海报预览";

    const closeTopBtn = document.createElement("button");
    closeTopBtn.id = "btnPosterClose";
    closeTopBtn.type = "button";
    closeTopBtn.className = "poster-close-btn";
    closeTopBtn.setAttribute("aria-label", "关闭海报预览");
    closeTopBtn.textContent = "✕";
    closeTopBtn.addEventListener("click", closePosterModal);

    header.appendChild(title);
    header.appendChild(closeTopBtn);

    const previewWrap = document.createElement("div");
    previewWrap.className = "poster-preview-wrap";

    const img = document.createElement("img");
    img.id = "posterPreviewImg";
    img.className = "poster-preview-img";
    img.alt = "PlayForge 3:4 成绩海报预览";
    previewWrap.appendChild(img);

    const hint = document.createElement("p");
    hint.className = "poster-hint";
    hint.textContent = "📱 手机 / 微信端可长按图片保存到相册";

    const actions = document.createElement("div");
    actions.className = "poster-actions";

    const dlBtn = document.createElement("button");
    dlBtn.id = "btnPosterDownload";
    dlBtn.type = "button";
    dlBtn.className = "btn btn-primary";
    dlBtn.textContent = "⬇️ 保存 PNG 海报";
    dlBtn.addEventListener("click", () => {
      triggerCanvasPngDownload(posterActiveCanvas, posterActiveFilename);
    });

    const closeBtn = document.createElement("button");
    closeBtn.id = "btnPosterDone";
    closeBtn.type = "button";
    closeBtn.className = "btn";
    closeBtn.textContent = "关闭";
    closeBtn.addEventListener("click", closePosterModal);

    actions.appendChild(dlBtn);
    actions.appendChild(closeBtn);

    const saveStatus = document.createElement("p");
    saveStatus.id = "posterSaveStatus";
    saveStatus.className = "poster-save-status";
    saveStatus.setAttribute("aria-live", "polite");
    saveStatus.hidden = true;

    sheet.appendChild(header);
    sheet.appendChild(previewWrap);
    sheet.appendChild(hint);
    sheet.appendChild(actions);
    sheet.appendChild(saveStatus);
    modal.appendChild(sheet);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePosterModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && posterModalEl && !posterModalEl.hidden) {
        e.preventDefault();
        closePosterModal();
      }
    });

    document.body.appendChild(modal);
    posterModalEl = modal;
    posterPreviewImgEl = img;
    posterDownloadBtnEl = dlBtn;
    posterSaveStatusEl = saveStatus;
    return modal;
  }

  function downloadPosterPng(spec) {
    SoundFX.playShutter();
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 1200;
    const ctx = c.getContext("2d");

    // Warm editorial paper background
    ctx.fillStyle = "#FAF7F0";
    ctx.fillRect(0, 0, 900, 1200);

    // Decorative top stripe & frame
    ctx.fillStyle = "#D9483B";
    ctx.fillRect(0, 0, 900, 22);
    ctx.strokeStyle = "#E5D9C3";
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 60, 816, 1080);

    // Header badge
    ctx.fillStyle = "#1C2029";
    ctx.font = "bold 34px -apple-system, PingFang SC, sans-serif";
    ctx.fillText("PLAYFORGE · 实测成绩单", 88, 145, 560);

    ctx.fillStyle = "#6B7280";
    ctx.font = "26px -apple-system, PingFang SC, sans-serif";
    ctx.fillText(spec.gameTitle || "创意小游戏", 88, 195, 560);

    // Tier Stamp Circle
    ctx.beginPath();
    ctx.arc(740, 170, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#FDECEB";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#D9483B";
    ctx.stroke();
    ctx.fillStyle = "#D9483B";
    ctx.font = "bold 56px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(spec.tier || "A", 740, 190);
    ctx.textAlign = "left";

    // Hero Score Card
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(88, 260, 724, 340);
    ctx.strokeStyle = "#E8DFCE";
    ctx.lineWidth = 3;
    ctx.strokeRect(88, 260, 724, 340);

    ctx.fillStyle = "#D9483B";
    ctx.font = "bold 92px ui-monospace, Menlo, sans-serif";
    ctx.fillText(spec.bigMetric || "0", 128, 395, 644);

    ctx.fillStyle = "#1C2029";
    ctx.font = "bold 46px -apple-system, PingFang SC, sans-serif";
    ctx.fillText(spec.rankTitle || "神秘挑战者", 128, 485, 644);

    ctx.fillStyle = "#167F5C";
    ctx.font = "bold 28px -apple-system, PingFang SC, sans-serif";
    ctx.fillText(spec.subMetric || "", 128, 550, 644);

    // Quote block (word-wrap)
    ctx.fillStyle = "#F3ECE0";
    ctx.fillRect(88, 650, 724, 240);
    ctx.fillStyle = "#1C2029";
    ctx.font = "32px -apple-system, PingFang SC, sans-serif";
    const quote = "“" + (spec.quote || "") + "”";
    let y = 720;
    let line = "";
    for (const ch of quote) {
      if (ctx.measureText(line + ch).width > 640) {
        ctx.fillText(line, 128, y);
        line = ch;
        y += 50;
      } else {
        line += ch;
      }
    }
    if (line) ctx.fillText(line, 128, y);

    // Footer CTA
    ctx.fillStyle = "#6B7280";
    ctx.font = "26px -apple-system, PingFang SC, sans-serif";
    ctx.fillText("纯前端离线小游戏 · 来评论区晒晒你能超越我的成绩吗？", 88, 1065, 724);

    openPosterModalWithCanvas(c, (spec.filename || "playforge-result") + ".png", "3:4 成绩海报预览");
  }

  function openPosterModalWithCanvas(c, filename, modalTitle) {
    const modal = ensurePosterModal();
    setPosterSaveStatus("", "");
    if (document.activeElement && document.activeElement !== document.body && !modal.contains(document.activeElement)) {
      posterReturnFocusEl = document.activeElement;
    } else {
      posterReturnFocusEl = null;
    }
    const titleEl = document.getElementById("posterModalTitle");
    if (titleEl && modalTitle) {
      titleEl.textContent = modalTitle;
    }
    revokePosterPreviewUrl();
    posterActiveCanvas = c;
    posterActiveFilename = filename || "playforge-result.png";

    const showWithDataUrl = () => {
      if (posterPreviewImgEl) {
        posterPreviewImgEl.src = c.toDataURL("image/png");
      }
    };

    if (typeof c.toBlob === "function" && window.URL && typeof URL.createObjectURL === "function") {
      c.toBlob((blob) => {
        if (!blob) {
          showWithDataUrl();
          return;
        }
        if (posterActiveCanvas !== c || modal.hidden) return;
        revokePosterPreviewUrl();
        posterPreviewUrl = URL.createObjectURL(blob);
        if (posterPreviewImgEl) {
          posterPreviewImgEl.src = posterPreviewUrl;
        }
      }, "image/png");
    } else {
      showWithDataUrl();
    }

    modal.hidden = false;
    if (posterDownloadBtnEl) {
      posterDownloadBtnEl.focus();
    }
  }

  // --- GAME 1: Pelican Ride Physics ---
  const PELICAN_W = 880;
  const PELICAN_H = 400;
  const canvas = document.getElementById("pelicanCanvas");
  const ctx = canvas.getContext("2d");

  function syncPelicanCanvasDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(PELICAN_W * dpr);
    const targetH = Math.round(PELICAN_H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const P = {
    running: false,
    rafId: 0,
    angle: 0,
    angVel: 0,
    dist: 0,
    best: parseInt(safeStorageGet("pf_pelican_best", "0") || "0", 10) || 0,
    wind: 0,
    wheelPhase: 0,
    steer: 0,
    lastTs: 0,
    lastMilestone: 0,
    lastSpec: null
  };

  const steerState = {
    keyLeft: false,
    keyRight: false,
    touchLeft: false,
    touchRight: false
  };

  function syncSteer() {
    const left = steerState.keyLeft || steerState.touchLeft ? 1 : 0;
    const right = steerState.keyRight || steerState.touchRight ? 1 : 0;
    P.steer = right - left;
    const leftBtnEl = document.getElementById("btnTiltLeft");
    const rightBtnEl = document.getElementById("btnTiltRight");
    if (leftBtnEl) leftBtnEl.classList.toggle("is-pressed", Boolean(left));
    if (rightBtnEl) rightBtnEl.classList.toggle("is-pressed", Boolean(right));
  }

  function resetSteer() {
    steerState.keyLeft = false;
    steerState.keyRight = false;
    steerState.touchLeft = false;
    steerState.touchRight = false;
    P.steer = 0;
    const leftBtnEl = document.getElementById("btnTiltLeft");
    const rightBtnEl = document.getElementById("btnTiltRight");
    if (leftBtnEl) leftBtnEl.classList.remove("is-pressed");
    if (rightBtnEl) rightBtnEl.classList.remove("is-pressed");
  }

  function stopPelican() {
    P.running = false;
    if (P.rafId) {
      cancelAnimationFrame(P.rafId);
      P.rafId = 0;
    }
    resetSteer();
  }

  function getPelicanRank(d) {
    if (d >= 260) return { tier: "S", title: "秋名山车神鹈鹕", quote: "侧风在你面前只是发型吹风机，牛顿连夜给你点了个赞。" };
    if (d >= 140) return { tier: "A", title: "稳如老狗特技鸟", quote: "单轮压弯稳得一批，建议直接报名环法自行车赛。" };
    if (d >= 60) return { tier: "B", title: "摇摇晃晃通勤鹅", quote: "虽然车把抖成了帕金森，但至少坚持到了小区门口。" };
    return { tier: "C", title: "刚出门就翻车鹅", quote: "自行车没事，主要是鹈鹕的自尊心摔得有点碎。" };
  }

  function drawPelicanScene() {
    syncPelicanCanvasDpr();
    const W = PELICAN_W, H = PELICAN_H;
    ctx.clearRect(0, 0, W, H);
    // Warm sky & ground
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#F3ECE0";
    ctx.fillRect(0, 315, W, 85);
    ctx.strokeStyle = "#D8CEBC";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 315); ctx.lineTo(W, 315); ctx.stroke();

    // Moving road dashes
    ctx.fillStyle = "#D8CEBC";
    const off = (P.dist * 16) % 80;
    for (let x = -off; x < W; x += 80) {
      ctx.fillRect(x, 345, 36, 5);
    }

    // Wind indicator
    ctx.fillStyle = Math.abs(P.wind) > 0.3 ? "#D9483B" : "#167F5C";
    ctx.font = "bold 18px -apple-system, sans-serif";
    const windDir = P.wind > 0.05 ? "侧风向右 →→" : (P.wind < -0.05 ? "←← 侧风向左" : "微风平稳");
    ctx.fillText(windDir, 26, 36);

    // Balance bar
    ctx.fillStyle = "#EDE6D8";
    ctx.fillRect(W - 220, 20, 190, 16);
    const norm = Math.max(-1, Math.min(1, P.angle / 0.85));
    ctx.fillStyle = Math.abs(norm) > 0.65 ? "#D9483B" : "#167F5C";
    ctx.fillRect(W - 125 + norm * 85 - 6, 16, 12, 24);

    // Draw Bicycle + Pelican pivoted at rear contact point
    ctx.save();
    ctx.translate(W / 2, 315);
    ctx.rotate(P.angle);

    // Wheels
    function wheel(wx, wy) {
      ctx.beginPath(); ctx.arc(wx, wy, 28, 0, Math.PI * 2);
      ctx.strokeStyle = "#1C2029"; ctx.lineWidth = 5; ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = P.wheelPhase + (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * 26, wy + Math.sin(a) * 26);
        ctx.lineWidth = 2; ctx.stroke();
      }
    }
    wheel(-48, -28);
    wheel(48, -28);

    // Bike frame
    ctx.strokeStyle = "#D9483B";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-48, -28); ctx.lineTo(-5, -62); ctx.lineTo(40, -62); ctx.lineTo(48, -28);
    ctx.moveTo(-5, -62); ctx.lineTo(-10, -82);
    ctx.moveTo(40, -62); ctx.lineTo(44, -84); ctx.lineTo(30, -88);
    ctx.stroke();

    // Cute Geometric Pelican
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#1C2029";
    ctx.lineWidth = 3.5;
    // Body
    ctx.beginPath(); ctx.ellipse(-4, -108, 30, 22, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Neck & head
    ctx.beginPath(); ctx.arc(14, -148, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Big golden beak pouch
    ctx.fillStyle = "#F5A623";
    ctx.beginPath(); ctx.moveTo(26, -152); ctx.lineTo(74, -144); ctx.quadraticCurveTo(54, -118, 24, -138); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Eye
    ctx.fillStyle = "#1C2029";
    ctx.beginPath(); ctx.arc(18, -151, 3.2, 0, Math.PI * 2); ctx.fill();
    // Wing holding handlebar
    ctx.strokeStyle = "#1C2029";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, -106); ctx.lineTo(34, -86); ctx.stroke();

    ctx.restore();
  }

  function stepPelican(ts) {
    if (!P.running) return;
    let dt = 1 / 60;
    if (P.lastTs && ts > P.lastTs) {
      dt = Math.max(0.001, Math.min(0.05, (ts - P.lastTs) / 1000));
    }
    P.lastTs = ts;
    P.dist += dt * 18;
    P.wheelPhase += dt * 9;
    P.wind = Math.sin(P.dist * 0.045) * 0.52 + Math.cos(P.dist * 0.11) * 0.25;
    const gravityTorque = Math.sin(P.angle) * 2.2;
    const userTorque = P.steer * 2.6;
    P.angVel += (gravityTorque + P.wind + userTorque) * dt;
    P.angVel *= Math.pow(0.96, dt * 60);
    P.angle += P.angVel * dt;

    document.getElementById("pelicanHud").textContent = "距离：" + Math.floor(P.dist) + " m · 最高：" + Math.max(P.best, Math.floor(P.dist)) + " m";
    const milestone = Math.floor(P.dist / 50);
    if (milestone > P.lastMilestone) {
      P.lastMilestone = milestone;
      SoundFX.playMilestone();
    }
    drawPelicanScene();

    if (Math.abs(P.angle) > 0.85) {
      stopPelican();
      SoundFX.playCrash();
      const finalDist = Math.floor(P.dist);
      if (finalDist > P.best) {
        P.best = finalDist;
        safeStorageSet("pf_pelican_best", String(P.best));
      }
      const rk = getPelicanRank(finalDist);
      P.lastSpec = {
        gameTitle: "🚲 鹈鹕平衡大挑战（Pelican Ride）",
        tier: rk.tier,
        bigMetric: finalDist + " 米",
        rankTitle: rk.title,
        subMetric: "个人最高纪录：" + P.best + " 米",
        quote: rk.quote,
        filename: "pelican-ride-" + finalDist + "m"
      };
      const rb = document.getElementById("pelicanResult");
      rb.hidden = false;
      rb.innerHTML = '<span class="rank-tag">' + rk.tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' + rk.title + '（' + finalDist + ' 米）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + rk.quote + '</p>';
      document.getElementById("btnPosterPelican").hidden = false;
      return;
    }
    P.rafId = requestAnimationFrame(stepPelican);
  }

  function startPelican() {
    stopPelican();
    P.running = true;
    P.angle = (Math.random() - 0.5) * 0.14;
    P.angVel = 0;
    P.dist = 0;
    P.steer = 0;
    P.lastMilestone = 0;
    P.lastTs = 0;
    document.getElementById("pelicanResult").hidden = true;
    document.getElementById("btnPosterPelican").hidden = true;
    P.rafId = requestAnimationFrame(stepPelican);
  }

  // --- GAME 2: 60s Office Chaos ---
  const OFFICE_EVENTS = [
    {
      q: "周五 18:55，老板在群里 @所有人：“大家留 5 分钟对齐一个紧急大方向。”",
      hint: "你的地铁还有 8 分钟发车。",
      a: { txt: "立刻打开笔记本坐前排狂记笔记", ds: -18, dm: -15, dc: +18 },
      b: { txt: "耳机静音外放“信号不好”先冲进地铁", ds: +14, dm: +22, dc: -5 }
    },
    {
      q: "甲方把方案改到第 9 版后深情地说：“还是最初第 1 版最有感觉。”",
      hint: "你电脑里恰好还留着 v1_final_真的终版。",
      a: { txt: "微笑发回第 1 版并报价加收加急费", ds: +12, dm: +10, dc: +20 },
      b: { txt: "连夜再做一版融合第 1 和第 9 版精髓", ds: -22, dm: -12, dc: +6 }
    },
    {
      q: "部门团建定在周六早 7 点爬 15 公里野山，“不强制但全员接龙”。",
      hint: "接龙名单已经有 14 个人了。",
      a: { txt: "精准回复“周末回老家照顾二姨的猫”", ds: +16, dm: +20, dc: +4 },
      b: { txt: "咬牙报名顺便在山顶给老板拍大片", ds: -15, dm: -10, dc: +12 }
    },
    {
      q: "同事想把一个烫手山芋跨部门需求甩给你：“你最专业，顺手帮我搞一下呗？”",
      hint: "这个需求没有任何绩效归属。",
      a: { txt: "发邮件抄送双方主管请排期确认优先级", ds: +15, dm: +12, dc: +8 },
      b: { txt: "不好意思拒绝，默默加班到凌晨 1 点", ds: -25, dm: -18, dc: -4 }
    },
    {
      q: "午休时发现隔壁工位居然在用 AI 10 分钟干完了你一天的活。",
      hint: "命运的分岔口出现了。",
      a: { txt: "请他喝杯瑞幸火速拜师，自己也搭自动化", ds: +18, dm: +24, dc: +18 },
      b: { txt: "坚持纯手工精雕细琢体现工匠精神", ds: -12, dm: -16, dc: -6 }
    },
    {
      q: "年底绩效面谈，老板画了一个 3 年后上市财务自由的大饼。",
      hint: "你瞥了一眼今年的调薪预算表。",
      a: { txt: "礼貌点头，转身打开 OfferForge 测跳槽身价", ds: +16, dm: +15, dc: +22 },
      b: { txt: "热泪盈眶表忠心，明年主动认领双倍 KPI", ds: -20, dm: -15, dc: +4 }
    }
  ];

  const O = { idx: 0, sanity: 60, slack: 50, save: 50, lastSpec: null };

  function clamp(v) { return Math.max(0, Math.min(100, v)); }

  function renderOffice() {
    document.getElementById("stSanity").textContent = String(O.sanity);
    document.getElementById("stSlack").textContent = String(O.slack);
    document.getElementById("stSave").textContent = String(O.save);

    if (O.idx >= OFFICE_EVENTS.length) {
      document.getElementById("officeStage").hidden = true;
      document.getElementById("officeStepTag").textContent = "测试完成";
      const score = Math.round(0.4 * O.sanity + 0.3 * O.slack + 0.3 * O.save);
      let title = "倔强存活普通碳基牛马", tier = "B", quote = "靠冰美式续命，靠周五盼头撑完一整周。";
      if (O.sanity <= 15) { title = "随时掀桌发疯文学大师"; tier = "S"; quote = "已读乱回是你的保护色，老板的饼你一口没咽。"; }
      else if (O.slack >= 75 && O.save >= 50) { title = "带薪摸鱼太极宗师"; tier = "S"; quote = "工位上看似敲得飞起，实则精准卡点下班零内耗。"; }
      else if (O.save >= 75) { title = "搞钱机器铁血打工人"; tier = "A"; quote = "情绪可以不要，但绩效奖金一分不能少。"; }
      else if (O.sanity >= 70) { title = "职场防PUA禅修大师"; tier = "A"; quote = "左耳进右耳出，情绪稳定到让周会失去意义。"; }

      let prevBestScore = -1;
      try {
        const rawOfficeBest = safeStorageGet("pf_office_best", "");
        if (rawOfficeBest) {
          const parsedOfficeBest = JSON.parse(rawOfficeBest);
          if (parsedOfficeBest && Number.isFinite(Number(parsedOfficeBest.score))) {
            prevBestScore = Number(parsedOfficeBest.score);
          }
        }
      } catch (_) {}
      if (score > prevBestScore) {
        safeStorageSet("pf_office_best", JSON.stringify({ score, tier, title }));
      }

      O.lastSpec = {
        gameTitle: "💼 60 秒打工人生存测试",
        tier,
        bigMetric: score + " 分",
        rankTitle: title,
        subMetric: "理智 " + O.sanity + " · 摸鱼 " + O.slack + " · 存款 " + O.save,
        quote,
        filename: "office-chaos-" + score
      };
      const rb = document.getElementById("officeResult");
      rb.hidden = false;
      rb.innerHTML = '<span class="rank-tag">' + tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' + title + '（综合 ' + score + ' 分）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + quote + '</p>';
      document.getElementById("btnPosterOffice").hidden = false;
      return;
    }

    const ev = OFFICE_EVENTS[O.idx];
    document.getElementById("officeStage").hidden = false;
    document.getElementById("officeResult").hidden = true;
    document.getElementById("btnPosterOffice").hidden = true;
    document.getElementById("officeStepTag").textContent = "第 " + (O.idx + 1) + " / " + OFFICE_EVENTS.length + " 关";
    document.getElementById("officePrompt").textContent = ev.q;
    document.getElementById("officeHint").textContent = ev.hint;
    const box = document.getElementById("officeChoices");
    box.innerHTML = "";
    [ev.a, ev.b].forEach(ch => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.textContent = ch.txt;
      btn.addEventListener("click", () => {
        O.sanity = clamp(O.sanity + ch.ds);
        O.slack = clamp(O.slack + ch.dm);
        O.save = clamp(O.save + ch.dc);
        O.idx += 1;
        if (O.idx >= OFFICE_EVENTS.length) {
          SoundFX.playReveal();
        } else {
          SoundFX.playChoice();
        }
        renderOffice();
      });
      box.appendChild(btn);
    });
  }

  // --- GAME 3: Perfect Circle Challenge ---
  const CIRCLE_W = 880;
  const CIRCLE_H = 440;
  const CIRCLE_CX = CIRCLE_W / 2;
  const CIRCLE_CY = CIRCLE_H / 2;
  const CIRCLE_GUIDE_R = 148;

  const circleCanvas = document.getElementById("circleCanvas");
  const cCtx = circleCanvas ? circleCanvas.getContext("2d") : null;

  const parsedCircleBest = parseFloat(safeStorageGet("pf_circle_best", "0") || "0");
  const C = {
    drawing: false,
    pointerId: null,
    points: [],
    unwrappedAngle: 0,
    minAngle: 0,
    maxAngle: 0,
    totalSweep: 0,
    liveScore: null,
    finalScore: null,
    idealRadius: 0,
    best: Number.isFinite(parsedCircleBest) && parsedCircleBest > 0 ? Math.min(99.9, parsedCircleBest) : 0,
    lastSpec: null
  };

  function syncCircleCanvasDpr() {
    if (!circleCanvas || !cCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(CIRCLE_W * dpr);
    const targetH = Math.round(CIRCLE_H * dpr);
    if (circleCanvas.width !== targetW || circleCanvas.height !== targetH) {
      circleCanvas.width = targetW;
      circleCanvas.height = targetH;
    }
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateCircleHud(currentScore) {
    const hud = document.getElementById("circleHud");
    if (!hud) return;
    const curText = typeof currentScore === "number" && Number.isFinite(currentScore)
      ? currentScore.toFixed(1) + "%"
      : "--%";
    hud.textContent = "圆度：" + curText + " · 最高：" + C.best.toFixed(1) + "%";
  }

  function getCircleRank(score) {
    if (score >= 95.0) {
      return {
        tier: "S",
        title: "人形圆规转世",
        quote: "手稳得像装了工业陀螺仪，达芬奇看完都想管你叫声师父。"
      };
    }
    if (score >= 88.0) {
      return {
        tier: "A",
        title: "几何课代表本尊",
        quote: "圆润得像刚出锅的糯米糍，只差一丢丢就能气死圆规厂家。"
      };
    }
    if (score >= 75.0) {
      return {
        tier: "B",
        title: "灵魂画手土豆侠",
        quote: "远远看是个圆，走近看像被生活压扁的鸡蛋，但很有艺术感。"
      };
    }
    return {
      tier: "C",
      title: "抽象派毕加索传人",
      quote: "这已经不是圆不圆的问题了，建议直接装裱送进现代艺术馆。"
    };
  }

  function circleSegmentColor(relDev) {
    if (relDev <= 0.065) return "#167F5C"; // Emerald jade
    if (relDev <= 0.145) return "#C47A0A"; // Warm gold
    return "#D9483B"; // Coral red
  }

  function computeMeanRadius(pts) {
    if (!pts.length) return 0;
    let sum = 0;
    for (let i = 0; i < pts.length; i++) sum += pts[i].r;
    return sum / pts.length;
  }

  function estimateLiveRoundness(pts) {
    if (pts.length < 6) return null;
    const meanR = computeMeanRadius(pts);
    if (meanR < 20) return null;
    let sqSum = 0;
    for (let i = 0; i < pts.length; i++) {
      const rel = (pts[i].r - meanR) / meanR;
      sqSum += rel * rel;
    }
    const rms = Math.sqrt(sqSum / pts.length);
    const raw = 100 * Math.max(0, 1 - rms * 2.15);
    return Math.round(Math.max(0, Math.min(99.9, raw)) * 10) / 10;
  }

  function evaluateCircleStroke() {
    const pts = C.points;
    if (pts.length < 16) {
      return {
        valid: false,
        reason: "笔画太短啦，还没起笔就收工了？围绕红点大胆画满一整圈试试！"
      };
    }

    let minR = Infinity;
    let sumR = 0;
    for (let i = 0; i < pts.length; i++) {
      const r = pts[i].r;
      if (r < minR) minR = r;
      sumR += r;
    }
    const meanR = sumR / pts.length;

    if (minR < 22) {
      return {
        valid: false,
        reason: "哎呀穿过圆心了！这是在画太极还是在扎红点？绕着圆心外围画一圈吧。"
      };
    }
    if (meanR < 40) {
      return {
        valid: false,
        reason: "画得太迷你啦，拿放大镜都看不清！画大一点，绕着虚线引导环附近画更顺手。"
      };
    }

    const angularSpan = C.maxAngle - C.minAngle;
    const coveredDeg = Math.min(360, Math.round((angularSpan / (Math.PI * 2)) * 360));
    if (angularSpan < Math.PI * 1.65) {
      return {
        valid: false,
        reason: "还没画完一整圈呢（仅覆盖 " + coveredDeg + "°）！请一笔尽量闭合回到起点附近。"
      };
    }

    let sqSum = 0;
    for (let i = 0; i < pts.length; i++) {
      const rel = (pts[i].r - meanR) / meanR;
      sqSum += rel * rel;
    }
    const rmsDev = Math.sqrt(sqSum / pts.length);
    const uniformityScore = 100 * Math.max(0, 1 - rmsDev * 2.15);

    const first = pts[0];
    const last = pts[pts.length - 1];
    const endGapNorm = Math.hypot(last.x - first.x, last.y - first.y) / meanR;
    const coverageRatio = Math.min(1, angularSpan / (Math.PI * 2));
    const coverageDeficit = Math.max(0, 1 - coverageRatio);
    const overSweep = Math.max(0, (C.totalSweep - Math.PI * 2.35) / (Math.PI * 2));

    const closurePenalty =
      Math.min(18, endGapNorm * 8.5) +
      Math.min(20, coverageDeficit * 45) +
      Math.min(15, overSweep * 12);

    const rawScore = Math.max(0, Math.min(99.9, uniformityScore - closurePenalty));
    const score = Math.round(rawScore * 10) / 10;
    const closurePct = Math.max(0, Math.min(100, Math.round((coverageRatio - Math.min(0.4, endGapNorm * 0.18)) * 100)));

    return {
      valid: true,
      score,
      meanR,
      closurePct
    };
  }

  function drawCircleScene() {
    if (!circleCanvas || !cCtx) return;
    syncCircleCanvasDpr();
    const W = CIRCLE_W;
    const H = CIRCLE_H;

    // Warm editorial paper backdrop
    cCtx.clearRect(0, 0, W, H);
    cCtx.fillStyle = "#FFFDF8";
    cCtx.fillRect(0, 0, W, H);

    // Subtle drafting crosshair
    cCtx.save();
    cCtx.strokeStyle = "#EFE7D8";
    cCtx.lineWidth = 1.5;
    cCtx.beginPath();
    cCtx.moveTo(CIRCLE_CX - 210, CIRCLE_CY);
    cCtx.lineTo(CIRCLE_CX + 210, CIRCLE_CY);
    cCtx.moveTo(CIRCLE_CX, CIRCLE_CY - 185);
    cCtx.lineTo(CIRCLE_CX, CIRCLE_CY + 185);
    cCtx.stroke();

    // Lightweight dashed guide ring
    cCtx.setLineDash([7, 7]);
    cCtx.strokeStyle = "#DFD3BE";
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.arc(CIRCLE_CX, CIRCLE_CY, CIRCLE_GUIDE_R, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.setLineDash([]);

    // Ideal reference circle after a valid stroke
    if (!C.drawing && C.idealRadius > 0) {
      cCtx.setLineDash([5, 5]);
      cCtx.strokeStyle = "rgba(22, 127, 92, 0.45)";
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.arc(CIRCLE_CX, CIRCLE_CY, C.idealRadius, 0, Math.PI * 2);
      cCtx.stroke();
      cCtx.setLineDash([]);
    }
    cCtx.restore();

    // Center anchor dot
    cCtx.beginPath();
    cCtx.arc(CIRCLE_CX, CIRCLE_CY, 13, 0, Math.PI * 2);
    cCtx.fillStyle = "#FDECEB";
    cCtx.fill();
    cCtx.beginPath();
    cCtx.arc(CIRCLE_CX, CIRCLE_CY, 5.5, 0, Math.PI * 2);
    cCtx.fillStyle = "#D9483B";
    cCtx.fill();

    // Draw user stroke with deviation-based segmented colors
    const pts = C.points;
    if (pts.length > 1) {
      const refR = C.drawing ? (pts[0].r || computeMeanRadius(pts)) : (C.idealRadius || computeMeanRadius(pts));
      const safeRefR = Math.max(1, refR);
      cCtx.lineCap = "round";
      cCtx.lineJoin = "round";
      cCtx.lineWidth = 6;
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const avgR = (p0.r + p1.r) * 0.5;
        const relDev = Math.abs(avgR - safeRefR) / safeRefR;
        cCtx.strokeStyle = circleSegmentColor(relDev);
        cCtx.beginPath();
        cCtx.moveTo(p0.x, p0.y);
        cCtx.lineTo(p1.x, p1.y);
        cCtx.stroke();
      }

      // Start marker
      cCtx.beginPath();
      cCtx.arc(pts[0].x, pts[0].y, 5, 0, Math.PI * 2);
      cCtx.fillStyle = "#1C2029";
      cCtx.fill();
    }

    // Center live/final readout or idle prompt
    cCtx.save();
    cCtx.textAlign = "center";
    if (pts.length === 0) {
      cCtx.fillStyle = "#6B7280";
      cCtx.font = "600 18px -apple-system, PingFang SC, sans-serif";
      cCtx.fillText("按住画布，围绕红点一笔画圆", CIRCLE_CX, CIRCLE_CY + 44);
    } else {
      const shownScore = C.drawing ? C.liveScore : C.finalScore;
      if (typeof shownScore === "number" && Number.isFinite(shownScore)) {
        cCtx.fillStyle = shownScore >= 95 ? "#167F5C" : (shownScore >= 80 ? "#C47A0A" : "#D9483B");
        cCtx.font = "bold 40px ui-monospace, Menlo, sans-serif";
        cCtx.fillText(shownScore.toFixed(1) + "%", CIRCLE_CX, CIRCLE_CY - 22);
      }
    }
    cCtx.restore();
  }

  function getCircleLogicalPoint(e) {
    const rect = circleCanvas.getBoundingClientRect();
    const w = rect.width || CIRCLE_W;
    const h = rect.height || CIRCLE_H;
    const x = ((e.clientX - rect.left) / w) * CIRCLE_W;
    const y = ((e.clientY - rect.top) / h) * CIRCLE_H;
    const dx = x - CIRCLE_CX;
    const dy = y - CIRCLE_CY;
    return {
      x,
      y,
      r: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx)
    };
  }

  function resetCircleCanvas() {
    C.drawing = false;
    C.pointerId = null;
    C.points = [];
    C.unwrappedAngle = 0;
    C.minAngle = 0;
    C.maxAngle = 0;
    C.totalSweep = 0;
    C.liveScore = null;
    C.finalScore = null;
    C.idealRadius = 0;
    C.lastSpec = null;
    const resEl = document.getElementById("circleResult");
    const posterBtn = document.getElementById("btnPosterCircle");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;
    updateCircleHud(null);
    drawCircleScene();
  }

  function cancelCircleDrawIfActive() {
    if (!C.drawing) return;
    C.drawing = false;
    C.pointerId = null;
    C.points = [];
    C.totalSweep = 0;
    C.liveScore = null;
    updateCircleHud(null);
    drawCircleScene();
  }

  function finalizeCircleStroke() {
    if (!C.drawing) return;
    C.drawing = false;
    C.pointerId = null;

    const evalRes = evaluateCircleStroke();
    const resEl = document.getElementById("circleResult");
    const posterBtn = document.getElementById("btnPosterCircle");

    if (!evalRes.valid) {
      C.finalScore = null;
      C.idealRadius = 0;
      C.lastSpec = null;
      SoundFX.playInvalid();
      updateCircleHud(null);
      if (resEl) {
        resEl.hidden = false;
        resEl.innerHTML = '<span class="rank-tag">无效笔画</span> <strong style="font-size:17px;margin-left:6px">再试一笔！</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + evalRes.reason + "</p>";
      }
      if (posterBtn) posterBtn.hidden = true;
      drawCircleScene();
      return;
    }

    C.finalScore = evalRes.score;
    C.idealRadius = evalRes.meanR;
    const isNewBest = evalRes.score > C.best;
    if (isNewBest) {
      C.best = evalRes.score;
      safeStorageSet("pf_circle_best", C.best.toFixed(1));
    }

    const rk = getCircleRank(evalRes.score);
    if (rk.tier === "S" || rk.tier === "A" || isNewBest) {
      SoundFX.playReveal();
    } else {
      SoundFX.playMilestone();
    }

    const scoreText = evalRes.score.toFixed(1);
    C.lastSpec = {
      gameTitle: "⭕ 完美画圆大挑战（Perfect Circle）",
      tier: rk.tier,
      bigMetric: scoreText + "%",
      rankTitle: rk.title,
      subMetric: "个人最高纪录：" + C.best.toFixed(1) + "% · 闭合度 " + evalRes.closurePct + "%",
      quote: rk.quote,
      filename: "perfect-circle-" + scoreText
    };

    updateCircleHud(evalRes.score);
    if (resEl) {
      resEl.hidden = false;
      const badgeExtra = isNewBest ? " · 🎉 新纪录" : "";
      resEl.innerHTML = '<span class="rank-tag">' + rk.tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' + rk.title + "（" + scoreText + "%" + badgeExtra + '）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + rk.quote + "</p>";
    }
    if (posterBtn) posterBtn.hidden = false;
    drawCircleScene();
  }

  // --- MODULE 4: Inkline Town — Isometric Hand-Drawn Miniature & 4K Wallpaper Studio ---
  const INK_W = 880;
  const INK_H = 520;
  const INK_GRID = 7;
  const INK_STATE_KEY = "pf_inktown_state";
  const INK_PRO_KEY = "pf_inktown_pro";
  const INK_PRO_SALT = "PF_INKTOWN_4K_2026";

  const INK_TILES = [
    { id: "bookshop", name: "书屋", icon: "📚" },
    { id: "cafe", name: "咖啡馆", icon: "☕" },
    { id: "cottage", name: "手账小屋", icon: "🏡" },
    { id: "clocktower", name: "钟楼", icon: "🕰" },
    { id: "lighthouse", name: "灯塔", icon: "🗼" },
    { id: "bridge", name: "拱形石桥", icon: "🌉" },
    { id: "ginkgo", name: "银杏树", icon: "🍂" },
    { id: "pine", name: "古松", icon: "🌲" },
    { id: "lake", name: "静谧湖池", icon: "💧" },
    { id: "boat", name: "水巷小舟", icon: "🛶" },
    { id: "teahouse", name: "临水茶亭", icon: "🍵" },
    { id: "greenhouse", name: "玻璃花房", icon: "🌿" },
    { id: "windmill", name: "坡顶风车", icon: "🌾" },
    { id: "plaza", name: "石板广场", icon: "⛲" },
    { id: "lamp", name: "复古街灯", icon: "🏮" },
    { id: "archway", name: "镇口牌坊", icon: "⛩" }
  ];

  const INK_TILE_MAP = {};
  INK_TILES.forEach((t) => { INK_TILE_MAP[t.id] = t; });

  const INK_MOODS = {
    dawn: {
      label: "晨雾",
      skyTop: "#E7EEF2",
      skyBottom: "#F9F5EC",
      boardTop: "#EFECE3",
      boardSideL: "#D8D4C9",
      boardSideR: "#C8C3B8",
      gridLine: "rgba(44, 56, 70, 0.16)",
      ink: "#232B35",
      hatch: "rgba(35, 43, 53, 0.17)",
      water: "#9CC0CE",
      waterDeep: "#7AA4B6",
      foliageTint: 0,
      windowLit: false,
      snowOverlay: false,
      mistBand: "rgba(255, 255, 255, 0.32)",
      stampInk: "#232B35",
      stampBg: "rgba(250, 247, 240, 0.88)"
    },
    afternoon: {
      label: "午后",
      skyTop: "#FAF7F0",
      skyBottom: "#F2E9D8",
      boardTop: "#F5EEE0",
      boardSideL: "#DFD3BE",
      boardSideR: "#CFC1AA",
      gridLine: "rgba(56, 44, 30, 0.15)",
      ink: "#1C2029",
      hatch: "rgba(28, 32, 41, 0.16)",
      water: "#7BB8C4",
      waterDeep: "#5B9BA8",
      foliageTint: 0,
      windowLit: false,
      snowOverlay: false,
      mistBand: null,
      stampInk: "#1C2029",
      stampBg: "rgba(255, 253, 248, 0.88)"
    },
    sunset: {
      label: "落日",
      skyTop: "#F2C09B",
      skyBottom: "#FBE5C8",
      boardTop: "#F1DEC6",
      boardSideL: "#D4B395",
      boardSideR: "#BE987B",
      gridLine: "rgba(92, 46, 36, 0.17)",
      ink: "#2C1D24",
      hatch: "rgba(74, 34, 46, 0.2)",
      water: "#C98D87",
      waterDeep: "#9D666E",
      foliageTint: 1,
      windowLit: true,
      snowOverlay: false,
      mistBand: "rgba(255, 214, 165, 0.22)",
      stampInk: "#2C1D24",
      stampBg: "rgba(255, 244, 232, 0.88)"
    },
    snow: {
      label: "雪夜",
      skyTop: "#1B2438",
      skyBottom: "#2F3E5C",
      boardTop: "#DCE5F2",
      boardSideL: "#A5B5CD",
      boardSideR: "#8798B4",
      gridLine: "rgba(27, 36, 56, 0.18)",
      ink: "#182133",
      hatch: "rgba(24, 33, 51, 0.22)",
      water: "#4C6A8C",
      waterDeep: "#36506E",
      foliageTint: 2,
      windowLit: true,
      snowOverlay: true,
      mistBand: "rgba(186, 212, 245, 0.12)",
      stampInk: "#F3F6FB",
      stampBg: "rgba(24, 33, 51, 0.78)"
    }
  };

  const INK_STYLES = {
    classic: {
      label: "素雅手绘",
      pro: false,
      wallLight: "#FFFDF7",
      wallShade: "#E8DFCE",
      roofMain: "#D96B52",
      roofShade: "#B84E3A",
      roofAlt: "#5B8E7D",
      wood: "#A47551",
      accent: "#C47A0A",
      stone: "#D8D0C2",
      gableMode: "classic"
    },
    jiangnan: {
      label: "江南水乡",
      pro: true,
      wallLight: "#FBF9F4",
      wallShade: "#E4E2DC",
      roofMain: "#3A4652",
      roofShade: "#26303A",
      roofAlt: "#4C5E6B",
      wood: "#7A543E",
      accent: "#C84B31",
      stone: "#CFD4D8",
      gableMode: "jiangnan"
    },
    kyoto: {
      label: "京都町屋",
      pro: true,
      wallLight: "#E8D3B3",
      wallShade: "#CBB089",
      roofMain: "#2E3545",
      roofShade: "#1E2430",
      roofAlt: "#485266",
      wood: "#6B4226",
      accent: "#D14334",
      stone: "#CFC6B8",
      gableMode: "kyoto"
    },
    europe: {
      label: "欧洲古镇",
      pro: true,
      wallLight: "#F6E4C8",
      wallShade: "#DEC4A1",
      roofMain: "#8F403D",
      roofShade: "#6E2E2B",
      roofAlt: "#4C6078",
      wood: "#78533B",
      accent: "#C98B27",
      stone: "#D9CFC3",
      gableMode: "europe"
    }
  };

  const INK_RATIOS = {
    "3:4": { label: "小红书 3:4", w1080: 1080, h1080: 1440, w4k: 2160, h4k: 2880 },
    "9:16": { label: "手机锁屏 9:16", w1080: 1080, h1080: 1920, w4k: 2160, h4k: 3840 },
    "16:9": { label: "桌面 16:9", w1080: 1920, h1080: 1080, w4k: 3840, h4k: 2160 }
  };

  function inkHash(seed) {
    let x = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function makeSeededRng(seedStr) {
    let h = 2166136261 >>> 0;
    const str = String(seedStr || "playforge");
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getLocalDateString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function computeInkProCheck(body) {
    let h = 2166136261 >>> 0;
    const input = body + ":" + INK_PRO_SALT;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const chars = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let out = "";
    let v = h >>> 0;
    for (let i = 0; i < 4; i++) {
      out += chars[v % chars.length];
      v = Math.floor(v / chars.length) ^ ((h >>> (i * 5)) & 0x1f);
    }
    return out;
  }

  function verifyInkProCode(rawCode) {
    const clean = String(rawCode || "").trim().toUpperCase();
    const m = /^PF4K-([A-Z0-9]{4})-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(clean);
    if (!m) return { ok: false, normalized: clean };
    const body = m[1] + "-" + m[2];
    const expected = computeInkProCheck(body);
    return { ok: m[3] === expected, normalized: clean };
  }

  let inkPaperGrainCanvas = null;
  function getPaperGrainCanvas() {
    if (inkPaperGrainCanvas) return inkPaperGrainCanvas;
    const pc = document.createElement("canvas");
    pc.width = 256;
    pc.height = 256;
    const pctx = pc.getContext("2d");
    if (!pctx) return pc;
    for (let i = 0; i < 1800; i++) {
      const x = inkHash(i * 13 + 7) * 256;
      const y = inkHash(i * 29 + 11) * 256;
      const alpha = 0.018 + inkHash(i * 43 + 3) * 0.032;
      pctx.fillStyle = i % 2 === 0 ? "rgba(80, 62, 42, " + alpha.toFixed(3) + ")" : "rgba(255, 252, 245, " + alpha.toFixed(3) + ")";
      pctx.fillRect(x, y, 1.5, 1.5);
    }
    pctx.strokeStyle = "rgba(110, 92, 70, 0.028)";
    pctx.lineWidth = 0.8;
    for (let i = 0; i < 48; i++) {
      const y = inkHash(i * 71 + 5) * 256;
      pctx.beginPath();
      pctx.moveTo(0, y);
      pctx.lineTo(256, y + (inkHash(i * 89) - 0.5) * 6);
      pctx.stroke();
    }
    inkPaperGrainCanvas = pc;
    return pc;
  }

  function inkLine(tCtx, x1, y1, x2, y2, seed, opts) {
    const jitter = opts && opts.jitter != null ? opts.jitter : 1.1;
    const lw = opts && opts.lineWidth != null ? opts.lineWidth : 1.5;
    const stroke = opts && opts.stroke ? opts.stroke : "#1C2029";
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.2) return;
    const nx = -dy / len;
    const ny = dx / len;
    const midOff = (inkHash(seed * 19 + 3) - 0.5) * 2 * jitter;
    const mx = (x1 + x2) * 0.5 + nx * midOff;
    const my = (y1 + y2) * 0.5 + ny * midOff;
    const j1 = (inkHash(seed * 37 + 5) - 0.5) * jitter * 0.55;
    const j2 = (inkHash(seed * 53 + 9) - 0.5) * jitter * 0.55;

    tCtx.save();
    tCtx.strokeStyle = stroke;
    tCtx.lineWidth = lw;
    tCtx.lineCap = "round";
    tCtx.lineJoin = "round";
    tCtx.beginPath();
    tCtx.moveTo(x1 + nx * j1, y1 + ny * j1);
    tCtx.quadraticCurveTo(mx, my, x2 + nx * j2, y2 + ny * j2);
    tCtx.stroke();
    tCtx.restore();
  }

  function inkPoly(tCtx, pts, seed, fill, stroke, opts) {
    if (!pts || pts.length < 3) return;
    if (fill) {
      tCtx.save();
      tCtx.fillStyle = fill;
      tCtx.beginPath();
      tCtx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        tCtx.lineTo(pts[i][0], pts[i][1]);
      }
      tCtx.closePath();
      tCtx.fill();
      tCtx.restore();
    }
    if (stroke) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        inkLine(tCtx, a[0], a[1], b[0], b[1], seed * 31 + i * 17, {
          stroke,
          lineWidth: opts && opts.lineWidth != null ? opts.lineWidth : 1.45,
          jitter: opts && opts.jitter != null ? opts.jitter : 0.95
        });
      }
    }
  }

  function inkHatch(tCtx, pts, seed, spacing, color) {
    if (!pts || pts.length < 3) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] < minX) minX = pts[i][0];
      if (pts[i][0] > maxX) maxX = pts[i][0];
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    const step = Math.max(3.5, spacing || 5.5);
    tCtx.save();
    tCtx.beginPath();
    tCtx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) tCtx.lineTo(pts[i][0], pts[i][1]);
    tCtx.closePath();
    tCtx.clip();
    tCtx.strokeStyle = color || "rgba(28, 32, 41, 0.16)";
    tCtx.lineWidth = Math.max(0.7, step * 0.16);
    const span = (maxY - minY) + (maxX - minX);
    let idx = 0;
    for (let d = -maxY + minY; d < span; d += step) {
      const wobble = (inkHash(seed * 11 + idx * 7) - 0.5) * 1.4;
      tCtx.beginPath();
      tCtx.moveTo(minX + d, minY - 2 + wobble);
      tCtx.lineTo(minX + d - (maxY - minY) * 0.65, maxY + 2 + wobble);
      tCtx.stroke();
      idx++;
    }
    tCtx.restore();
  }

  function createEmptyInkGrid() {
    const g = [];
    for (let r = 0; r < INK_GRID; r++) {
      const row = [];
      for (let c = 0; c < INK_GRID; c++) row.push(null);
      g.push(row);
    }
    return g;
  }

  function generateTownGridFromSeed(seedStr) {
    const rng = makeSeededRng(seedStr);
    const g = createEmptyInkGrid();

    // 1. Winding canal / lake band
    const canalRow = 2 + Math.floor(rng() * 3); // row 2, 3 or 4
    let curR = canalRow;
    for (let c = 0; c < INK_GRID; c++) {
      g[curR][c] = "lake";
      if (c === 1 || c === 4) {
        if (rng() > 0.45 && curR > 1 && curR < INK_GRID - 2) {
          const step = rng() > 0.5 ? 1 : -1;
          g[curR + step][c] = "lake";
          curR += step;
        }
      }
    }
    // Place 1-2 bridges, a boat, and a waterside teahouse on canal cells
    const canalCells = [];
    for (let r = 0; r < INK_GRID; r++) {
      for (let c = 0; c < INK_GRID; c++) {
        if (g[r][c] === "lake") canalCells.push([r, c]);
      }
    }
    if (canalCells.length >= 4) {
      const bridgeIdx = Math.floor(canalCells.length * 0.48);
      const bCell = canalCells[bridgeIdx];
      g[bCell[0]][bCell[1]] = "bridge";
      const boatCell = canalCells[Math.max(0, bridgeIdx - 2)];
      g[boatCell[0]][boatCell[1]] = "boat";
      const teaCell = canalCells[Math.min(canalCells.length - 1, bridgeIdx + 2)];
      if (g[teaCell[0]][teaCell[1]] === "lake") g[teaCell[0]][teaCell[1]] = "teahouse";
    }

    // 2. Town landmarks & cozy core buildings
    const landmarkPool = ["clocktower", "bookshop", "cafe", "cottage", "greenhouse", "windmill", "plaza", "archway", "lighthouse"];
    const landCells = [];
    for (let r = 0; r < INK_GRID; r++) {
      for (let c = 0; c < INK_GRID; c++) {
        if (!g[r][c]) landCells.push([r, c]);
      }
    }
    // Sort land cells by proximity to center with mild randomness
    landCells.sort((a, b) => {
      const da = Math.hypot(a[0] - 3, a[1] - 3) + (rng() - 0.5) * 1.4;
      const db = Math.hypot(b[0] - 3, b[1] - 3) + (rng() - 0.5) * 1.4;
      return da - db;
    });

    // Place archway near bottom entrance if free
    if (!g[6][3]) g[6][3] = "archway";
    else if (!g[6][2]) g[6][2] = "archway";

    // Place lighthouse near an upper/outer corner
    if (!g[0][6]) g[0][6] = "lighthouse";
    else if (!g[0][0]) g[0][0] = "lighthouse";

    // Place core buildings
    const placedSet = { archway: true, lighthouse: true };
    let cursor = 0;
    for (let i = 0; i < landmarkPool.length; i++) {
      const tileId = landmarkPool[i];
      if (placedSet[tileId]) continue;
      while (cursor < landCells.length && g[landCells[cursor][0]][landCells[cursor][1]]) cursor++;
      if (cursor < landCells.length) {
        g[landCells[cursor][0]][landCells[cursor][1]] = tileId;
        cursor++;
      }
    }

    // Add extra cozy cottages / cafes / bookshops
    const extraBuildings = ["cottage", "bookshop", "cafe", "cottage"];
    for (let i = 0; i < extraBuildings.length; i++) {
      while (cursor < landCells.length && g[landCells[cursor][0]][landCells[cursor][1]]) cursor++;
      if (cursor < landCells.length && rng() > 0.22) {
        g[landCells[cursor][0]][landCells[cursor][1]] = extraBuildings[i];
        cursor++;
      }
    }

    // 3. Framing greenery & streetlamps
    const decoPool = ["ginkgo", "pine", "ginkgo", "lamp", "pine", "lamp", "ginkgo", "pine", "lamp"];
    for (let i = 0; i < decoPool.length; i++) {
      while (cursor < landCells.length && g[landCells[cursor][0]][landCells[cursor][1]]) cursor++;
      if (cursor < landCells.length && rng() > 0.25) {
        g[landCells[cursor][0]][landCells[cursor][1]] = decoPool[i];
        cursor++;
      }
    }

    return g;
  }

  function loadInkProUnlocked() {
    const raw = safeStorageGet(INK_PRO_KEY, "");
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.unlocked && parsed.code) {
        return verifyInkProCode(parsed.code).ok;
      }
    } catch (_) {}
    return false;
  }

  const I = {
    grid: createEmptyInkGrid(),
    selectedTile: "bookshop",
    eraser: false,
    mood: "afternoon",
    style: "classic",
    ratio: "3:4",
    stampText: "精神避难所 · 今日小城",
    proUnlocked: loadInkProUnlocked(),
    hoverCell: null,
    painting: false,
    paintMode: "place",
    pointerId: null,
    lastPaintedKey: ""
  };

  function saveInkTownState() {
    safeStorageSet(INK_STATE_KEY, JSON.stringify({
      saved: true,
      grid: I.grid,
      mood: I.mood,
      style: I.style,
      stampText: I.stampText
    }));
  }

  function loadInkTownState() {
    const raw = safeStorageGet(INK_STATE_KEY, "");
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== INK_GRID) return false;
      const g = createEmptyInkGrid();
      for (let r = 0; r < INK_GRID; r++) {
        if (!Array.isArray(parsed.grid[r]) || parsed.grid[r].length !== INK_GRID) return false;
        for (let c = 0; c < INK_GRID; c++) {
          const id = parsed.grid[r][c];
          if (id && INK_TILE_MAP[id]) {
            g[r][c] = id;
          }
        }
      }
      I.grid = g;
      if (parsed.mood && INK_MOODS[parsed.mood]) I.mood = parsed.mood;
      if (parsed.style && INK_STYLES[parsed.style] && (!INK_STYLES[parsed.style].pro || I.proUnlocked)) {
        I.style = parsed.style;
      }
      if (typeof parsed.stampText === "string" && parsed.stampText.trim()) {
        I.stampText = parsed.stampText.trim().slice(0, 24);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  const inkCanvas = document.getElementById("inkTownCanvas");
  const iCtx = inkCanvas ? inkCanvas.getContext("2d") : null;

  function syncInkTownCanvasDpr() {
    if (!inkCanvas || !iCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(INK_W * dpr);
    const targetH = Math.round(INK_H * dpr);
    if (inkCanvas.width !== targetW || inkCanvas.height !== targetH) {
      inkCanvas.width = targetW;
      inkCanvas.height = targetH;
    }
    iCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getInkBoardMetrics(W, H, ratioKey) {
    const isTallLock = ratioKey === "9:16";
    const isWide = W / H > 1.35;
    let tileW = Math.min(W * 0.112, H * 0.195);
    if (isTallLock) tileW = Math.min(W * 0.126, H * 0.088);
    else if (ratioKey === "3:4") tileW = Math.min(W * 0.122, H * 0.105);
    else if (isWide && W >= 1600) tileW = Math.min(W * 0.092, H * 0.18);
    else if (W === INK_W && H === INK_H) tileW = 92;

    const tileH = tileW * 0.5;
    const boardH = INK_GRID * tileH;
    const originX = W * 0.5;
    let originY = (H - boardH) * 0.54;
    if (isTallLock) {
      // Reserve top ~28% breathing space for mobile lock-screen clock
      originY = H * 0.43;
    } else if (ratioKey === "3:4") {
      originY = H * 0.34;
    } else if (W === INK_W && H === INK_H) {
      originY = 158;
    }
    return { originX, originY, tileW, tileH, halfW: tileW * 0.5, halfH: tileH * 0.5 };
  }

  function isoCellTop(r, c, m) {
    return [m.originX + (c - r) * m.halfW, m.originY + (c + r) * m.halfH];
  }

  function screenToInkCell(lx, ly) {
    const m = getInkBoardMetrics(INK_W, INK_H, null);
    const dx = lx - m.originX;
    const dy = ly - m.originY;
    const u = dx / m.halfW;
    const v = dy / m.halfH;
    const c = Math.floor((u + v) * 0.5);
    const r = Math.floor((v - u) * 0.5);
    if (r < 0 || r >= INK_GRID || c < 0 || c >= INK_GRID) return null;
    return { r, c };
  }

  function drawIsoBox(tCtx, cx, cy, rx, ry, h, seed, palette, opts) {
    const ink = palette.ink;
    const lw = (opts && opts.lw) || 1.45;
    const topPts = [
      [cx, cy - h - ry],
      [cx + rx, cy - h],
      [cx, cy - h + ry],
      [cx - rx, cy - h]
    ];
    const leftPts = [
      [cx - rx, cy - h],
      [cx, cy - h + ry],
      [cx, cy + ry],
      [cx - rx, cy]
    ];
    const rightPts = [
      [cx, cy - h + ry],
      [cx + rx, cy - h],
      [cx + rx, cy],
      [cx, cy + ry]
    ];
    inkPoly(tCtx, leftPts, seed + 1, opts.wallLight || palette.wallLight, ink, { lineWidth: lw });
    inkPoly(tCtx, rightPts, seed + 2, opts.wallShade || palette.wallShade, ink, { lineWidth: lw });
    inkHatch(tCtx, rightPts, seed + 3, Math.max(4, rx * 0.22), palette.hatch);
    if (!opts.noTop) {
      inkPoly(tCtx, topPts, seed + 4, opts.topColor || palette.roofMain, ink, { lineWidth: lw });
    }
    return { topPts, leftPts, rightPts };
  }

  function drawWindowRect(tCtx, x, y, w, h, lit, ink, lw) {
    tCtx.save();
    if (lit) {
      tCtx.shadowColor = "rgba(255, 210, 92, 0.9)";
      tCtx.shadowBlur = Math.max(6, w * 1.4);
      tCtx.fillStyle = "#FFE082";
    } else {
      tCtx.fillStyle = "rgba(44, 62, 80, 0.28)";
    }
    tCtx.fillRect(x, y, w, h);
    tCtx.shadowBlur = 0;
    tCtx.strokeStyle = ink;
    tCtx.lineWidth = Math.max(0.8, lw * 0.72);
    tCtx.strokeRect(x, y, w, h);
    tCtx.restore();
  }

  function drawGableRoof(tCtx, cx, cy, rx, ry, baseH, peakH, seed, palette, lw, roofColor) {
    const ink = palette.ink;
    const snow = palette.snowOverlay;
    const rc = snow ? "#EEF4FC" : (roofColor || palette.roofMain);
    const rs = snow ? "#C9D7EA" : palette.roofShade;
    const eave = 1.12;
    const erx = rx * eave;
    const ery = ry * eave;
    const ridge1 = [cx - erx * 0.45, cy - baseH - peakH + ery * 0.22];
    const ridge2 = [cx + erx * 0.45, cy - baseH - peakH - ery * 0.22];

    // Back-right slope
    const slopeR = [
      ridge1,
      ridge2,
      [cx + erx, cy - baseH],
      [cx, cy - baseH + ery]
    ];
    // Front-left gable triangle
    const gableL = [
      [cx - rx, cy - baseH],
      [cx, cy - baseH + ry],
      ridge1
    ];
    // Front-left slope
    const slopeL = [
      [cx - erx, cy - baseH],
      [cx, cy - baseH - ery],
      ridge2,
      ridge1
    ];

    inkPoly(tCtx, slopeL, seed + 10, rc, ink, { lineWidth: lw });
    inkPoly(tCtx, slopeR, seed + 11, rs, ink, { lineWidth: lw });
    inkHatch(tCtx, slopeR, seed + 12, Math.max(4, rx * 0.2), palette.hatch);
    inkPoly(tCtx, gableL, seed + 13, palette.wallLight, ink, { lineWidth: lw });

    // Style-specific roof craft
    if (palette.gableMode === "jiangnan") {
      // Stepped horse-head wall (马头墙) detail
      inkLine(tCtx, ridge1[0], ridge1[1] - peakH * 0.25, ridge1[0], ridge1[1] + 2, seed + 14, { stroke: ink, lineWidth: lw * 1.15 });
      inkLine(tCtx, ridge2[0], ridge2[1] - peakH * 0.25, ridge2[0], ridge2[1] + 2, seed + 15, { stroke: ink, lineWidth: lw * 1.15 });
    } else if (palette.gableMode === "kyoto") {
      // Upturned eaves tip accent
      inkLine(tCtx, cx + erx, cy - baseH, cx + erx * 1.09, cy - baseH - peakH * 0.14, seed + 16, { stroke: ink, lineWidth: lw * 1.1 });
    }
  }

  function drawInkTile(tCtx, tileId, r, c, m, mood, style) {
    const top = isoCellTop(r, c, m);
    const cx = top[0];
    const cy = top[1] + m.halfH;
    const rx = m.halfW * 0.72;
    const ry = m.halfH * 0.72;
    const u = m.tileW / 92; // scale unit relative to 880x520
    const lw = Math.max(1.05, 1.45 * u);
    const seed = (r * 13 + c * 29 + 7) * 17;
    const pal = {
      ink: mood.ink,
      hatch: mood.hatch,
      wallLight: style.wallLight,
      wallShade: style.wallShade,
      roofMain: style.roofMain,
      roofShade: style.roofShade,
      roofAlt: style.roofAlt,
      wood: style.wood,
      accent: style.accent,
      stone: style.stone,
      gableMode: style.gableMode,
      snowOverlay: mood.snowOverlay
    };
    const lit = mood.windowLit;
    const snow = mood.snowOverlay;

    const drawWaterBase = () => {
      const wPts = [
        [top[0], top[1] + 2 * u],
        [top[0] + m.halfW - 2 * u, top[1] + m.halfH],
        [top[0], top[1] + m.tileH - 2 * u],
        [top[0] - m.halfW + 2 * u, top[1] + m.halfH]
      ];
      inkPoly(tCtx, wPts, seed + 1, mood.water, mood.ink, { lineWidth: lw * 0.85, jitter: 0.7 * u });
      // Hand-drawn water ripples
      inkLine(tCtx, cx - 14 * u, cy - 2 * u, cx - 2 * u, cy - 2 * u, seed + 2, { stroke: "rgba(255,255,255,0.55)", lineWidth: lw * 0.75 });
      inkLine(tCtx, cx + 2 * u, cy + 5 * u, cx + 16 * u, cy + 5 * u, seed + 3, { stroke: mood.waterDeep, lineWidth: lw * 0.75 });
    };

    switch (tileId) {
      case "bookshop": {
        drawIsoBox(tCtx, cx, cy, rx * 0.92, ry * 0.92, 28 * u, seed, pal, { lw, noTop: true });
        drawGableRoof(tCtx, cx, cy, rx * 0.92, ry * 0.92, 28 * u, 18 * u, seed, pal, lw, style.roofAlt);
        // Striped bookshop awning on front-left
        const awn = [
          [cx - rx * 0.84, cy - 12 * u],
          [cx - rx * 0.08, cy - 2 * u],
          [cx - rx * 0.16, cy + 3 * u],
          [cx - rx * 0.92, cy - 7 * u]
        ];
        inkPoly(tCtx, awn, seed + 21, style.accent, pal.ink, { lineWidth: lw * 0.85 });
        drawWindowRect(tCtx, cx + 6 * u, cy - 21 * u, 7 * u, 9 * u, lit, pal.ink, lw);
        drawWindowRect(tCtx, cx + 16 * u, cy - 17 * u, 6 * u, 8 * u, lit, pal.ink, lw);
        break;
      }
      case "cafe": {
        drawIsoBox(tCtx, cx, cy, rx * 0.88, ry * 0.88, 22 * u, seed, pal, { lw, noTop: true });
        drawGableRoof(tCtx, cx, cy, rx * 0.88, ry * 0.88, 22 * u, 14 * u, seed, pal, lw, style.roofMain);
        // Tiny chimney + warm steam curl
        drawIsoBox(tCtx, cx + 8 * u, cy - 31 * u, 4 * u, 2.2 * u, 9 * u, seed + 30, pal, { lw: lw * 0.8, topColor: pal.stone });
        tCtx.save();
        tCtx.strokeStyle = snow ? "rgba(230,240,255,0.55)" : "rgba(110,100,90,0.45)";
        tCtx.lineWidth = lw * 0.8;
        tCtx.beginPath();
        tCtx.moveTo(cx + 8 * u, cy - 43 * u);
        tCtx.quadraticCurveTo(cx + 13 * u, cy - 49 * u, cx + 7 * u, cy - 54 * u);
        tCtx.stroke();
        tCtx.restore();
        // Front terrace umbrella / table
        drawWindowRect(tCtx, cx - 18 * u, cy - 14 * u, 9 * u, 8 * u, lit, pal.ink, lw);
        drawWindowRect(tCtx, cx + 8 * u, cy - 14 * u, 8 * u, 8 * u, lit, pal.ink, lw);
        break;
      }
      case "cottage": {
        drawIsoBox(tCtx, cx, cy, rx * 0.8, ry * 0.8, 19 * u, seed, pal, { lw, noTop: true });
        drawGableRoof(tCtx, cx, cy, rx * 0.8, ry * 0.8, 19 * u, 16 * u, seed, pal, lw, style.roofMain);
        drawWindowRect(tCtx, cx - 14 * u, cy - 12 * u, 7 * u, 7 * u, lit, pal.ink, lw);
        drawWindowRect(tCtx, cx + 7 * u, cy - 12 * u, 7 * u, 7 * u, lit, pal.ink, lw);
        // Flower box under window
        inkLine(tCtx, cx - 15 * u, cy - 4 * u, cx - 6 * u, cy - 4 * u, seed + 40, { stroke: "#5B8E7D", lineWidth: lw * 1.5 });
        break;
      }
      case "clocktower": {
        drawIsoBox(tCtx, cx, cy, rx * 0.56, ry * 0.56, 56 * u, seed, pal, { lw, noTop: true, wallLight: pal.stone, wallShade: pal.wallShade });
        // Tall pointed spire
        const spireTip = [cx, cy - 82 * u];
        const sL = [[cx - rx * 0.62, cy - 56 * u], [cx, cy - 56 * u + ry * 0.62], spireTip];
        const sR = [[cx, cy - 56 * u + ry * 0.62], [cx + rx * 0.62, cy - 56 * u], spireTip];
        inkPoly(tCtx, sL, seed + 51, snow ? "#EBF2FB" : style.roofAlt, pal.ink, { lineWidth: lw });
        inkPoly(tCtx, sR, seed + 52, snow ? "#C5D5E8" : style.roofShade, pal.ink, { lineWidth: lw });
        // Round clock face
        tCtx.save();
        tCtx.beginPath();
        tCtx.arc(cx - 7 * u, cy - 42 * u, 6.2 * u, 0, Math.PI * 2);
        tCtx.fillStyle = lit ? "#FFF1B8" : "#FFFDF8";
        tCtx.fill();
        tCtx.strokeStyle = pal.ink;
        tCtx.lineWidth = lw * 0.85;
        tCtx.stroke();
        tCtx.beginPath();
        tCtx.moveTo(cx - 7 * u, cy - 42 * u);
        tCtx.lineTo(cx - 7 * u, cy - 46 * u);
        tCtx.moveTo(cx - 7 * u, cy - 42 * u);
        tCtx.lineTo(cx - 3.5 * u, cy - 41 * u);
        tCtx.stroke();
        tCtx.restore();
        break;
      }
      case "lighthouse": {
        drawWaterBase();
        // Tapered striped tower
        const bL = [cx - 11 * u, cy - 2 * u];
        const bR = [cx + 11 * u, cy - 2 * u];
        const tL = [cx - 6.5 * u, cy - 50 * u];
        const tR = [cx + 6.5 * u, cy - 50 * u];
        inkPoly(tCtx, [bL, bR, tR, tL], seed + 61, "#FFFDF8", pal.ink, { lineWidth: lw });
        // Coral/accent stripe band
        const m1L = [cx - 9.2 * u, cy - 20 * u];
        const m1R = [cx + 9.2 * u, cy - 20 * u];
        const m2L = [cx - 8 * u, cy - 34 * u];
        const m2R = [cx + 8 * u, cy - 34 * u];
        inkPoly(tCtx, [m1L, m1R, m2R, m2L], seed + 62, style.roofMain, pal.ink, { lineWidth: lw * 0.85 });
        // Lantern room + glowing beacon
        tCtx.save();
        if (lit) {
          const grad = tCtx.createRadialGradient(cx, cy - 55 * u, 2 * u, cx, cy - 55 * u, 24 * u);
          grad.addColorStop(0, "rgba(255, 226, 120, 0.85)");
          grad.addColorStop(1, "rgba(255, 226, 120, 0)");
          tCtx.fillStyle = grad;
          tCtx.beginPath();
          tCtx.arc(cx, cy - 55 * u, 24 * u, 0, Math.PI * 2);
          tCtx.fill();
        }
        tCtx.restore();
        inkPoly(tCtx, [[cx - 6 * u, cy - 50 * u], [cx + 6 * u, cy - 50 * u], [cx + 6 * u, cy - 60 * u], [cx - 6 * u, cy - 60 * u]], seed + 63, "#FFE694", pal.ink, { lineWidth: lw * 0.9 });
        inkPoly(tCtx, [[cx - 8 * u, cy - 60 * u], [cx + 8 * u, cy - 60 * u], [cx, cy - 69 * u]], seed + 64, style.roofMain, pal.ink, { lineWidth: lw });
        break;
      }
      case "bridge": {
        drawWaterBase();
        // Arched stone bridge spanning diagonally across tile
        const bridgeDeck = [
          [cx - 24 * u, cy - 4 * u],
          [cx - 4 * u, cy - 16 * u],
          [cx + 24 * u, cy + 1 * u],
          [cx + 6 * u, cy + 12 * u]
        ];
        inkPoly(tCtx, bridgeDeck, seed + 71, snow ? "#EBF2FA" : pal.stone, pal.ink, { lineWidth: lw });
        // Arch underside curve
        tCtx.save();
        tCtx.strokeStyle = pal.ink;
        tCtx.lineWidth = lw;
        tCtx.beginPath();
        tCtx.moveTo(cx - 16 * u, cy + 6 * u);
        tCtx.quadraticCurveTo(cx - 3 * u, cy - 8 * u, cx + 12 * u, cy + 9 * u);
        tCtx.stroke();
        // Balustrade rails
        inkLine(tCtx, cx - 22 * u, cy - 8 * u, cx - 4 * u, cy - 20 * u, seed + 72, { stroke: pal.ink, lineWidth: lw });
        inkLine(tCtx, cx - 4 * u, cy - 20 * u, cx + 22 * u, cy - 4 * u, seed + 73, { stroke: pal.ink, lineWidth: lw });
        tCtx.restore();
        break;
      }
      case "ginkgo": {
        // Shadow ellipse
        tCtx.save();
        tCtx.fillStyle = "rgba(28, 32, 41, 0.12)";
        tCtx.beginPath();
        tCtx.ellipse(cx + 3 * u, cy + 2 * u, 16 * u, 8 * u, 0, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.restore();
        // Trunk
        inkLine(tCtx, cx, cy + 2 * u, cx - 1 * u, cy - 22 * u, seed + 81, { stroke: pal.wood, lineWidth: 3.4 * u });
        // Golden ginkgo canopy clusters
        const gold1 = snow ? "#DFC484" : (mood.foliageTint === 1 ? "#E89F38" : "#EBB93E");
        const gold2 = snow ? "#F1F5FB" : "#F6D365";
        const puffs = [
          [cx - 9 * u, cy - 24 * u, 11 * u, gold1],
          [cx + 9 * u, cy - 23 * u, 10 * u, gold1],
          [cx, cy - 32 * u, 13 * u, gold2]
        ];
        puffs.forEach((p, idx) => {
          tCtx.save();
          tCtx.beginPath();
          tCtx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
          tCtx.fillStyle = p[3];
          tCtx.fill();
          tCtx.strokeStyle = pal.ink;
          tCtx.lineWidth = lw * 0.9;
          tCtx.stroke();
          tCtx.restore();
          inkLine(tCtx, p[0] - p[2] * 0.4, p[1], p[0] + p[2] * 0.3, p[1] + 2 * u, seed + 82 + idx, { stroke: "rgba(28,32,41,0.22)", lineWidth: lw * 0.65 });
        });
        break;
      }
      case "pine": {
        tCtx.save();
        tCtx.fillStyle = "rgba(28, 32, 41, 0.12)";
        tCtx.beginPath();
        tCtx.ellipse(cx + 2 * u, cy + 2 * u, 15 * u, 7.5 * u, 0, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.restore();
        inkLine(tCtx, cx, cy + 2 * u, cx + 2 * u, cy - 16 * u, seed + 91, { stroke: pal.wood, lineWidth: 3.2 * u });
        const pineDark = snow ? "#3B595B" : "#2D6A4F";
        const pineMid = snow ? "#EBF3FC" : "#40916C";
        const tiers = [
          [cy - 12 * u, 18 * u, 14 * u, pineDark],
          [cy - 22 * u, 14 * u, 13 * u, pineDark],
          [cy - 32 * u, 10 * u, 12 * u, pineMid]
        ];
        tiers.forEach((tr, idx) => {
          const pts = [
            [cx - tr[1], tr[0]],
            [cx + tr[1], tr[0]],
            [cx, tr[0] - tr[2]]
          ];
          inkPoly(tCtx, pts, seed + 92 + idx, tr[3], pal.ink, { lineWidth: lw * 0.9 });
        });
        break;
      }
      case "lake": {
        drawWaterBase();
        // Tiny reeds at edge
        inkLine(tCtx, cx - 18 * u, cy + 2 * u, cx - 21 * u, cy - 8 * u, seed + 101, { stroke: "#4B7F52", lineWidth: lw * 0.9 });
        inkLine(tCtx, cx - 14 * u, cy + 4 * u, cx - 16 * u, cy - 6 * u, seed + 102, { stroke: "#4B7F52", lineWidth: lw * 0.9 });
        break;
      }
      case "boat": {
        drawWaterBase();
        // Curved canal boat hull
        const hull = [
          [cx - 16 * u, cy - 1 * u],
          [cx - 4 * u, cy - 6 * u],
          [cx + 16 * u, cy + 2 * u],
          [cx + 5 * u, cy + 7 * u]
        ];
        inkPoly(tCtx, hull, seed + 111, pal.wood, pal.ink, { lineWidth: lw });
        // Wicker canopy
        const canopy = [
          [cx - 6 * u, cy - 4 * u],
          [cx + 4 * u, cy - 10 * u],
          [cx + 10 * u, cy - 4 * u],
          [cx, cy + 1 * u]
        ];
        inkPoly(tCtx, canopy, seed + 112, snow ? "#EEF3FA" : "#E9DEC9", pal.ink, { lineWidth: lw * 0.9 });
        break;
      }
      case "teahouse": {
        drawWaterBase();
        // Stilts
        inkLine(tCtx, cx - 11 * u, cy + 2 * u, cx - 11 * u, cy - 12 * u, seed + 121, { stroke: pal.wood, lineWidth: lw * 1.1 });
        inkLine(tCtx, cx + 11 * u, cy + 2 * u, cx + 11 * u, cy - 12 * u, seed + 122, { stroke: pal.wood, lineWidth: lw * 1.1 });
        // Platform
        drawIsoBox(tCtx, cx, cy - 6 * u, rx * 0.68, ry * 0.68, 4 * u, seed + 123, pal, { lw: lw * 0.9, topColor: pal.wood });
        // Pillars & upturned pavilion roof
        inkLine(tCtx, cx - 10 * u, cy - 11 * u, cx - 10 * u, cy - 25 * u, seed + 124, { stroke: pal.wood, lineWidth: lw });
        inkLine(tCtx, cx + 10 * u, cy - 11 * u, cx + 10 * u, cy - 25 * u, seed + 125, { stroke: pal.wood, lineWidth: lw });
        const pav = [
          [cx - 22 * u, cy - 23 * u],
          [cx, cy - 38 * u],
          [cx + 22 * u, cy - 23 * u],
          [cx, cy - 16 * u]
        ];
        inkPoly(tCtx, pav, seed + 126, snow ? "#EBF2FB" : style.roofMain, pal.ink, { lineWidth: lw });
        // Hanging warm lantern
        tCtx.save();
        tCtx.beginPath();
        tCtx.arc(cx, cy - 17 * u, 3.2 * u, 0, Math.PI * 2);
        tCtx.fillStyle = lit ? "#FFD66B" : "#E05A47";
        tCtx.fill();
        tCtx.strokeStyle = pal.ink;
        tCtx.lineWidth = lw * 0.7;
        tCtx.stroke();
        tCtx.restore();
        break;
      }
      case "greenhouse": {
        // Glass walls with pale teal tint & iron muntins
        drawIsoBox(tCtx, cx, cy, rx * 0.84, ry * 0.84, 18 * u, seed + 131, pal, {
          lw: lw * 0.9,
          noTop: true,
          wallLight: lit ? "rgba(255, 240, 184, 0.62)" : "rgba(210, 238, 232, 0.72)",
          wallShade: lit ? "rgba(235, 214, 152, 0.58)" : "rgba(176, 214, 208, 0.72)"
        });
        // Interior greenery silhouettes
        tCtx.save();
        tCtx.fillStyle = "#3E8E68";
        tCtx.beginPath();
        tCtx.arc(cx - 5 * u, cy - 7 * u, 5.5 * u, 0, Math.PI * 2);
        tCtx.arc(cx + 5 * u, cy - 9 * u, 6 * u, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.restore();
        // Glass pitched roof
        drawGableRoof(tCtx, cx, cy, rx * 0.84, ry * 0.84, 18 * u, 14 * u, seed + 132, pal, lw * 0.9, snow ? "#EAF3FC" : "rgba(220, 246, 240, 0.82)");
        // Iron mullion ribs
        inkLine(tCtx, cx - 10 * u, cy - 2 * u, cx - 10 * u, cy - 18 * u, seed + 133, { stroke: pal.ink, lineWidth: lw * 0.7 });
        inkLine(tCtx, cx + 10 * u, cy - 2 * u, cx + 10 * u, cy - 18 * u, seed + 134, { stroke: pal.ink, lineWidth: lw * 0.7 });
        break;
      }
      case "windmill": {
        // Tapered mill body
        const mill = [
          [cx - 12 * u, cy + 1 * u],
          [cx + 12 * u, cy + 1 * u],
          [cx + 7.5 * u, cy - 38 * u],
          [cx - 7.5 * u, cy - 38 * u]
        ];
        inkPoly(tCtx, mill, seed + 141, pal.wallLight, pal.ink, { lineWidth: lw });
        inkHatch(tCtx, [[cx, cy + 1 * u], [cx + 12 * u, cy + 1 * u], [cx + 7.5 * u, cy - 38 * u], [cx, cy - 38 * u]], seed + 142, 4.5 * u, pal.hatch);
        // Pitched cap
        inkPoly(tCtx, [[cx - 9 * u, cy - 38 * u], [cx + 9 * u, cy - 38 * u], [cx, cy - 48 * u]], seed + 143, snow ? "#EBF2FB" : style.roofMain, pal.ink, { lineWidth: lw });
        // 4 Wooden windmill blades
        const hx = cx - 4 * u;
        const hy = cy - 33 * u;
        const angles = [0.45, 2.02, 3.59, 5.16];
        angles.forEach((ang, idx) => {
          const ex = hx + Math.cos(ang) * 21 * u;
          const ey = hy + Math.sin(ang) * 21 * u;
          inkLine(tCtx, hx, hy, ex, ey, seed + 144 + idx, { stroke: pal.wood, lineWidth: lw * 1.3 });
          const px = -Math.sin(ang) * 4.5 * u;
          const py = Math.cos(ang) * 4.5 * u;
          const sx = hx + Math.cos(ang) * 6 * u;
          const sy = hy + Math.sin(ang) * 6 * u;
          inkPoly(tCtx, [[sx, sy], [ex, ey], [ex + px, ey + py], [sx + px, sy + py]], seed + 150 + idx, "rgba(255, 249, 236, 0.82)", pal.ink, { lineWidth: lw * 0.75 });
        });
        break;
      }
      case "plaza": {
        const pPts = [
          [top[0], top[1] + 2 * u],
          [top[0] + m.halfW - 2 * u, top[1] + m.halfH],
          [top[0], top[1] + m.tileH - 2 * u],
          [top[0] - m.halfW + 2 * u, top[1] + m.halfH]
        ];
        inkPoly(tCtx, pPts, seed + 161, snow ? "#E2EAF4" : pal.stone, pal.ink, { lineWidth: lw * 0.85 });
        // Central stone fountain basin
        tCtx.save();
        tCtx.beginPath();
        tCtx.ellipse(cx, cy - 2 * u, 13 * u, 6.5 * u, 0, 0, Math.PI * 2);
        tCtx.fillStyle = mood.water;
        tCtx.fill();
        tCtx.strokeStyle = pal.ink;
        tCtx.lineWidth = lw;
        tCtx.stroke();
        // Fountain plume
        tCtx.strokeStyle = "rgba(255,255,255,0.85)";
        tCtx.lineWidth = lw * 0.85;
        tCtx.beginPath();
        tCtx.moveTo(cx, cy - 2 * u);
        tCtx.lineTo(cx, cy - 13 * u);
        tCtx.moveTo(cx, cy - 13 * u);
        tCtx.quadraticCurveTo(cx - 5 * u, cy - 14 * u, cx - 6 * u, cy - 6 * u);
        tCtx.moveTo(cx, cy - 13 * u);
        tCtx.quadraticCurveTo(cx + 5 * u, cy - 14 * u, cx + 6 * u, cy - 6 * u);
        tCtx.stroke();
        tCtx.restore();
        break;
      }
      case "lamp": {
        // Stone plinth
        drawIsoBox(tCtx, cx, cy + 1 * u, 8 * u, 4 * u, 4 * u, seed + 171, pal, { lw: lw * 0.8, topColor: pal.stone });
        // Iron post
        inkLine(tCtx, cx, cy - 3 * u, cx, cy - 29 * u, seed + 172, { stroke: pal.ink, lineWidth: lw * 1.4 });
        inkLine(tCtx, cx, cy - 29 * u, cx + 6 * u, cy - 27 * u, seed + 173, { stroke: pal.ink, lineWidth: lw * 1.1 });
        // Warm glow halo
        tCtx.save();
        const lx = cx + 6 * u;
        const ly = cy - 23 * u;
        const glowR = lit ? 19 * u : 9 * u;
        const grad = tCtx.createRadialGradient(lx, ly, 1 * u, lx, ly, glowR);
        grad.addColorStop(0, lit ? "rgba(255, 218, 102, 0.88)" : "rgba(255, 218, 102, 0.35)");
        grad.addColorStop(1, "rgba(255, 218, 102, 0)");
        tCtx.fillStyle = grad;
        tCtx.beginPath();
        tCtx.arc(lx, ly, glowR, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.fillStyle = "#FFE082";
        tCtx.strokeStyle = pal.ink;
        tCtx.lineWidth = lw * 0.8;
        tCtx.beginPath();
        tCtx.arc(lx, ly, 3.4 * u, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.stroke();
        tCtx.restore();
        break;
      }
      case "archway": {
        // Twin pillars + tiered gate roof
        inkLine(tCtx, cx - 13 * u, cy + 4 * u, cx - 13 * u, cy - 26 * u, seed + 181, { stroke: style.accent, lineWidth: lw * 2.1 });
        inkLine(tCtx, cx + 13 * u, cy - 4 * u, cx + 13 * u, cy - 34 * u, seed + 182, { stroke: style.accent, lineWidth: lw * 2.1 });
        // Crossbeams
        inkLine(tCtx, cx - 18 * u, cy - 20 * u, cx + 18 * u, cy - 31 * u, seed + 183, { stroke: pal.ink, lineWidth: lw * 1.35 });
        const cap = [
          [cx - 22 * u, cy - 25 * u],
          [cx + 22 * u, cy - 38 * u],
          [cx + 16 * u, cy - 44 * u],
          [cx - 16 * u, cy - 32 * u]
        ];
        inkPoly(tCtx, cap, seed + 184, snow ? "#EBF2FB" : style.roofMain, pal.ink, { lineWidth: lw });
        break;
      }
      default:
        break;
    }
  }

  function renderInkTownToContext(targetCtx, W, H, opts) {
    const mood = INK_MOODS[I.mood] || INK_MOODS.afternoon;
    const style = INK_STYLES[I.style] || INK_STYLES.classic;
    const isExport = Boolean(opts && opts.isExport);
    const ratioKey = (opts && opts.ratio) || null;
    const watermark = Boolean(opts && opts.watermark);
    const m = getInkBoardMetrics(W, H, ratioKey);
    const u = m.tileW / 92;

    // 1. Mood sky gradient
    const sky = targetCtx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, mood.skyTop);
    sky.addColorStop(1, mood.skyBottom);
    targetCtx.fillStyle = sky;
    targetCtx.fillRect(0, 0, W, H);

    // Subtle procedural paper grain pattern
    const grain = getPaperGrainCanvas();
    const pat = targetCtx.createPattern(grain, "repeat");
    if (pat) {
      targetCtx.save();
      targetCtx.fillStyle = pat;
      targetCtx.fillRect(0, 0, W, H);
      targetCtx.restore();
    }

    // Optional delicate horizon / mist band
    if (mood.mistBand) {
      targetCtx.save();
      targetCtx.fillStyle = mood.mistBand;
      targetCtx.fillRect(0, m.originY - m.tileH * 1.4, W, m.tileH * 3.2);
      targetCtx.restore();
    }

    // 2. Isometric diorama base slab (3D thickness)
    const topCorner = isoCellTop(0, 0, m);
    const rightCorner = isoCellTop(0, INK_GRID, m);
    const bottomCorner = isoCellTop(INK_GRID, INK_GRID, m);
    const leftCorner = isoCellTop(INK_GRID, 0, m);
    const slabDepth = 18 * u;

    // Ground soft drop shadow
    targetCtx.save();
    targetCtx.fillStyle = mood.snowOverlay ? "rgba(8, 12, 24, 0.35)" : "rgba(48, 38, 26, 0.10)";
    targetCtx.beginPath();
    targetCtx.moveTo(topCorner[0], topCorner[1] + slabDepth + 12 * u);
    targetCtx.lineTo(rightCorner[0] + 10 * u, rightCorner[1] + slabDepth + 12 * u);
    targetCtx.lineTo(bottomCorner[0], bottomCorner[1] + slabDepth + 18 * u);
    targetCtx.lineTo(leftCorner[0] - 10 * u, leftCorner[1] + slabDepth + 12 * u);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.restore();

    const slabTop = [topCorner, rightCorner, bottomCorner, leftCorner];
    const slabLeft = [leftCorner, bottomCorner, [bottomCorner[0], bottomCorner[1] + slabDepth], [leftCorner[0], leftCorner[1] + slabDepth]];
    const slabRight = [bottomCorner, rightCorner, [rightCorner[0], rightCorner[1] + slabDepth], [bottomCorner[0], bottomCorner[1] + slabDepth]];
    inkPoly(targetCtx, slabLeft, 901, mood.boardSideL, mood.ink, { lineWidth: Math.max(1.2, 1.6 * u) });
    inkPoly(targetCtx, slabRight, 902, mood.boardSideR, mood.ink, { lineWidth: Math.max(1.2, 1.6 * u) });
    inkHatch(targetCtx, slabRight, 903, Math.max(5, 6 * u), mood.hatch);
    inkPoly(targetCtx, slabTop, 904, mood.boardTop, mood.ink, { lineWidth: Math.max(1.2, 1.6 * u) });

    // 3. Isometric 7x7 grid lines
    for (let i = 1; i < INK_GRID; i++) {
      const a1 = isoCellTop(i, 0, m);
      const a2 = isoCellTop(i, INK_GRID, m);
      inkLine(targetCtx, a1[0], a1[1], a2[0], a2[1], 1100 + i, { stroke: mood.gridLine, lineWidth: Math.max(0.8, 1.0 * u), jitter: 0.45 * u });
      const b1 = isoCellTop(0, i, m);
      const b2 = isoCellTop(INK_GRID, i, m);
      inkLine(targetCtx, b1[0], b1[1], b2[0], b2[1], 1200 + i, { stroke: mood.gridLine, lineWidth: Math.max(0.8, 1.0 * u), jitter: 0.45 * u });
    }

    // 4. Interactive hover cell highlight (canvas preview only)
    if (!isExport && I.hoverCell) {
      const ht = isoCellTop(I.hoverCell.r, I.hoverCell.c, m);
      const hPts = [
        ht,
        [ht[0] + m.halfW, ht[1] + m.halfH],
        [ht[0], ht[1] + m.tileH],
        [ht[0] - m.halfW, ht[1] + m.halfH]
      ];
      inkPoly(
        targetCtx,
        hPts,
        1300,
        I.eraser ? "rgba(217, 72, 59, 0.2)" : "rgba(22, 127, 92, 0.18)",
        I.eraser ? "#D9483B" : "#167F5C",
        { lineWidth: 2 }
      );
    }

    // 5. Painter's algorithm: back-to-front (r = 0..6, c = 0..6)
    for (let r = 0; r < INK_GRID; r++) {
      for (let c = 0; c < INK_GRID; c++) {
        const tileId = I.grid[r][c];
        if (tileId) {
          drawInkTile(targetCtx, tileId, r, c, m, mood, style);
        }
      }
    }

    // 6. Snow night hand-drawn snow specks
    if (mood.snowOverlay) {
      const flakeCount = isExport ? 110 : 58;
      targetCtx.save();
      for (let i = 0; i < flakeCount; i++) {
        const fx = inkHash(i * 41 + 19) * W;
        const fy = inkHash(i * 67 + 23) * H;
        const fr = (1.1 + inkHash(i * 83 + 5) * 2.1) * Math.max(1, W / 880);
        targetCtx.fillStyle = "rgba(244, 248, 255, " + (0.45 + inkHash(i * 97) * 0.45).toFixed(2) + ")";
        targetCtx.beginPath();
        targetCtx.arc(fx, fy, fr, 0, Math.PI * 2);
        targetCtx.fill();
      }
      targetCtx.restore();
    }

    // 7. Export framing, Architect Journal Stamp & optional Free 1080P watermark
    if (isExport) {
      const s = Math.min(W, H) / 1080;
      const pad = Math.round(44 * s);

      // Delicate editorial frame border
      targetCtx.save();
      targetCtx.strokeStyle = mood.snowOverlay ? "rgba(235, 242, 255, 0.25)" : "rgba(28, 32, 41, 0.16)";
      targetCtx.lineWidth = Math.max(2, 2.5 * s);
      targetCtx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

      // Architect Journal Stamp (bottom-right)
      const stampText = (I.stampText || "精神避难所 · 今日小城").trim().slice(0, 24) || "精神避难所 · 今日小城";
      const subText = getLocalDateString() + " · " + mood.label + " · " + style.label;
      const stampFont = Math.round(28 * s);
      const subFont = Math.round(17 * s);
      targetCtx.font = "700 " + stampFont + "px -apple-system, PingFang SC, sans-serif";
      const mainW = targetCtx.measureText(stampText).width;
      targetCtx.font = "600 " + subFont + "px ui-monospace, Menlo, sans-serif";
      const subW = targetCtx.measureText(subText).width;
      const sealSize = Math.round(44 * s);
      const maxBoxW = Math.max(sealSize + Math.round(80 * s), W - pad * 2 - Math.round(48 * s));
      const boxW = Math.min(maxBoxW, Math.max(mainW, subW) + sealSize + Math.round(44 * s));
      const boxH = Math.round(84 * s);
      const bx = W - pad - Math.round(24 * s) - boxW;
      const by = H - pad - Math.round(24 * s) - boxH;
      const textMaxW = Math.max(24, boxW - sealSize - Math.round(44 * s));

      targetCtx.fillStyle = mood.stampBg;
      targetCtx.fillRect(bx, by, boxW, boxH);
      targetCtx.strokeStyle = mood.snowOverlay ? "rgba(240, 246, 255, 0.42)" : "rgba(28, 32, 41, 0.35)";
      targetCtx.lineWidth = Math.max(1.5, 2 * s);
      targetCtx.strokeRect(bx, by, boxW, boxH);

      // Red square seal ("造景")
      const sx = bx + Math.round(16 * s);
      const sy = by + Math.round((boxH - sealSize) * 0.5);
      targetCtx.fillStyle = "#C93B2B";
      targetCtx.fillRect(sx, sy, sealSize, sealSize);
      targetCtx.fillStyle = "#FFFDF8";
      targetCtx.font = "800 " + Math.round(17 * s) + "px -apple-system, PingFang SC, sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "middle";
      targetCtx.fillText("造景", sx + sealSize * 0.5, sy + sealSize * 0.52);

      targetCtx.textAlign = "left";
      targetCtx.textBaseline = "alphabetic";
      targetCtx.fillStyle = mood.stampInk;
      targetCtx.font = "700 " + stampFont + "px -apple-system, PingFang SC, sans-serif";
      targetCtx.fillText(stampText, sx + sealSize + Math.round(14 * s), by + Math.round(38 * s), textMaxW);
      targetCtx.fillStyle = mood.snowOverlay ? "rgba(220, 232, 250, 0.78)" : "#6B7280";
      targetCtx.font = "600 " + subFont + "px ui-monospace, Menlo, sans-serif";
      targetCtx.fillText(subText, sx + sealSize + Math.round(14 * s), by + Math.round(66 * s), textMaxW);

      // Free 1080P soft corner watermark (top-left safe zone, omitted on 4K Pro export)
      if (watermark) {
        targetCtx.fillStyle = mood.snowOverlay ? "rgba(235, 242, 255, 0.45)" : "rgba(28, 32, 41, 0.36)";
        targetCtx.font = "600 " + Math.round(18 * s) + "px -apple-system, PingFang SC, sans-serif";
        targetCtx.fillText("PlayForge · 手绘微缩造景", pad + Math.round(24 * s), pad + Math.round(36 * s));
      }
      targetCtx.restore();
    }
  }

  function countInkTiles() {
    let n = 0;
    for (let r = 0; r < INK_GRID; r++) {
      for (let c = 0; c < INK_GRID; c++) {
        if (I.grid[r][c]) n++;
      }
    }
    return n;
  }

  function updateInkTownHud() {
    const hud = document.getElementById("inkTownHud");
    if (!hud) return;
    const moodLabel = (INK_MOODS[I.mood] && INK_MOODS[I.mood].label) || "午后";
    const styleLabel = (INK_STYLES[I.style] && INK_STYLES[I.style].label) || "素雅手绘";
    hud.textContent = "已落笔：" + countInkTiles() + " / " + (INK_GRID * INK_GRID) + " 格 · " + moodLabel + " · " + styleLabel;
  }

  function drawInkTownScene() {
    if (!inkCanvas || !iCtx) return;
    syncInkTownCanvasDpr();
    renderInkTownToContext(iCtx, INK_W, INK_H, { isExport: false });
    updateInkTownHud();
  }

  function applyInkCellAction(r, c, forceErase) {
    const key = r + "," + c + ":" + (forceErase ? "e" : I.selectedTile);
    if (key === I.lastPaintedKey) return;
    I.lastPaintedKey = key;
    const prev = I.grid[r][c];
    const next = forceErase ? null : I.selectedTile;
    if (prev === next) return;
    I.grid[r][c] = next;
    if (next) SoundFX.playPencilScratch();
    else SoundFX.playErase();
    saveInkTownState();
    drawInkTownScene();
  }

  function exportInkTownWallpaper(tier) {
    const is4K = tier === "4k";
    if (is4K && !I.proUnlocked) {
      SoundFX.playInvalid();
      const statusEl = document.getElementById("inkUnlockStatus");
      if (statusEl) {
        statusEl.className = "inktown-status err";
        statusEl.textContent = "4K 无水印壁纸导出属于 Pro 权益，请先在下方输入 PF4K-XXXX-XXXX-CCCC 离线激活码解锁。";
      }
      const codeInput = document.getElementById("inkUnlockCode");
      if (codeInput) codeInput.focus();
      return;
    }

    const spec = INK_RATIOS[I.ratio] || INK_RATIOS["3:4"];
    const targetW = is4K ? spec.w4k : spec.w1080;
    const targetH = is4K ? spec.h4k : spec.h1080;
    const off = document.createElement("canvas");
    off.width = targetW;
    off.height = targetH;
    const offCtx = off.getContext("2d");
    if (!offCtx) return;

    SoundFX.playShutter();
    renderInkTownToContext(offCtx, targetW, targetH, {
      isExport: true,
      ratio: I.ratio,
      watermark: !is4K
    });

    const ratioSlug = I.ratio.replace(":", "x");
    const filename = "inkline-town-" + ratioSlug + "-" + (is4K ? "4k" : "1080p") + "-" + getLocalDateString() + ".png";
    const modalTitle = "手绘微缩造景 · " + spec.label + (is4K ? " (4K 无水印)" : " (1080P)");
    openPosterModalWithCanvas(off, filename, modalTitle);
  }

  // --- GAME 5: Reflex Bench — Millisecond Reaction Speed Test ---
  const REFLEX_TOTAL_ROUNDS = 5;
  const REFLEX_MIN_DELAY = 1400;
  const REFLEX_MAX_DELAY = 4200;

  function loadReflexBest() {
    const raw = safeStorageGet("pf_reflex_best", "");
    const n = parseInt(raw || "", 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  const R = {
    state: "idle", // "idle" | "waiting" | "ready" | "foul" | "roundResult" | "finished"
    rounds: [],
    fouls: 0,
    timerId: 0,
    readyAt: 0,
    cooldownUntil: 0,
    lastMs: null,
    best: loadReflexBest(),
    lastSpec: null
  };

  function getReflexRank(avgMs) {
    if (avgMs <= 200) {
      return {
        tier: "S",
        title: "F1 现役车手",
        quote: "绿灯还没亮透你的手指已经落地，五盏红灯熄灭那刻你就是杆位。"
      };
    }
    if (avgMs <= 260) {
      return {
        tier: "A",
        title: "电竞职业反应",
        quote: "中路闪现躲大招如喝水般丝滑，建议直接去职业青训营试训。"
      };
    }
    if (avgMs <= 340) {
      return {
        tier: "B",
        title: "冰美式续命人类",
        quote: "神经传导稳健在线，再来半杯冰美式就能突破人类反应极限。"
      };
    }
    return {
      tier: "C",
      title: "树懒本懒",
      quote: "从容不迫、佛系出手，主打一个情绪稳定绝不内耗。"
    };
  }

  function clearReflexTimer() {
    if (R.timerId) {
      clearTimeout(R.timerId);
      R.timerId = 0;
    }
  }

  function focusReflexPad() {
    const padEl = document.getElementById("reflexPad");
    if (!padEl) return;
    try {
      padEl.focus({ preventScroll: true });
    } catch (_) {
      try {
        padEl.focus();
      } catch (__) {}
    }
  }

  function cancelReflexWaitIfActive() {
    const hadTimer = Boolean(R.timerId);
    clearReflexTimer();
    if (R.state === "waiting" || R.state === "ready" || hadTimer) {
      R.state = R.rounds.length > 0 ? "roundResult" : "idle";
      R.readyAt = 0;
      renderReflexUI();
    }
  }

  function renderReflexUI() {
    const hudEl = document.getElementById("reflexHud");
    const padEl = document.getElementById("reflexPad");
    const badgeEl = document.getElementById("reflexPadBadge");
    const mainEl = document.getElementById("reflexPadMain");
    const subEl = document.getElementById("reflexPadSub");
    const roundsEl = document.getElementById("reflexRounds");

    const doneCount = R.rounds.length;
    const avgNow = doneCount > 0
      ? Math.round(R.rounds.reduce((sum, v) => sum + v, 0) / doneCount)
      : null;
    const fastestNow = doneCount > 0 ? Math.min.apply(null, R.rounds) : null;
    const bestText = R.best !== null ? R.best + " ms" : "-- ms";

    if (hudEl) {
      const avgPart = avgNow !== null ? " · 均 " + avgNow + " ms" : "";
      hudEl.textContent = "第 " + doneCount + " / " + REFLEX_TOTAL_ROUNDS + " 轮" + avgPart + " · 最佳：" + bestText;
    }

    if (padEl) {
      padEl.classList.remove("is-idle", "is-waiting", "is-ready", "is-foul", "is-round", "is-finished");
      if (R.state === "waiting") {
        padEl.classList.add("is-waiting");
        if (badgeEl) badgeEl.textContent = "第 " + (doneCount + 1) + " / " + REFLEX_TOTAL_ROUNDS + " 轮 · 等待变绿";
        if (mainEl) mainEl.textContent = "稳住！等变绿再点…";
        if (subEl) subEl.textContent = "随机延时 1.4s ~ 4.2s，提前出手将判抢跑犯规";
      } else if (R.state === "ready") {
        padEl.classList.add("is-ready");
        if (badgeEl) badgeEl.textContent = "GO · 立即反应！";
        if (mainEl) mainEl.textContent = "就是现在！快点！";
        if (subEl) subEl.textContent = "点击面板或按下 Space / Enter";
      } else if (R.state === "foul") {
        padEl.classList.add("is-foul");
        if (badgeEl) badgeEl.textContent = "抢跑犯规 · 不计入本轮";
        if (mainEl) mainEl.textContent = "太急了！还没变绿";
        if (subEl) subEl.textContent = "点击面板或按 Space / Enter 重新开始第 " + (doneCount + 1) + " 轮";
      } else if (R.state === "roundResult") {
        padEl.classList.add("is-round");
        if (badgeEl) badgeEl.textContent = "第 " + doneCount + " / " + REFLEX_TOTAL_ROUNDS + " 轮完成";
        if (mainEl) mainEl.textContent = (R.lastMs !== null ? R.lastMs + " ms" : "准备继续");
        if (subEl) subEl.textContent = "点击面板或按 Space / Enter 进入第 " + (doneCount + 1) + " 轮";
      } else if (R.state === "finished") {
        padEl.classList.add("is-finished");
        const rk = avgNow !== null ? getReflexRank(avgNow) : getReflexRank(999);
        if (badgeEl) badgeEl.textContent = rk.tier + " 级 · " + rk.title;
        if (mainEl) mainEl.textContent = "平均 " + avgNow + " ms";
        if (subEl) subEl.textContent = "单轮最快 " + fastestNow + " ms · 点击面板或按 Space 再测 5 轮";
      } else {
        padEl.classList.add("is-idle");
        if (badgeEl) badgeEl.textContent = "READY · 5 轮测速";
        if (mainEl) mainEl.textContent = "点击面板或按 Space 开始";
        if (subEl) subEl.textContent = "等待珊瑚红转为翡翠绿的瞬间出手，提前抢跑将判犯规重测";
      }
    }

    if (roundsEl) {
      roundsEl.innerHTML = "";
      for (let i = 0; i < REFLEX_TOTAL_ROUNDS; i++) {
        const pill = document.createElement("div");
        const val = R.rounds[i];
        let cls = "reflex-pill";
        if (typeof val === "number") {
          cls += " is-done";
          if (doneCount === REFLEX_TOTAL_ROUNDS && val === fastestNow) {
            cls += " is-fastest";
          }
        } else if (i === doneCount && (R.state === "waiting" || R.state === "ready" || R.state === "foul")) {
          cls += " is-current";
        }
        pill.className = cls;

        const idxSpan = document.createElement("span");
        idxSpan.className = "reflex-pill-idx";
        idxSpan.textContent = "R" + (i + 1);

        const valSpan = document.createElement("span");
        valSpan.className = "reflex-pill-val";
        valSpan.textContent = typeof val === "number" ? val + "ms" : "--";

        pill.appendChild(idxSpan);
        pill.appendChild(valSpan);
        roundsEl.appendChild(pill);
      }
    }
  }

  function startReflexWaiting() {
    clearReflexTimer();
    R.state = "waiting";
    R.readyAt = 0;
    SoundFX.playChoice();
    const delay = REFLEX_MIN_DELAY + Math.floor(Math.random() * (REFLEX_MAX_DELAY - REFLEX_MIN_DELAY + 1));
    R.timerId = window.setTimeout(() => {
      R.timerId = 0;
      if (R.state !== "waiting") return;
      R.state = "ready";
      R.readyAt = performance.now();
      SoundFX.playDrawStart();
      renderReflexUI();
    }, delay);
    renderReflexUI();
  }

  function finishReflexGame() {
    clearReflexTimer();
    R.state = "finished";
    R.cooldownUntil = performance.now() + 650;
    const avgMs = Math.round(R.rounds.reduce((sum, v) => sum + v, 0) / R.rounds.length);
    const fastestMs = Math.min.apply(null, R.rounds);
    const isNewBest = R.best === null || avgMs < R.best;
    if (isNewBest) {
      R.best = avgMs;
      safeStorageSet("pf_reflex_best", String(avgMs));
    }

    const rk = getReflexRank(avgMs);
    SoundFX.playReveal();

    R.lastSpec = {
      gameTitle: "⚡ 毫秒反应力测试（Reflex Bench）",
      tier: rk.tier,
      bigMetric: avgMs + " ms",
      rankTitle: rk.title,
      subMetric: "5 轮平均 · 单轮最快 " + fastestMs + " ms · 个人最佳 " + R.best + " ms",
      quote: rk.quote,
      filename: "reflex-bench-" + avgMs + "ms"
    };

    const resEl = document.getElementById("reflexResult");
    const posterBtn = document.getElementById("btnPosterReflex");
    if (resEl) {
      resEl.hidden = false;
      const badgeExtra = isNewBest ? " · 🎉 新纪录" : "";
      const foulNote = R.fouls > 0 ? "（抢跑犯规 " + R.fouls + " 次）" : "（全程零抢跑）";
      resEl.innerHTML =
        '<span class="rank-tag">' + rk.tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' +
        rk.title + "（均 " + avgMs + " ms / 最快 " + fastestMs + " ms" + badgeExtra +
        '）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + rk.quote + " " + foulNote + "</p>";
    }
    if (posterBtn) posterBtn.hidden = false;
    renderReflexUI();
  }

  function resetReflexGame() {
    clearReflexTimer();
    R.state = "idle";
    R.rounds = [];
    R.fouls = 0;
    R.readyAt = 0;
    R.cooldownUntil = 0;
    R.lastMs = null;
    R.lastSpec = null;
    const resEl = document.getElementById("reflexResult");
    const posterBtn = document.getElementById("btnPosterReflex");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;
    renderReflexUI();
  }

  function handleReflexTrigger() {
    if ((R.state === "finished" || R.state === "foul") && performance.now() < R.cooldownUntil) {
      return;
    }
    if (R.state === "idle" || R.state === "foul" || R.state === "roundResult") {
      startReflexWaiting();
      return;
    }
    if (R.state === "waiting") {
      clearReflexTimer();
      R.fouls += 1;
      R.state = "foul";
      R.cooldownUntil = performance.now() + 450;
      SoundFX.playInvalid();
      renderReflexUI();
      return;
    }
    if (R.state === "ready") {
      const ms = Math.max(1, Math.round(performance.now() - R.readyAt));
      R.readyAt = 0;
      R.lastMs = ms;
      R.rounds.push(ms);
      if (R.rounds.length < REFLEX_TOTAL_ROUNDS) {
        R.state = "roundResult";
        SoundFX.playMilestone();
        renderReflexUI();
      } else {
        finishReflexGame();
      }
      return;
    }
    if (R.state === "finished") {
      resetReflexGame();
      startReflexWaiting();
    }
  }

  // --- GAME 6: Coffee Pour — Precision Pour-Over Coffee Challenge ---
  const COFFEE_W = 880;
  const COFFEE_H = 440;
  const COFFEE_TOTAL_ROUNDS = 3;
  const COFFEE_INERTIA_SEC = 0.22;

  const coffeeCanvas = document.getElementById("coffeeCanvas");
  const kCtx = coffeeCanvas ? coffeeCanvas.getContext("2d") : null;

  const parsedCoffeeBest = parseFloat(safeStorageGet("pf_coffee_best", "0") || "0");
  const K = {
    state: "ready", // "ready" | "pouring" | "roundResult" | "finished"
    roundIdx: 0,
    target: 75.0,
    level: 0,
    kettleTilt: 0,
    flowRate: 0,
    holding: false,
    pointerHolding: false,
    keyHolding: false,
    pointerId: null,
    pointerSource: null,
    inertiaTimer: 0,
    settling: false,
    cooldownUntil: 0,
    overflowed: false,
    spillProgress: 0,
    spillDrops: [],
    wavePhase: 0,
    waveAmp: 0,
    foamHeight: 0,
    steamPhase: 0,
    pourSoundAccum: 0,
    rafId: 0,
    lastTs: 0,
    rounds: [],
    best: Number.isFinite(parsedCoffeeBest) && parsedCoffeeBest > 0 ? Math.min(100, parsedCoffeeBest) : 0,
    lastRoundBanner: "",
    lastSpec: null
  };

  function randomCoffeeTarget() {
    return Math.round((62 + Math.random() * 26) * 10) / 10;
  }

  function getCoffeeRank(avgAcc) {
    if (avgAcc >= 96.5) {
      return {
        tier: "S",
        title: "米其林手冲之神",
        quote: "误差比电子秤还小，这双手建议直接投保，手冲界没有你的对手。"
      };
    }
    if (avgAcc >= 90.0) {
      return {
        tier: "A",
        title: "精品咖啡主理人",
        quote: "控水如丝滑太极，街角开店日均排队三百号不是梦。"
      };
    }
    if (avgAcc >= 78.0) {
      return {
        tier: "B",
        title: "打工人续命咖啡师",
        quote: "虽然偶有手抖，但浓度刚好够把早九会议撑过去。"
      };
    }
    return {
      tier: "C",
      title: "桌面瀑布制造机",
      quote: "杯子装不下你的热情，建议先给吧台配一条吸水毛巾。"
    };
  }

  function syncCoffeeCanvasDpr() {
    if (!coffeeCanvas || !kCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(COFFEE_W * dpr);
    const targetH = Math.round(COFFEE_H * dpr);
    if (coffeeCanvas.width !== targetW || coffeeCanvas.height !== targetH) {
      coffeeCanvas.width = targetW;
      coffeeCanvas.height = targetH;
    }
    kCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stopCoffeeLoop() {
    if (K.rafId) {
      cancelAnimationFrame(K.rafId);
      K.rafId = 0;
    }
    K.lastTs = 0;
  }

  function ensureCoffeeLoop() {
    if (!K.rafId) {
      K.lastTs = 0;
      K.rafId = requestAnimationFrame(stepCoffee);
    }
  }

  function updateCoffeeHud() {
    const hud = document.getElementById("coffeeHud");
    if (!hud) return;
    const bestTxt = K.best > 0 ? K.best.toFixed(1) + "%" : "0.0%";
    if (K.state === "finished") {
      const avgAcc = K.rounds.length
        ? Math.round((K.rounds.reduce((s, r) => s + r.accuracy, 0) / K.rounds.length) * 10) / 10
        : 0;
      hud.textContent = "已完成 3 / 3 轮 · 平均精准度：" + avgAcc.toFixed(1) + "% · 最高：" + bestTxt;
      return;
    }
    const displayRound = Math.min(COFFEE_TOTAL_ROUNDS, K.roundIdx + 1);
    hud.textContent = "第 " + displayRound + " / " + COFFEE_TOTAL_ROUNDS + " 轮 · 目标：" + K.target.toFixed(1) + "% · 最高：" + bestTxt;
  }

  function renderCoffeeUI() {
    updateCoffeeHud();
    const pourBtn = document.getElementById("btnPourCoffee");
    if (pourBtn) {
      pourBtn.classList.toggle("is-pouring", K.holding && K.state === "pouring");
      if (K.state === "pouring") {
        pourBtn.textContent = K.holding ? "☕ 正在注水… 松手后有 0.22s 下落惯性" : "☕ 收水中… 等待空中水柱落稳";
      } else if (K.state === "roundResult") {
        pourBtn.textContent = "➡️ 点击或按 Space 进入第 " + (K.roundIdx + 2) + " / " + COFFEE_TOTAL_ROUNDS + " 轮";
      } else if (K.state === "finished") {
        pourBtn.textContent = "🔄 点击或按 Space 再来一局手冲挑战";
      } else {
        pourBtn.textContent = "☕ 按住倾倒手冲咖啡（或长按画布 / Space）";
      }
    }

    const roundsEl = document.getElementById("coffeeRounds");
    if (roundsEl) {
      roundsEl.innerHTML = "";
      for (let i = 0; i < COFFEE_TOTAL_ROUNDS; i++) {
        const pill = document.createElement("div");
        pill.className = "coffee-round-pill";
        const rec = K.rounds[i];
        let valTxt = "--";
        if (rec) {
          if (rec.overflowed) {
            pill.classList.add("is-spill");
            valTxt = "溢出 " + rec.accuracy.toFixed(1) + "%";
          } else if (rec.absErr <= 2.0) {
            pill.classList.add("is-perfect");
            const sign = rec.diff === 0 ? "±0.0%" : (rec.diff > 0 ? "+" : "") + rec.diff.toFixed(1) + "%";
            valTxt = sign + " (" + rec.accuracy.toFixed(1) + "%)";
          } else {
            pill.classList.add("is-done");
            const sign = rec.diff > 0 ? "+" + rec.diff.toFixed(1) + "%" : rec.diff.toFixed(1) + "%";
            valTxt = sign + " (" + rec.accuracy.toFixed(1) + "%)";
          }
        } else if (i === K.roundIdx && K.state !== "finished") {
          pill.classList.add("is-current");
          valTxt = "目标 " + K.target.toFixed(1) + "%";
        }
        pill.innerHTML =
          '<span class="coffee-round-idx">第 ' + (i + 1) + ' 轮</span>' +
          '<span class="coffee-round-val">' + valTxt + "</span>";
        roundsEl.appendChild(pill);
      }
    }
  }

  function prepareCoffeeRound(idx) {
    stopCoffeeLoop();
    K.state = "ready";
    K.roundIdx = idx;
    K.target = randomCoffeeTarget();
    K.level = 0;
    K.kettleTilt = 0;
    K.flowRate = 0;
    K.holding = false;
    K.pointerHolding = false;
    K.keyHolding = false;
    K.pointerId = null;
    K.pointerSource = null;
    K.inertiaTimer = 0;
    K.settling = false;
    K.cooldownUntil = 0;
    K.overflowed = false;
    K.spillProgress = 0;
    K.spillDrops = [];
    K.waveAmp = 0;
    K.foamHeight = 0;
    K.pourSoundAccum = 0;
    K.lastRoundBanner = "";
    renderCoffeeUI();
    drawCoffeeScene();
  }

  function resetCoffeeGame() {
    stopCoffeeLoop();
    K.rounds = [];
    K.lastSpec = null;
    K.settling = false;
    K.cooldownUntil = 0;
    const resEl = document.getElementById("coffeeResult");
    const posterBtn = document.getElementById("btnPosterCoffee");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;
    prepareCoffeeRound(0);
  }

  function cancelCoffeePourAndLoop() {
    if (K.pointerSource && K.pointerId != null) {
      try {
        if (typeof K.pointerSource.releasePointerCapture === "function") {
          if (typeof K.pointerSource.hasPointerCapture !== "function" || K.pointerSource.hasPointerCapture(K.pointerId)) {
            K.pointerSource.releasePointerCapture(K.pointerId);
          }
        }
      } catch (_) {}
    }
    K.holding = false;
    K.pointerHolding = false;
    K.keyHolding = false;
    K.pointerId = null;
    K.pointerSource = null;
    K.inertiaTimer = 0;
    K.settling = false;
    stopCoffeeLoop();
    if (K.state === "pouring" && !K.overflowed) {
      K.state = "ready";
      K.level = 0;
      K.kettleTilt = 0;
      K.flowRate = 0;
      K.waveAmp = 0;
      K.foamHeight = 0;
      K.lastRoundBanner = "";
    } else if (K.overflowed && K.spillProgress < 1) {
      K.spillProgress = 1;
      K.spillDrops = [];
      K.kettleTilt = 0;
      K.flowRate = 0;
      K.waveAmp = 0;
    }
    renderCoffeeUI();
    drawCoffeeScene();
  }

  function settleCoffeeRound(isOverflow) {
    K.settling = false;
    const now = performance.now();
    const finalLevel = Math.round(K.level * 10) / 10;
    const diff = Math.round((finalLevel - K.target) * 10) / 10;
    const absErr = Math.round(Math.abs(diff) * 10) / 10;
    let accuracy;
    if (isOverflow) {
      const penaltyErr = Math.min(100, (100 - K.target) + 25 + Math.max(0, finalLevel - 100));
      accuracy = Math.max(0, Math.round((100 - penaltyErr) * 10) / 10);
    } else {
      accuracy = Math.max(0, Math.min(100, Math.round((100 - absErr) * 10) / 10));
    }

    K.rounds.push({
      target: K.target,
      level: finalLevel,
      diff,
      absErr,
      accuracy,
      overflowed: isOverflow
    });

    if (isOverflow) {
      K.lastRoundBanner = "💦 溢出翻车！本轮精准度 " + accuracy.toFixed(1) + "%";
    } else {
      const signStr = diff === 0 ? "±0.0%" : (diff > 0 ? "+" : "") + diff.toFixed(1) + "%";
      const praise = absErr <= 1.0 ? "神仙控水！" : (absErr <= 3.5 ? "非常精准！" : (absErr <= 8.0 ? "还算稳妥" : "有点手抖"));
      K.lastRoundBanner = "偏差 " + signStr + " · " + praise;
    }

    if (K.rounds.length < COFFEE_TOTAL_ROUNDS) {
      K.state = "roundResult";
      K.cooldownUntil = now + 450;
      if (!isOverflow) SoundFX.playMilestone();
    } else {
      K.state = "finished";
      K.cooldownUntil = now + 650;
      const avgAcc = Math.round((K.rounds.reduce((s, r) => s + r.accuracy, 0) / COFFEE_TOTAL_ROUNDS) * 10) / 10;
      let isNewBest = false;
      if (avgAcc > K.best) {
        K.best = avgAcc;
        isNewBest = true;
        safeStorageSet("pf_coffee_best", K.best.toFixed(1));
      }
      const rk = getCoffeeRank(avgAcc);
      SoundFX.playReveal();

      const roundSummary = K.rounds
        .map((r, idx) => "R" + (idx + 1) + (r.overflowed ? "溢出" : (r.diff >= 0 ? "+" : "") + r.diff.toFixed(1) + "%"))
        .join(" · ");
      const spillCount = K.rounds.filter((r) => r.overflowed).length;
      K.lastSpec = {
        gameTitle: "☕ 精准手冲咖啡（Coffee Pour）",
        tier: rk.tier,
        bigMetric: avgAcc.toFixed(1) + "%",
        rankTitle: rk.title,
        subMetric: "三轮：" + roundSummary + " · 最高 " + K.best.toFixed(1) + "%",
        quote: rk.quote,
        filename: "coffee-pour-" + Math.round(avgAcc * 10)
      };

      const resEl = document.getElementById("coffeeResult");
      const posterBtn = document.getElementById("btnPosterCoffee");
      if (resEl) {
        resEl.hidden = false;
        const badgeExtra = isNewBest ? " · 🎉 新纪录" : "";
        const spillNote = spillCount > 0 ? "（溢出 " + spillCount + " 次）" : "（全程零溢出）";
        resEl.innerHTML =
          '<span class="rank-tag">' + rk.tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' +
          rk.title + "（平均精准度 " + avgAcc.toFixed(1) + "%" + badgeExtra +
          '）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + rk.quote + " " + spillNote + "</p>";
      }
      if (posterBtn) posterBtn.hidden = false;
    }

    renderCoffeeUI();
    drawCoffeeScene();
  }

  function beginCoffeePourInput(source) {
    if (performance.now() < K.cooldownUntil) return;
    if (K.settling) return;
    if (K.state === "roundResult") {
      SoundFX.playChoice();
      prepareCoffeeRound(K.roundIdx + 1);
      return;
    }
    if (K.state === "finished") {
      SoundFX.playChoice();
      resetCoffeeGame();
      return;
    }
    if (K.overflowed) return;
    if (source === "key") K.keyHolding = true;
    else K.pointerHolding = true;

    if (!K.holding && (K.state === "ready" || (K.state === "pouring" && !K.overflowed && !K.settling))) {
      K.state = "pouring";
      K.holding = true;
      K.inertiaTimer = 0;
      K.lastRoundBanner = "";
      ensureCoffeeLoop();
      renderCoffeeUI();
    }
  }

  function endCoffeePourInput(source) {
    if (source === "key") K.keyHolding = false;
    else if (source === "pointer") {
      K.pointerHolding = false;
      K.pointerId = null;
      K.pointerSource = null;
    } else {
      K.keyHolding = false;
      K.pointerHolding = false;
      K.pointerId = null;
      K.pointerSource = null;
    }

    const stillHolding = K.pointerHolding || K.keyHolding;
    if (!stillHolding && K.holding) {
      K.holding = false;
      if (K.state === "pouring" && !K.overflowed) {
        K.settling = true;
        K.inertiaTimer = COFFEE_INERTIA_SEC;
        ensureCoffeeLoop();
      }
      renderCoffeeUI();
    }
  }

  function drawCoffeeScene() {
    if (!coffeeCanvas || !kCtx) return;
    syncCoffeeCanvasDpr();
    const W = COFFEE_W;
    const H = COFFEE_H;
    kCtx.clearRect(0, 0, W, H);

    // 1. Warm editorial daylight café backdrop
    const bgGrad = kCtx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#FFFDF8");
    bgGrad.addColorStop(0.76, "#FAF4E7");
    bgGrad.addColorStop(1, "#F3E8D4");
    kCtx.fillStyle = bgGrad;
    kCtx.fillRect(0, 0, W, H);

    // Subtle warm window glow
    const sunGrad = kCtx.createRadialGradient(210, 95, 16, 210, 95, 220);
    sunGrad.addColorStop(0, "rgba(245, 200, 118, 0.22)");
    sunGrad.addColorStop(1, "rgba(245, 200, 118, 0)");
    kCtx.fillStyle = sunGrad;
    kCtx.fillRect(0, 0, W, 355);

    // Wooden coffee bar countertop
    const tableY = 354;
    kCtx.fillStyle = "#E8D7BC";
    kCtx.fillRect(0, tableY, W, H - tableY);
    kCtx.strokeStyle = "#CCB492";
    kCtx.lineWidth = 3;
    kCtx.beginPath();
    kCtx.moveTo(0, tableY);
    kCtx.lineTo(W, tableY);
    kCtx.stroke();

    // Subtle countertop grain lines
    kCtx.strokeStyle = "rgba(155, 118, 76, 0.16)";
    kCtx.lineWidth = 1.5;
    for (let gy = tableY + 18; gy < H; gy += 22) {
      kCtx.beginPath();
      kCtx.moveTo(24, gy);
      kCtx.lineTo(W - 24, gy);
      kCtx.stroke();
    }

    // Cup geometry
    const cupCx = 415;
    const cupW = 176;
    const cupH = 220;
    const cupLeft = cupCx - cupW / 2;
    const cupRight = cupCx + cupW / 2;
    const cupBottom = tableY - 4;
    const cupTop = cupBottom - cupH;

    // 2. Overflow puddle on countertop (behind coaster)
    if (K.overflowed && K.spillProgress > 0) {
      const p = K.spillProgress;
      kCtx.save();
      kCtx.fillStyle = "rgba(110, 48, 16, 0.72)";
      kCtx.beginPath();
      kCtx.ellipse(cupCx, tableY + 18, 92 + p * 120, 12 + p * 16, 0, 0, Math.PI * 2);
      kCtx.fill();
      kCtx.fillStyle = "rgba(166, 86, 36, 0.38)";
      kCtx.beginPath();
      kCtx.ellipse(cupCx - 35 * p, tableY + 22, 46 + p * 65, 6 + p * 8, 0, 0, Math.PI * 2);
      kCtx.fill();
      kCtx.restore();
    }

    // Cork coaster under glass
    kCtx.fillStyle = "#C9A172";
    kCtx.strokeStyle = "#8C633B";
    kCtx.lineWidth = 2;
    kCtx.beginPath();
    kCtx.ellipse(cupCx, cupBottom + 4, cupW * 0.62, 11, 0, 0, Math.PI * 2);
    kCtx.fill();
    kCtx.stroke();

    // 3. Glass interior & coffee liquid (clipped inside glass)
    const clampedLevel = Math.max(0, Math.min(102, K.level));
    const liquidTopY = cupBottom - (clampedLevel / 100) * cupH;

    kCtx.save();
    kCtx.beginPath();
    kCtx.moveTo(cupLeft + 6, cupTop + 4);
    kCtx.lineTo(cupLeft + 14, cupBottom - 8);
    kCtx.quadraticCurveTo(cupCx, cupBottom + 4, cupRight - 14, cupBottom - 8);
    kCtx.lineTo(cupRight - 6, cupTop + 4);
    kCtx.closePath();
    kCtx.fillStyle = "rgba(255, 255, 255, 0.52)";
    kCtx.fill();
    kCtx.clip();

    if (clampedLevel > 0.2) {
      // Coffee body with waving top surface
      const coffeeGrad = kCtx.createLinearGradient(0, liquidTopY, 0, cupBottom);
      coffeeGrad.addColorStop(0, "#B86628");
      coffeeGrad.addColorStop(0.38, "#7D3C17");
      coffeeGrad.addColorStop(1, "#4B200A");

      kCtx.beginPath();
      kCtx.moveTo(cupLeft, cupBottom + 10);
      for (let x = cupLeft; x <= cupRight; x += 6) {
        const wave = Math.sin(x * 0.048 + K.wavePhase) * K.waveAmp +
          Math.cos(x * 0.085 - K.wavePhase * 1.3) * (K.waveAmp * 0.35);
        kCtx.lineTo(x, liquidTopY + wave);
      }
      kCtx.lineTo(cupRight, cupBottom + 10);
      kCtx.closePath();
      kCtx.fillStyle = coffeeGrad;
      kCtx.fill();

      // Rising crema / milk foam layer
      if (K.foamHeight > 0.6) {
        const foamH = Math.min(18, K.foamHeight);
        const foamGrad = kCtx.createLinearGradient(0, liquidTopY - foamH, 0, liquidTopY + 5);
        foamGrad.addColorStop(0, "#F9ECDA");
        foamGrad.addColorStop(0.65, "#E8C699");
        foamGrad.addColorStop(1, "rgba(196, 126, 62, 0.65)");

        kCtx.beginPath();
        for (let x = cupLeft; x <= cupRight; x += 6) {
          const wave = Math.sin(x * 0.048 + K.wavePhase) * K.waveAmp;
          const yTop = liquidTopY - foamH + wave * 0.85;
          if (x === cupLeft) kCtx.moveTo(x, yTop);
          else kCtx.lineTo(x, yTop);
        }
        for (let x = cupRight; x >= cupLeft; x -= 6) {
          const wave = Math.sin(x * 0.048 + K.wavePhase) * K.waveAmp;
          kCtx.lineTo(x, liquidTopY + 3 + wave);
        }
        kCtx.closePath();
        kCtx.fillStyle = foamGrad;
        kCtx.fill();

        // Micro-bubbles inside crema
        kCtx.fillStyle = "rgba(255, 252, 245, 0.72)";
        for (let b = 0; b < 7; b++) {
          const bx = cupLeft + 24 + ((b * 23 + Math.sin(K.wavePhase * 0.6 + b) * 6) % (cupW - 48));
          const by = liquidTopY - foamH * 0.45 + Math.sin(bx * 0.048 + K.wavePhase) * K.waveAmp * 0.6;
          kCtx.beginPath();
          kCtx.arc(bx, by, 1.8 + (b % 3) * 0.8, 0, Math.PI * 2);
          kCtx.fill();
        }
      }
    }
    kCtx.restore();

    // 4. Target dashed graduation mark
    const targetY = cupBottom - (K.target / 100) * cupH;
    const tagX = cupLeft - 176;
    const tagY = targetY - 15;
    kCtx.save();
    kCtx.strokeStyle = "#D9483B";
    kCtx.lineWidth = 2.6;
    kCtx.setLineDash([7, 5]);
    kCtx.beginPath();
    kCtx.moveTo(tagX + 122, targetY);
    kCtx.lineTo(cupRight + 14, targetY);
    kCtx.stroke();
    kCtx.setLineDash([]);

    // Target pill label on left (clear of glass handle)
    kCtx.fillStyle = "#FDECEB";
    kCtx.strokeStyle = "#D9483B";
    kCtx.lineWidth = 2;
    kCtx.beginPath();
    kCtx.roundRect ? kCtx.roundRect(tagX, tagY, 122, 30, 15) : kCtx.rect(tagX, tagY, 122, 30);
    kCtx.fill();
    kCtx.stroke();

    kCtx.fillStyle = "#D9483B";
    kCtx.font = "bold 14px ui-monospace, Menlo, sans-serif";
    kCtx.textAlign = "center";
    kCtx.fillText("目标 " + K.target.toFixed(1) + "%", tagX + 61, targetY + 5);
    kCtx.textAlign = "left";
    kCtx.restore();

    // 5. Glass server outline, handle, specular highlight & ticks
    kCtx.save();
    // Glass handle on left
    kCtx.strokeStyle = "#6B7280";
    kCtx.lineWidth = 6;
    kCtx.beginPath();
    kCtx.moveTo(cupLeft + 9, cupTop + 42);
    kCtx.bezierCurveTo(cupLeft - 38, cupTop + 44, cupLeft - 34, cupBottom - 44, cupLeft + 13, cupBottom - 48);
    kCtx.stroke();

    // Outer glass wall
    kCtx.strokeStyle = "#1C2029";
    kCtx.lineWidth = 3.2;
    kCtx.beginPath();
    kCtx.moveTo(cupLeft + 4, cupTop);
    kCtx.lineTo(cupLeft + 12, cupBottom - 6);
    kCtx.quadraticCurveTo(cupCx, cupBottom + 6, cupRight - 12, cupBottom - 6);
    kCtx.lineTo(cupRight - 4, cupTop);
    kCtx.stroke();

    // Top glass rim ellipse
    kCtx.beginPath();
    kCtx.ellipse(cupCx, cupTop, cupW / 2 - 4, 8, 0, 0, Math.PI * 2);
    kCtx.strokeStyle = "#1C2029";
    kCtx.lineWidth = 2.6;
    kCtx.stroke();

    // Left glass highlight reflection
    kCtx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    kCtx.lineWidth = 4;
    kCtx.lineCap = "round";
    kCtx.beginPath();
    kCtx.moveTo(cupLeft + 22, cupTop + 26);
    kCtx.lineTo(cupLeft + 27, cupBottom - 26);
    kCtx.stroke();

    // Graduation ticks (20%, 40%, 60%, 80%, 100%)
    kCtx.strokeStyle = "rgba(28, 32, 41, 0.38)";
    kCtx.fillStyle = "#6B7280";
    kCtx.font = "bold 11px ui-monospace, Menlo, sans-serif";
    kCtx.lineWidth = 1.6;
    for (let pct = 20; pct <= 100; pct += 20) {
      const ty = cupBottom - (pct / 100) * cupH;
      kCtx.beginPath();
      kCtx.moveTo(cupRight - 22, ty);
      kCtx.lineTo(cupRight - 10, ty);
      kCtx.stroke();
      kCtx.fillText(pct + "%", cupRight + 10, ty + 4);
    }
    kCtx.restore();

    // 6. Hand-drawn gooseneck pour-over kettle + amber coffee stream
    const pivotX = 640;
    const pivotY = 128;
    const tiltRad = -K.kettleTilt * 0.56;

    // Spout tip position in world coordinates
    const spoutLocalX = -152;
    const spoutLocalY = -22;
    const cosT = Math.cos(tiltRad);
    const sinT = Math.sin(tiltRad);
    const spoutWorldX = pivotX + spoutLocalX * cosT - spoutLocalY * sinT;
    const spoutWorldY = pivotY + spoutLocalX * sinT + spoutLocalY * cosT;

    // Amber coffee stream (during active pour AND 0.22s inertia fall)
    if (K.flowRate > 0.35 && !K.overflowed) {
      const streamRatio = Math.max(0.18, Math.min(1, K.flowRate / 30));
      const landingX = cupCx + 8;
      const landingY = Math.min(cupBottom - 6, Math.max(cupTop + 4, liquidTopY));

      kCtx.save();
      kCtx.lineCap = "round";
      kCtx.strokeStyle = "#8C4218";
      kCtx.lineWidth = 3 + streamRatio * 7.5;
      kCtx.beginPath();
      kCtx.moveTo(spoutWorldX, spoutWorldY);
      kCtx.quadraticCurveTo(spoutWorldX - 38, (spoutWorldY + landingY) * 0.48, landingX, landingY);
      kCtx.stroke();

      // Inner amber highlight core
      kCtx.strokeStyle = "#E49B4C";
      kCtx.lineWidth = 1.4 + streamRatio * 2.6;
      kCtx.beginPath();
      kCtx.moveTo(spoutWorldX, spoutWorldY);
      kCtx.quadraticCurveTo(spoutWorldX - 38, (spoutWorldY + landingY) * 0.48, landingX, landingY);
      kCtx.stroke();

      // Surface splash ripple ring
      kCtx.strokeStyle = "rgba(249, 236, 218, 0.85)";
      kCtx.lineWidth = 2;
      kCtx.beginPath();
      kCtx.ellipse(landingX, landingY, 10 + Math.sin(K.wavePhase) * 4, 3.5, 0, 0, Math.PI * 2);
      kCtx.stroke();
      kCtx.restore();
    }

    // Draw Gooseneck Kettle pivoted at (pivotX, pivotY)
    kCtx.save();
    kCtx.translate(pivotX, pivotY);
    kCtx.rotate(tiltRad);

    // Rising steam wisps above kettle lid
    kCtx.strokeStyle = "rgba(180, 162, 138, 0.42)";
    kCtx.lineWidth = 2.2;
    kCtx.lineCap = "round";
    for (let s = -1; s <= 1; s++) {
      const sx = s * 16;
      const sway = Math.sin(K.steamPhase + s * 1.4) * 6;
      kCtx.beginPath();
      kCtx.moveTo(sx, -54);
      kCtx.quadraticCurveTo(sx + sway, -72, sx - sway * 0.6, -88);
      kCtx.stroke();
    }

    // Gooseneck spout (graceful S-curve)
    kCtx.strokeStyle = "#1C2029";
    kCtx.lineWidth = 10;
    kCtx.lineCap = "round";
    kCtx.beginPath();
    kCtx.moveTo(-46, 28);
    kCtx.bezierCurveTo(-96, 26, -110, -24, spoutLocalX, spoutLocalY);
    kCtx.stroke();
    kCtx.strokeStyle = "#485163";
    kCtx.lineWidth = 5;
    kCtx.beginPath();
    kCtx.moveTo(-46, 28);
    kCtx.bezierCurveTo(-96, 26, -110, -24, spoutLocalX, spoutLocalY);
    kCtx.stroke();

    // Ergonomic handle on right
    kCtx.strokeStyle = "#1C2029";
    kCtx.lineWidth = 8;
    kCtx.beginPath();
    kCtx.moveTo(46, -24);
    kCtx.bezierCurveTo(96, -24, 98, 42, 48, 38);
    kCtx.stroke();

    // Matte charcoal kettle body (trapezoid)
    kCtx.fillStyle = "#2E3440";
    kCtx.strokeStyle = "#1C2029";
    kCtx.lineWidth = 3.2;
    kCtx.beginPath();
    kCtx.moveTo(-42, -38);
    kCtx.lineTo(42, -38);
    kCtx.lineTo(54, 46);
    kCtx.lineTo(-54, 46);
    kCtx.closePath();
    kCtx.fill();
    kCtx.stroke();

    // Warm metallic vertical highlight on kettle body
    kCtx.fillStyle = "rgba(255, 255, 255, 0.14)";
    kCtx.beginPath();
    kCtx.moveTo(-26, -34);
    kCtx.lineTo(-10, -34);
    kCtx.lineTo(-16, 42);
    kCtx.lineTo(-34, 42);
    kCtx.closePath();
    kCtx.fill();

    // Lid & wooden/brass knob
    kCtx.fillStyle = "#3E4656";
    kCtx.beginPath();
    kCtx.ellipse(0, -38, 42, 7, 0, 0, Math.PI * 2);
    kCtx.fill();
    kCtx.stroke();
    kCtx.fillStyle = "#C47A0A";
    kCtx.beginPath();
    kCtx.arc(0, -48, 8, 0, Math.PI * 2);
    kCtx.fill();
    kCtx.stroke();
    kCtx.restore();

    // 7. Overflow droplets arcing onto tabletop
    if (K.overflowed && K.spillProgress < 1 && K.spillDrops.length > 0) {
      const p = K.spillProgress;
      kCtx.save();
      kCtx.fillStyle = "#7D3C17";
      for (const d of K.spillDrops) {
        const dx = d.x0 + d.vx * p;
        const dy = d.y0 + d.vy * p + 0.5 * 360 * p * p;
        if (dy <= tableY + 26) {
          kCtx.beginPath();
          kCtx.arc(dx, dy, d.r * (1 - p * 0.3), 0, Math.PI * 2);
          kCtx.fill();
        }
      }
      kCtx.restore();
    }

    // 8. Live level readout & round feedback banner
    kCtx.fillStyle = K.overflowed ? "#D9483B" : "#1C2029";
    kCtx.font = "bold 28px ui-monospace, Menlo, sans-serif";
    kCtx.fillText(Math.min(108, K.level).toFixed(1) + "%", 34, 48);

    kCtx.fillStyle = "#6B7280";
    kCtx.font = "bold 13px -apple-system, PingFang SC, sans-serif";
    const statusLine = K.overflowed
      ? "💦 液面超过 100% 触发溢出翻车"
      : (K.holding ? "倾角注水中 · 提前松手预留 0.22s 惯性" : (K.inertiaTimer > 0 ? "水柱惯性下落中…" : "长按下方按钮、画布或 Space 键倾倒"));
    kCtx.fillText(statusLine, 34, 72);

    if (K.lastRoundBanner) {
      kCtx.save();
      kCtx.fillStyle = K.overflowed ? "#FDECEB" : "#E5F6EF";
      kCtx.strokeStyle = K.overflowed ? "#D9483B" : "#167F5C";
      kCtx.lineWidth = 2;
      const bw = 310;
      const bh = 36;
      const bx = 34;
      const by = 88;
      kCtx.beginPath();
      kCtx.roundRect ? kCtx.roundRect(bx, by, bw, bh, 12) : kCtx.rect(bx, by, bw, bh);
      kCtx.fill();
      kCtx.stroke();
      kCtx.fillStyle = K.overflowed ? "#D9483B" : "#167F5C";
      kCtx.font = "bold 14.5px -apple-system, PingFang SC, sans-serif";
      kCtx.fillText(K.lastRoundBanner, bx + 14, by + 23, bw - 28);
      kCtx.restore();
    }
  }

  function stepCoffee(ts) {
    let dt = 1 / 60;
    if (K.lastTs && ts > K.lastTs) {
      dt = Math.max(0.001, Math.min(0.05, (ts - K.lastTs) / 1000));
    }
    K.lastTs = ts;

    const targetTilt = K.holding && K.state === "pouring" && !K.overflowed ? 1 : 0;
    K.kettleTilt += (targetTilt - K.kettleTilt) * Math.min(1, dt * 10);

    if (K.holding && K.state === "pouring" && !K.overflowed) {
      K.flowRate = 30 * Math.pow(Math.max(0, K.kettleTilt), 1.15);
      K.level += K.flowRate * dt;
      K.waveAmp = Math.min(8.5, K.waveAmp + dt * 22);
      K.foamHeight = Math.min(16, K.foamHeight + dt * 10.5 * K.kettleTilt);
      K.pourSoundAccum += dt;
      if (K.pourSoundAccum >= 0.11 && K.kettleTilt > 0.18) {
        K.pourSoundAccum = 0;
        SoundFX.playCoffeePourPulse(Math.min(1, K.level / 100));
      }
    } else if (K.state === "pouring" && !K.overflowed && K.inertiaTimer > 0) {
      K.inertiaTimer = Math.max(0, K.inertiaTimer - dt);
      const ratio = K.inertiaTimer / COFFEE_INERTIA_SEC;
      K.flowRate = 24 * ratio * ratio;
      K.level += K.flowRate * dt;
      K.waveAmp = Math.max(1.8, K.waveAmp * Math.pow(0.92, dt * 60));
      K.foamHeight = Math.min(18, K.foamHeight + dt * 4 * ratio);
    } else {
      K.flowRate = 0;
      K.waveAmp *= Math.pow(0.9, dt * 60);
    }

    K.wavePhase += dt * (K.flowRate > 1 ? 11.5 : 5.5);
    K.steamPhase += dt * 2.4;

    if (K.state === "pouring" && !K.overflowed && K.level > 100) {
      if (K.pointerSource && K.pointerId != null) {
        try {
          if (typeof K.pointerSource.releasePointerCapture === "function") {
            if (typeof K.pointerSource.hasPointerCapture !== "function" || K.pointerSource.hasPointerCapture(K.pointerId)) {
              K.pointerSource.releasePointerCapture(K.pointerId);
            }
          }
        } catch (_) {}
      }
      K.overflowed = true;
      K.holding = false;
      K.pointerHolding = false;
      K.keyHolding = false;
      K.pointerId = null;
      K.pointerSource = null;
      K.settling = false;
      K.inertiaTimer = 0;
      K.spillProgress = 0.01;
      K.spillDrops = [];
      for (let i = 0; i < 14; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        K.spillDrops.push({
          x0: 415 + dir * (78 + Math.random() * 10),
          y0: 132 + Math.random() * 10,
          vx: dir * (48 + Math.random() * 115),
          vy: -(35 + Math.random() * 85),
          r: 3 + Math.random() * 3.5
        });
      }
      SoundFX.playInvalid();
      settleCoffeeRound(true);
    } else if (K.state === "pouring" && !K.overflowed && !K.holding && K.inertiaTimer <= 0) {
      settleCoffeeRound(false);
    }

    if (K.overflowed && K.spillProgress < 1) {
      K.spillProgress = Math.min(1, K.spillProgress + dt * 1.8);
      if (K.spillProgress >= 1) {
        K.spillDrops = [];
      }
    }

    drawCoffeeScene();
    updateCoffeeHud();

    const shouldKeepRunning =
      K.state === "pouring" ||
      K.kettleTilt > 0.015 ||
      K.waveAmp > 0.25 ||
      (K.overflowed && K.spillProgress < 1);
    if (shouldKeepRunning) {
      K.rafId = requestAnimationFrame(stepCoffee);
    } else {
      K.kettleTilt = 0;
      K.waveAmp = 0;
      stopCoffeeLoop();
      drawCoffeeScene();
    }
  }

  // --- GAME 7: Blind 10.00s — 10.00s Blind Stopwatch Challenge ---
  const BLIND10_TARGET_MS = 10000;
  const BLIND10_HIDE_MS = 3000;
  const BLIND10_TIMEOUT_MS = 20000;
  const BLIND10_COOLDOWN_MS = 550;
  const BLIND10_MIN_STOP_MS = 250;
  const BLIND10_MAX_HISTORY = 5;

  const B = {
    state: "idle", // idle | running | finished
    startAt: 0,
    rafId: 0,
    lastTickSec: 0,
    blinded: false,
    cooldownUntil: 0,
    bestErrMs: (() => {
      const str = safeStorageGet("pf_blind10_best", "");
      if (str === "" || str === null) return null;
      const raw = Number(str);
      return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : null;
    })(),
    attempts: 0,
    history: [],
    lastElapsedMs: null,
    lastAbsErrMs: null,
    lastSignedErrMs: null,
    lastTimedOut: false,
    lastSpec: null
  };

  function getBlind10Rank(absErrMs) {
    if (absErrMs <= 80) {
      return {
        tier: "S",
        title: "人形原子钟",
        quote: "脑内自带铯原子振荡器，误差不足眨眼三分之一，建议去格林尼治天文台上班。"
      };
    }
    if (absErrMs <= 220) {
      return {
        tier: "A",
        title: "绝对节拍大师",
        quote: "心中默数稳如节拍器，十秒盲测丝毫不慌，卡点天选之子非你莫属。"
      };
    }
    if (absErrMs <= 500) {
      return {
        tier: "B",
        title: "稳健卡点人类",
        quote: "生物钟在线且情绪稳定，再微调半拍就能冲进原子钟殿堂。"
      };
    }
    return {
      tier: "C",
      title: "时间管理随缘侠",
      quote: "你的十秒充满艺术弹性，主打一个活在当下、不被秒针绑架。"
    };
  }

  function formatBlind10Sec(ms) {
    const sec = Math.max(0, ms) / 1000;
    return sec.toFixed(2).padStart(5, "0");
  }

  function formatBlind10SignedErr(signedErrMs) {
    if (signedErrMs === 0) return "±0.00s";
    const sign = signedErrMs > 0 ? "+" : "-";
    return sign + (Math.abs(signedErrMs) / 1000).toFixed(2) + "s";
  }

  function stopBlind10Loop() {
    if (B.rafId) {
      cancelAnimationFrame(B.rafId);
      B.rafId = 0;
    }
  }

  function focusBlind10Pad() {
    const padEl = document.getElementById("blind10Pad");
    if (!padEl) return;
    try {
      padEl.focus({ preventScroll: true });
    } catch (_) {
      try {
        padEl.focus();
      } catch (__) {}
    }
  }

  function cancelBlind10IfRunning() {
    stopBlind10Loop();
    if (B.state === "running") {
      B.state = "idle";
      B.startAt = 0;
      B.lastTickSec = 0;
      B.blinded = false;
      renderBlind10UI();
    }
  }

  function renderBlind10History() {
    const histEl = document.getElementById("blind10History");
    if (!histEl) return;
    histEl.innerHTML = "";
    const validHistory = B.history.filter((item) => !item.timedOut);
    const bestInHistory = validHistory.length > 0
      ? Math.min.apply(null, validHistory.map((item) => item.absErrMs))
      : null;

    for (let i = 0; i < BLIND10_MAX_HISTORY; i++) {
      const pill = document.createElement("div");
      const rec = B.history[i];
      let cls = "blind10-pill";
      if (rec) {
        if (rec.timedOut) {
          cls += " is-timeout";
        } else if (bestInHistory !== null && rec.absErrMs === bestInHistory) {
          cls += " is-best";
        } else {
          cls += " is-done";
        }
      }
      pill.className = cls;

      const idxSpan = document.createElement("span");
      idxSpan.className = "blind10-pill-idx";
      idxSpan.textContent = rec ? ("#" + rec.attemptNo + " · " + rec.tier) : ("#" + (i + 1));

      const valSpan = document.createElement("span");
      valSpan.className = "blind10-pill-val";
      valSpan.textContent = rec
        ? (rec.timedOut ? "超时 20s" : formatBlind10SignedErr(rec.signedErrMs))
        : "--";

      pill.appendChild(idxSpan);
      pill.appendChild(valSpan);
      histEl.appendChild(pill);
    }
  }

  function updateBlind10LiveClock(elapsedMs) {
    const clockEl = document.getElementById("blind10Clock");
    const meterFillEl = document.getElementById("blind10MeterFill");
    if (clockEl) clockEl.textContent = formatBlind10Sec(elapsedMs) + " s";
    if (meterFillEl) {
      const pct = Math.max(0, Math.min(100, (elapsedMs / BLIND10_HIDE_MS) * 100));
      meterFillEl.style.width = pct.toFixed(1) + "%";
    }
  }

  function renderBlind10UI(liveElapsedMs) {
    const hudEl = document.getElementById("blind10Hud");
    const padEl = document.getElementById("blind10Pad");
    const badgeEl = document.getElementById("blind10Badge");
    const clockEl = document.getElementById("blind10Clock");
    const subEl = document.getElementById("blind10Sub");
    const meterFillEl = document.getElementById("blind10MeterFill");

    const bestText = B.bestErrMs !== null ? "±" + B.bestErrMs + " ms" : "-- ms";
    if (hudEl) {
      hudEl.textContent = "最佳误差：" + bestText + " · 历史次数：" + B.attempts + " 次";
    }

    if (padEl) {
      padEl.classList.remove("is-idle", "is-running", "is-blind", "is-finished", "is-timeout");
      if (B.state === "running") {
        const ms = typeof liveElapsedMs === "number" ? liveElapsedMs : 0;
        if (ms >= BLIND10_HIDE_MS || B.blinded) {
          padEl.classList.add("is-blind");
          if (badgeEl) badgeEl.textContent = "BLIND MODE · 盲测遮罩中";
          if (clockEl) clockEl.textContent = "??.?? s";
          if (subEl) subEl.textContent = "??.?? s · 凭直觉默数，觉得满 10.00 秒立刻点击或按 Space / Enter 急停！";
          if (meterFillEl) meterFillEl.style.width = "100%";
        } else {
          padEl.classList.add("is-running");
          if (badgeEl) badgeEl.textContent = "RUNNING · 前 3 秒节拍校准";
          if (clockEl) clockEl.textContent = formatBlind10Sec(ms) + " s";
          if (subEl) subEl.textContent = "记住每秒节奏，3.00 秒后数字将隐藏进入盲测态";
          if (meterFillEl) {
            const pct = Math.max(0, Math.min(100, (ms / BLIND10_HIDE_MS) * 100));
            meterFillEl.style.width = pct.toFixed(1) + "%";
          }
        }
      } else if (B.state === "finished" && B.lastElapsedMs !== null) {
        const rk = getBlind10Rank(B.lastAbsErrMs || 0);
        padEl.classList.add(B.lastTimedOut ? "is-timeout" : "is-finished");
        if (badgeEl) {
          badgeEl.textContent = B.lastTimedOut
            ? "TIMEOUT · 超过 20.00 秒自动结算"
            : (rk.tier + " 级 · " + rk.title);
        }
        if (clockEl) clockEl.textContent = formatBlind10Sec(B.lastElapsedMs) + " s";
        if (subEl) {
          const signedTxt = formatBlind10SignedErr(B.lastSignedErrMs || 0);
          subEl.textContent = "误差 " + signedTxt + "（±" + B.lastAbsErrMs + " ms）· 点击面板或按 Space / Enter 再来一次";
        }
        if (meterFillEl) {
          const ratio = Math.max(0, Math.min(100, (B.lastElapsedMs / BLIND10_TARGET_MS) * 100));
          meterFillEl.style.width = ratio.toFixed(1) + "%";
        }
      } else {
        padEl.classList.add("is-idle");
        if (badgeEl) badgeEl.textContent = "READY · 目标 10.00 秒";
        if (clockEl) clockEl.textContent = "00.00 s";
        if (subEl) subEl.textContent = "点击面板或按 Space / Enter 启动停表，3.00 秒后进入盲测默数";
        if (meterFillEl) meterFillEl.style.width = "0%";
      }
    }

    renderBlind10History();
  }

  function finishBlind10(rawElapsedMs, timedOut) {
    stopBlind10Loop();
    const elapsedMs = Math.max(0, Math.min(BLIND10_TIMEOUT_MS, rawElapsedMs));
    const absErrMs = Math.round(Math.abs(elapsedMs - 10000));
    const signedErrMs = Math.round(elapsedMs - 10000);
    const rk = getBlind10Rank(absErrMs);

    B.state = "finished";
    B.startAt = 0;
    B.blinded = false;
    B.cooldownUntil = performance.now() + BLIND10_COOLDOWN_MS;
    B.attempts += 1;
    B.lastElapsedMs = elapsedMs;
    B.lastAbsErrMs = absErrMs;
    B.lastSignedErrMs = signedErrMs;
    B.lastTimedOut = Boolean(timedOut);

    const isNewBest = !timedOut && (B.bestErrMs === null || absErrMs < B.bestErrMs);
    if (isNewBest) {
      B.bestErrMs = absErrMs;
      safeStorageSet("pf_blind10_best", String(absErrMs));
    }

    B.history.push({
      attemptNo: B.attempts,
      elapsedMs,
      absErrMs,
      signedErrMs,
      tier: rk.tier,
      timedOut: Boolean(timedOut)
    });
    if (B.history.length > BLIND10_MAX_HISTORY) {
      B.history.shift();
    }

    if (timedOut) {
      SoundFX.playInvalid();
    } else {
      SoundFX.playReveal();
    }

    const signedStr = formatBlind10SignedErr(signedErrMs);
    const stopSecStr = formatBlind10Sec(elapsedMs) + " s";
    const bestStr = B.bestErrMs !== null ? "±" + B.bestErrMs + " ms" : "-- ms";
    B.lastSpec = {
      gameTitle: "⏱ 10.00 秒盲按停表（Blind 10.00s）",
      tier: rk.tier,
      bigMetric: stopSecStr,
      rankTitle: rk.title,
      subMetric: "误差 " + signedStr + "（±" + absErrMs + " ms）· 个人最佳 " + bestStr,
      quote: rk.quote,
      filename: "blind10-" + absErrMs + "ms"
    };

    const resEl = document.getElementById("blind10Result");
    const posterBtn = document.getElementById("btnPosterBlind10");
    if (resEl) {
      resEl.hidden = false;
      const badgeExtra = isNewBest ? " · 🎉 新纪录" : "";
      const timeoutNote = timedOut ? "（已触发 20.00 秒超时保护）" : "";
      resEl.innerHTML =
        '<span class="rank-tag">' + rk.tier + ' 级</span> <strong style="font-size:17px;margin-left:6px">' +
        rk.title + "（停在 " + stopSecStr + " / 误差 " + signedStr + " · ±" + absErrMs + " ms" + badgeExtra +
        '）</strong><p style="margin:8px 0 0;color:var(--ink-soft)">' + rk.quote + " " + timeoutNote + "</p>";
    }
    if (posterBtn) posterBtn.hidden = false;
    renderBlind10UI();
  }

  function stepBlind10() {
    if (B.state !== "running") {
      stopBlind10Loop();
      return;
    }
    const elapsedMs = Math.max(0, performance.now() - B.startAt);
    if (elapsedMs >= BLIND10_TIMEOUT_MS) {
      finishBlind10(BLIND10_TIMEOUT_MS, true);
      return;
    }

    if (elapsedMs < BLIND10_HIDE_MS) {
      const sec = Math.floor(elapsedMs / 1000);
      if (sec >= 1 && sec <= 3 && sec > B.lastTickSec) {
        B.lastTickSec = sec;
        SoundFX.playBlindTick(sec);
      }
      updateBlind10LiveClock(elapsedMs);
    } else if (!B.blinded) {
      if (B.lastTickSec < 3) {
        B.lastTickSec = 3;
        SoundFX.playBlindTick(3);
      }
      B.blinded = true;
      renderBlind10UI(elapsedMs);
    }

    if (B.state === "running") {
      B.rafId = requestAnimationFrame(stepBlind10);
    }
  }

  function startBlind10() {
    stopBlind10Loop();
    B.state = "running";
    B.startAt = performance.now();
    B.lastTickSec = 0;
    B.blinded = false;
    B.lastTimedOut = false;
    B.lastSpec = null;
    const resEl = document.getElementById("blind10Result");
    const posterBtn = document.getElementById("btnPosterBlind10");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;
    SoundFX.playChoice();
    renderBlind10UI(0);
    B.rafId = requestAnimationFrame(stepBlind10);
  }

  function resetBlind10Game() {
    stopBlind10Loop();
    B.state = "idle";
    B.startAt = 0;
    B.lastTickSec = 0;
    B.blinded = false;
    B.cooldownUntil = 0;
    B.lastElapsedMs = null;
    B.lastAbsErrMs = null;
    B.lastSignedErrMs = null;
    B.lastTimedOut = false;
    B.lastSpec = null;
    const resEl = document.getElementById("blind10Result");
    const posterBtn = document.getElementById("btnPosterBlind10");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;
    renderBlind10UI();
  }

  function handleBlind10Trigger() {
    if (B.state === "finished" && performance.now() < B.cooldownUntil) {
      return;
    }
    if (B.state === "idle" || B.state === "finished") {
      startBlind10();
      return;
    }
    if (B.state === "running") {
      const elapsedMs = Math.max(0, performance.now() - B.startAt);
      if (elapsedMs < BLIND10_MIN_STOP_MS) {
        return;
      }
      finishBlind10(elapsedMs, elapsedMs >= BLIND10_TIMEOUT_MS);
    }
  }

  // --- GAME 8: Perfect Cake Slicer — One-Cut Equal Dessert Challenge ---
  const CAKE_TOTAL_ROUNDS = 3;
  const CAKE_W = 880;
  const CAKE_H = 440;
  const CAKE_MIN_SLICE_LEN = 40;
  const CAKE_MIN_AREA_PCT = 0.5;
  const CAKE_ANIM_SLIDE_MS = 420;
  const CAKE_ANIM_TOTAL_MS = 1180;

  const CAKE_SHAPES = [
    {
      id: "strawberry-crepe",
      name: "草莓千层角",
      subtitle: "法式手绘奶油千层",
      fill: "#FFF4E3",
      innerFill: "#FFE8CF",
      crust: "#D98A4E",
      cutEdge: "#F8D2A4",
      poly: [
        { x: 285, y: 255 },
        { x: 348, y: 128 },
        { x: 492, y: 92 },
        { x: 608, y: 152 },
        { x: 618, y: 266 },
        { x: 510, y: 344 },
        { x: 355, y: 336 }
      ],
      decorate(ctx) {
        // Soft crepe ribbon swirls
        ctx.strokeStyle = "rgba(217, 138, 78, 0.22)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(455, 222, 130, 86, -0.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(455, 222, 86, 56, -0.15, 0, Math.PI * 2);
        ctx.stroke();

        // Whipped cream rosettes
        const rosettes = [
          { x: 375, y: 182, r: 20 },
          { x: 528, y: 175, r: 22 },
          { x: 472, y: 288, r: 21 },
          { x: 365, y: 276, r: 17 }
        ];
        rosettes.forEach((p) => {
          ctx.fillStyle = "#FFFDF9";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#EAD8C0";
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        // Ruby strawberry slices
        const berries = [
          { x: 446, y: 196, r: 22, rot: -0.3 },
          { x: 544, y: 248, r: 19, rot: 0.45 },
          { x: 392, y: 242, r: 17, rot: 0.2 }
        ];
        berries.forEach((b) => {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillStyle = "#D9483B";
          ctx.beginPath();
          ctx.ellipse(0, 0, b.r, b.r * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FAD2CE";
          ctx.beginPath();
          ctx.ellipse(-2, 0, b.r * 0.42, b.r * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFF6CC";
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * b.r * 0.62, Math.sin(ang) * b.r * 0.48, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });

        // Mint leaf & pistachio crumbs
        ctx.fillStyle = "#167F5C";
        ctx.beginPath();
        ctx.ellipse(478, 174, 15, 7, -0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#8BB86D";
        [[415, 145], [512, 212], [435, 312], [568, 202], [335, 224]].forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    {
      id: "matcha-basque",
      name: "抹茶巴斯克圆块",
      subtitle: "焦香宇治抹茶芝士",
      fill: "#DCE7C8",
      innerFill: "#C7DAA8",
      crust: "#7B4A23",
      cutEdge: "#B9CE93",
      poly: [
        { x: 274, y: 212 },
        { x: 306, y: 134 },
        { x: 390, y: 96 },
        { x: 494, y: 104 },
        { x: 576, y: 152 },
        { x: 614, y: 224 },
        { x: 586, y: 298 },
        { x: 498, y: 344 },
        { x: 382, y: 340 },
        { x: 296, y: 288 }
      ],
      decorate(ctx) {
        // Caramelized Basque toasted ring
        ctx.strokeStyle = "rgba(123, 74, 35, 0.25)";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.ellipse(446, 220, 146, 102, 0.08, 0, Math.PI * 2);
        ctx.stroke();

        // Velvety matcha powder center
        ctx.fillStyle = "rgba(92, 138, 66, 0.26)";
        ctx.beginPath();
        ctx.ellipse(442, 222, 104, 72, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Center whipped cream cloud
        ctx.fillStyle = "#FFFDF8";
        ctx.beginPath();
        ctx.arc(432, 214, 34, 0, Math.PI * 2);
        ctx.arc(462, 222, 26, 0, Math.PI * 2);
        ctx.arc(412, 228, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#E4DBC8";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Sweet adzuki beans & almond slices
        const beans = [
          [428, 206], [452, 216], [438, 232], [358, 174], [526, 262], [372, 286]
        ];
        ctx.fillStyle = "#6F2B2E";
        beans.forEach(([x, y]) => {
          ctx.beginPath();
          ctx.ellipse(x, y, 7, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.fillStyle = "#F4E5C2";
        [[345, 228], [534, 186], [486, 294], [404, 148]].forEach(([x, y]) => {
          ctx.beginPath();
          ctx.ellipse(x, y, 11, 5.5, -0.45, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    {
      id: "butter-star-tart",
      name: "黄油焦糖星星挞",
      subtitle: "酥脆手绘星芒糖霜挞",
      fill: "#FCE6B4",
      innerFill: "#F6D58B",
      crust: "#B86E28",
      cutEdge: "#EBC26E",
      poly: [
        { x: 268, y: 248 },
        { x: 322, y: 146 },
        { x: 436, y: 90 },
        { x: 564, y: 118 },
        { x: 624, y: 206 },
        { x: 574, y: 314 },
        { x: 446, y: 352 },
        { x: 318, y: 326 }
      ],
      decorate(ctx) {
        // Caramel lattice lines
        ctx.strokeStyle = "rgba(184, 110, 40, 0.24)";
        ctx.lineWidth = 4;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(270 + i * 52, 95);
          ctx.lineTo(440 + i * 52, 355);
          ctx.stroke();
        }

        // Hand-piped vanilla icing star in center
        ctx.save();
        ctx.translate(450, 224);
        ctx.rotate(-0.18);
        ctx.fillStyle = "#FFFDF6";
        ctx.strokeStyle = "#E6B45C";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 74 : 34;
          const ang = (i * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Candied orange slices & sugar pearls
        const oranges = [
          { x: 354, y: 212, r: 18 },
          { x: 544, y: 206, r: 20 },
          { x: 468, y: 306, r: 17 }
        ];
        oranges.forEach((o) => {
          ctx.fillStyle = "#E8842C";
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFE6A8";
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.fillStyle = "#D9483B";
        [[450, 224], [392, 162], [516, 266], [386, 294]].forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
  ];

  const cakeCanvas = document.getElementById("cakeCanvas");
  const cakeCtx = cakeCanvas ? cakeCanvas.getContext("2d") : null;

  function loadCakeBest() {
    const raw = Number(safeStorageGet("pf_cake_best", "0"));
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
  }

  const CAKE = {
    phase: "ready", // ready | animating | finished
    roundIdx: 0,
    rounds: [],
    slicing: false,
    pointerId: null,
    sliceStart: null,
    sliceEnd: null,
    splitData: null, // { posPoly, negPoly, posPct, negPct, nx, ny, lineA, lineB, cutA, cutB, chordA, chordB, cakeIdx }
    animStartTs: 0,
    animProgress: 0,
    rafId: 0,
    cooldownUntil: 0,
    best: loadCakeBest(),
    lastSpec: null
  };

  function syncCakeCanvasDpr() {
    if (!cakeCanvas || !cakeCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(CAKE_W * dpr);
    const targetH = Math.round(CAKE_H * dpr);
    if (cakeCanvas.width !== targetW || cakeCanvas.height !== targetH) {
      cakeCanvas.width = targetW;
      cakeCanvas.height = targetH;
    }
    cakeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getCakeRank(avgAcc) {
    if (avgAcc >= 97.5) {
      return {
        tier: "S",
        title: "米其林端水刀神",
        quote: "一刀下去误差肉眼不可见，连强迫症处女座都想请你主持生日切蛋糕！"
      };
    }
    if (avgAcc >= 92.0) {
      return {
        tier: "A",
        title: "强迫症烘焙师",
        quote: "手感极稳、落刀果断，甜品店后厨缺的就是你这双黄金游标卡尺眼。"
      };
    }
    if (avgAcc >= 82.0) {
      return {
        tier: "B",
        title: "氛围组切糕侠",
        quote: "虽然偶尔偏了一点点，但反正大块归寿星、小块归自己，气氛很到位。"
      };
    }
    return {
      tier: "C",
      title: "塑料姐妹花制造机",
      quote: "你这刀法全凭缘分，切完蛋糕友谊的小船当场侧翻，建议先道歉再发图。"
    };
  }

  function polygonArea(poly) {
    if (!poly || poly.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum) * 0.5;
  }

  function polygonCentroid(poly) {
    if (!poly || poly.length === 0) return { x: CAKE_W / 2, y: CAKE_H / 2 };
    let signedArea = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const cross = a.x * b.y - b.x * a.y;
      signedArea += cross;
      cx += (a.x + b.x) * cross;
      cy += (a.y + b.y) * cross;
    }
    if (Math.abs(signedArea) < 1e-6) {
      let sx = 0, sy = 0;
      for (const p of poly) { sx += p.x; sy += p.y; }
      return { x: sx / poly.length, y: sy / poly.length };
    }
    const factor = 1 / (3 * signedArea);
    return { x: cx * factor, y: cy * factor };
  }

  function clipPolygonHalfPlane(poly, lineA, lineB, keepPositive) {
    if (!poly || poly.length < 3) return [];
    const dx = lineB.x - lineA.x;
    const dy = lineB.y - lineA.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return [];
    const nx = -dy / len;
    const ny = dx / len;
    const signedDist = (p) => (p.x - lineA.x) * nx + (p.y - lineA.y) * ny;
    const isInside = (d) => (keepPositive ? d >= -1e-7 : d <= 1e-7);

    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const S = poly[i];
      const E = poly[(i + 1) % poly.length];
      const dS = signedDist(S);
      const dE = signedDist(E);
      const inS = isInside(dS);
      const inE = isInside(dE);

      if (inS && inE) {
        out.push(E);
      } else if (inS && !inE) {
        const denom = dS - dE;
        if (Math.abs(denom) > 1e-9) {
          const t = dS / denom;
          out.push({ x: S.x + (E.x - S.x) * t, y: S.y + (E.y - S.y) * t });
        }
      } else if (!inS && inE) {
        const denom = dS - dE;
        if (Math.abs(denom) > 1e-9) {
          const t = dS / denom;
          out.push({ x: S.x + (E.x - S.x) * t, y: S.y + (E.y - S.y) * t });
        }
        out.push(E);
      }
    }
    return out;
  }

  function sliceSegmentOverlapsPoly(poly, lineA, lineB) {
    const dx = lineB.x - lineA.x;
    const dy = lineB.y - lineA.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return false;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const intersections = [];
    for (let i = 0; i < poly.length; i++) {
      const S = poly[i];
      const E = poly[(i + 1) % poly.length];
      const dS = (S.x - lineA.x) * nx + (S.y - lineA.y) * ny;
      const dE = (E.x - lineA.x) * nx + (E.y - lineA.y) * ny;
      if ((dS <= 0 && dE >= 0) || (dS >= 0 && dE <= 0)) {
        const denom = dS - dE;
        if (Math.abs(denom) > 1e-9) {
          const t = dS / denom;
          const ix = S.x + (E.x - S.x) * t;
          const iy = S.y + (E.y - S.y) * t;
          intersections.push((ix - lineA.x) * ux + (iy - lineA.y) * uy);
        }
      }
    }
    if (intersections.length < 2) return false;
    const chordMin = Math.min(...intersections);
    const chordMax = Math.max(...intersections);
    return chordMax >= 0 && chordMin <= len;
  }

  function traceCakePoly(ctx, poly) {
    if (!poly || poly.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
      ctx.lineTo(poly[i].x, poly[i].y);
    }
    ctx.closePath();
  }

  function drawCakeHalf(ctx, shape, poly, offsetX, offsetY, cutChord) {
    if (!poly || poly.length < 3) return;
    ctx.save();
    ctx.translate(offsetX, offsetY);

    // Warm paper drop shadow
    ctx.save();
    ctx.translate(4, 9);
    traceCakePoly(ctx, poly);
    ctx.fillStyle = "rgba(92, 68, 42, 0.14)";
    ctx.fill();
    ctx.restore();

    // Base pastry body
    traceCakePoly(ctx, poly);
    ctx.fillStyle = shape.fill;
    ctx.fill();

    // Clipped inner decorations (split cleanly along the knife cut)
    ctx.save();
    traceCakePoly(ctx, poly);
    ctx.clip();
    shape.decorate(ctx);
    ctx.restore();

    // Hand-drawn crust outline
    traceCakePoly(ctx, poly);
    ctx.strokeStyle = shape.crust;
    ctx.lineWidth = 4.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Soft interior crumb edge along fresh knife cut
    if (cutChord && cutChord.a && cutChord.b && shape.cutEdge) {
      ctx.save();
      ctx.strokeStyle = shape.cutEdge;
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cutChord.a.x, cutChord.a.y);
      ctx.lineTo(cutChord.b.x, cutChord.b.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCakePctBadge(ctx, cx, cy, pctText, isGood) {
    ctx.save();
    ctx.font = "bold 20px ui-monospace, Menlo, sans-serif";
    const tw = ctx.measureText(pctText).width;
    const bw = Math.max(82, tw + 24);
    const bh = 36;
    const bx = Math.max(16, Math.min(CAKE_W - bw - 16, cx - bw / 2));
    const by = Math.max(16, Math.min(CAKE_H - bh - 16, cy - bh / 2));

    ctx.fillStyle = isGood ? "#167F5C" : "#1C2029";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(bx, by, bw, bh, 12);
    } else {
      ctx.rect(bx, by, bw, bh);
    }
    ctx.fill();
    ctx.strokeStyle = "#FFFDF8";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#FFFDF8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pctText, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  function drawCakeScene() {
    if (!cakeCanvas || !cakeCtx) return;
    syncCakeCanvasDpr();
    const ctx = cakeCtx;
    ctx.clearRect(0, 0, CAKE_W, CAKE_H);

    // Warm editorial bakery paper backdrop
    ctx.fillStyle = "#FAF7F0";
    ctx.fillRect(0, 0, CAKE_W, CAKE_H);

    // Subtle wooden pastry board / plate circle
    ctx.save();
    ctx.fillStyle = "#F2E9DA";
    ctx.strokeStyle = "#DFD1BA";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(CAKE_W / 2, CAKE_H / 2 + 8, 280, 178, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#E5D8C3";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(CAKE_W / 2, CAKE_H / 2 + 8, 260, 160, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const activeIdx = CAKE.splitData ? CAKE.splitData.cakeIdx : Math.min(CAKE.roundIdx, CAKE_SHAPES.length - 1);
    const shape = CAKE_SHAPES[activeIdx] || CAKE_SHAPES[0];

    // Top-left bakery label
    ctx.fillStyle = "#6B7280";
    ctx.font = "bold 14px -apple-system, PingFang SC, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("🍰 " + shape.name + " · " + shape.subtitle, 24, 34);

    if (CAKE.splitData) {
      const sd = CAKE.splitData;
      const t = Math.max(0, Math.min(1, CAKE.animProgress));
      const eased = 1 - Math.pow(1 - t, 3);
      const sep = eased * 24;
      const offPosX = sd.nx * sep;
      const offPosY = sd.ny * sep;
      const offNegX = -sd.nx * sep;
      const offNegY = -sd.ny * sep;

      const cutChord = sd.chordA && sd.chordB ? { a: sd.chordA, b: sd.chordB } : null;
      drawCakeHalf(ctx, shape, sd.posPoly, offPosX, offPosY, cutChord);
      drawCakeHalf(ctx, shape, sd.negPoly, offNegX, offNegY, cutChord);

      // Subtle knife flash along full through-cake cut line
      const flashA = sd.cutA || sd.lineA;
      const flashB = sd.cutB || sd.lineB;
      ctx.save();
      ctx.strokeStyle = "rgba(217, 72, 59, " + (0.65 - eased * 0.45).toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(flashA.x, flashA.y);
      ctx.lineTo(flashB.x, flashB.y);
      ctx.stroke();
      ctx.restore();

      // Area percentage labels on both separated halves
      const cPos = polygonCentroid(sd.posPoly);
      const cNeg = polygonCentroid(sd.negPoly);
      const isSharp = Math.abs(sd.posPct - 50) <= 2.5;
      drawCakePctBadge(ctx, cPos.x + offPosX, cPos.y + offPosY, sd.posPct.toFixed(1) + "%", isSharp);
      drawCakePctBadge(ctx, cNeg.x + offNegX, cNeg.y + offNegY, sd.negPct.toFixed(1) + "%", isSharp);

      if (CAKE.phase === "finished") {
        ctx.fillStyle = "rgba(28, 32, 41, 0.56)";
        ctx.font = "bold 14px -apple-system, PingFang SC, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("点击画布或下方按钮再来一局", CAKE_W / 2, CAKE_H - 22);
        ctx.textAlign = "left";
      }
    } else {
      drawCakeHalf(ctx, shape, shape.poly, 0, 0);

      // Idle guide hint
      if (!CAKE.slicing && CAKE.phase === "ready") {
        ctx.fillStyle = "rgba(28, 32, 41, 0.56)";
        ctx.font = "bold 14px -apple-system, PingFang SC, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✂️ 按住拖动一笔直线切穿蛋糕，追求 50.0% / 50.0% 完美平分", CAKE_W / 2, CAKE_H - 22);
        ctx.textAlign = "left";
      }
    }

    // Active dashed knife trajectory while dragging
    if (CAKE.slicing && CAKE.sliceStart && CAKE.sliceEnd) {
      const len = Math.hypot(CAKE.sliceEnd.x - CAKE.sliceStart.x, CAKE.sliceEnd.y - CAKE.sliceStart.y);
      ctx.save();
      ctx.strokeStyle = len >= CAKE_MIN_SLICE_LEN ? "#D9483B" : "#9CA3AF";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 8]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(CAKE.sliceStart.x, CAKE.sliceStart.y);
      ctx.lineTo(CAKE.sliceEnd.x, CAKE.sliceEnd.y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = len >= CAKE_MIN_SLICE_LEN ? "#D9483B" : "#9CA3AF";
      [CAKE.sliceStart, CAKE.sliceEnd].forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  }

  function renderCakeUI() {
    const hud = document.getElementById("cakeHud");
    const roundsEl = document.getElementById("cakeRounds");
    const curShape = CAKE_SHAPES[Math.min(CAKE.roundIdx, CAKE_SHAPES.length - 1)] || CAKE_SHAPES[0];

    if (hud) {
      if (CAKE.phase === "finished") {
        const avg = CAKE.rounds.length
          ? Math.round((CAKE.rounds.reduce((s, r) => s + r.accuracy, 0) / CAKE.rounds.length) * 10) / 10
          : 0;
        hud.textContent = "3 轮均分：" + avg.toFixed(1) + "% · 最高：" + CAKE.best.toFixed(1) + "%";
      } else {
        const displayRound = Math.min(CAKE.roundIdx + 1, CAKE_TOTAL_ROUNDS);
        hud.textContent =
          "第 " + displayRound + " / " + CAKE_TOTAL_ROUNDS + " 轮 · " + curShape.name + " · 最高：" + CAKE.best.toFixed(1) + "%";
      }
    }

    if (roundsEl) {
      roundsEl.innerHTML = "";
      for (let i = 0; i < CAKE_TOTAL_ROUNDS; i++) {
        const pill = document.createElement("div");
        const rec = CAKE.rounds[i];
        let cls = "cake-round-pill";
        let valText = "待切";
        if (rec) {
          cls += rec.accuracy >= 96 ? " is-perfect" : " is-done";
          valText = rec.leftPct.toFixed(1) + "%/" + rec.rightPct.toFixed(1) + "%";
        } else if (i === CAKE.roundIdx && CAKE.phase !== "finished") {
          cls += " is-current";
          valText = "进行中";
        }
        pill.className = cls;
        const sh = CAKE_SHAPES[i];
        pill.innerHTML =
          '<span class="cake-round-idx">R' + (i + 1) + " · " + sh.name + '</span>' +
          '<span class="cake-round-val">' + valText + "</span>";
        roundsEl.appendChild(pill);
      }
    }
  }

  function finishCakeChallenge(silent) {
    CAKE.phase = "finished";
    CAKE.cooldownUntil = performance.now() + 550;
    const sum = CAKE.rounds.reduce((acc, r) => acc + r.accuracy, 0);
    const avgAcc = Math.round((sum / CAKE_TOTAL_ROUNDS) * 10) / 10;
    if (avgAcc > CAKE.best) {
      CAKE.best = avgAcc;
      safeStorageSet("pf_cake_best", CAKE.best.toFixed(1));
    }

    const rk = getCakeRank(avgAcc);
    const roundSummary = CAKE.rounds
      .map((r, i) => "R" + (i + 1) + " " + r.leftPct.toFixed(1) + "/" + r.rightPct.toFixed(1))
      .join(" · ");

    CAKE.lastSpec = {
      gameTitle: "🍰 一刀平分蛋糕（Perfect Cake Slicer）",
      tier: rk.tier,
      bigMetric: avgAcc.toFixed(1) + "%",
      rankTitle: rk.title,
      subMetric: "3 轮平均精准度 · 个人最高：" + CAKE.best.toFixed(1) + "%",
      quote: rk.quote,
      filename: "cake-slicer-" + avgAcc.toFixed(1)
    };

    if (!silent) SoundFX.playReveal();
    renderCakeUI();

    const resEl = document.getElementById("cakeResult");
    const posterBtn = document.getElementById("btnPosterCake");
    if (resEl) {
      resEl.hidden = false;
      resEl.innerHTML =
        '<span class="rank-tag">' + rk.tier + ' 级</span>' +
        ' <strong style="font-size:17px;margin-left:6px">' + rk.title + '（平均精准度 ' + avgAcc.toFixed(1) + '%）</strong>' +
        '<p style="margin:6px 0 0;font-size:13px;color:var(--muted)">' + roundSummary + '</p>' +
        '<p style="margin:6px 0 0;color:var(--ink-soft)">' + rk.quote + '</p>';
    }
    if (posterBtn) posterBtn.hidden = false;
  }

  function stopCakeAnimLoop() {
    if (CAKE.rafId) {
      cancelAnimationFrame(CAKE.rafId);
      CAKE.rafId = 0;
    }
  }

  function settleCakeRoundAfterAnim(silent) {
    stopCakeAnimLoop();
    if (CAKE.phase !== "animating") return;
    CAKE.animProgress = 1;
    if (CAKE.rounds.length >= CAKE_TOTAL_ROUNDS) {
      finishCakeChallenge(Boolean(silent));
    } else {
      CAKE.roundIdx = CAKE.rounds.length;
      CAKE.phase = "ready";
      CAKE.splitData = null;
      const resEl = document.getElementById("cakeResult");
      if (resEl) resEl.hidden = true;
      renderCakeUI();
    }
    drawCakeScene();
  }

  function cancelCakeSliceAndAnim() {
    const hadActive = CAKE.slicing || Boolean(CAKE.rafId) || CAKE.phase === "animating";
    CAKE.slicing = false;
    CAKE.pointerId = null;
    CAKE.sliceStart = null;
    CAKE.sliceEnd = null;
    if (CAKE.rafId) {
      cancelAnimationFrame(CAKE.rafId);
      CAKE.rafId = 0;
    }
    if (CAKE.phase === "animating") {
      settleCakeRoundAfterAnim(true);
    } else if (hadActive) {
      drawCakeScene();
    }
  }

  function stepCakeAnim(ts) {
    if (CAKE.phase !== "animating") {
      CAKE.rafId = 0;
      return;
    }
    if (!CAKE.animStartTs) CAKE.animStartTs = ts;
    const elapsed = ts - CAKE.animStartTs;
    CAKE.animProgress = Math.max(0, Math.min(1, elapsed / CAKE_ANIM_SLIDE_MS));
    drawCakeScene();
    if (elapsed >= CAKE_ANIM_TOTAL_MS) {
      settleCakeRoundAfterAnim();
      return;
    }
    CAKE.rafId = requestAnimationFrame(stepCakeAnim);
  }

  function showCakeInvalidHint(msg) {
    SoundFX.playInvalid();
    const resEl = document.getElementById("cakeResult");
    if (resEl) {
      resEl.hidden = false;
      resEl.innerHTML =
        '<span class="rank-tag" style="background:var(--coral-soft);color:var(--coral)">切空无效</span>' +
        ' <strong style="font-size:15px;margin-left:6px">' + msg + '</strong>';
    }
  }

  function evaluateCakeSlice(lineA, lineB) {
    const len = Math.hypot(lineB.x - lineA.x, lineB.y - lineA.y);
    if (len < CAKE_MIN_SLICE_LEN) {
      showCakeInvalidHint("划线过短（需大于 40px），本轮不扣次数，请一笔划穿蛋糕重试！");
      drawCakeScene();
      return;
    }

    const shape = CAKE_SHAPES[CAKE.roundIdx];
    if (!shape) return;

    if (!sliceSegmentOverlapsPoly(shape.poly, lineA, lineB)) {
      showCakeInvalidHint("这一刀切空啦！请让切线穿过蛋糕主体，本轮不扣次数，再试一次。");
      drawCakeScene();
      return;
    }

    const posPoly = clipPolygonHalfPlane(shape.poly, lineA, lineB, true);
    const negPoly = clipPolygonHalfPlane(shape.poly, lineA, lineB, false);
    const totalArea = polygonArea(shape.poly);
    const posArea = polygonArea(posPoly);
    const negArea = polygonArea(negPoly);
    const rawPosPct = totalArea > 0 ? (posArea / totalArea) * 100 : 0;
    const rawNegPct = totalArea > 0 ? (negArea / totalArea) * 100 : 0;

    if (posPoly.length < 3 || negPoly.length < 3 || rawPosPct <= CAKE_MIN_AREA_PCT || rawNegPct <= CAKE_MIN_AREA_PCT) {
      showCakeInvalidHint("切得太靠边啦（单侧占比 ≤ 0.5%），本轮不扣次数，请重新一刀切开！");
      drawCakeScene();
      return;
    }

    const posPct = Math.round(rawPosPct * 10) / 10;
    const negPct = Math.round((100 - posPct) * 10) / 10;
    const cPos = polygonCentroid(posPoly);
    const cNeg = polygonCentroid(negPoly);
    const posIsLeft = cPos.x < cNeg.x || (Math.abs(cPos.x - cNeg.x) < 1 && cPos.y < cNeg.y);
    const leftPct = posIsLeft ? posPct : negPct;
    const rightPct = posIsLeft ? negPct : posPct;
    const accuracy = Math.max(0, Math.round((100 - Math.abs(leftPct - 50) * 2) * 10) / 10);

    const ux = (lineB.x - lineA.x) / len;
    const uy = (lineB.y - lineA.y) / len;
    const nx = -uy;
    const ny = ux;

    const chordTs = [];
    for (let i = 0; i < shape.poly.length; i++) {
      const S = shape.poly[i];
      const E = shape.poly[(i + 1) % shape.poly.length];
      const dS = (S.x - lineA.x) * nx + (S.y - lineA.y) * ny;
      const dE = (E.x - lineA.x) * nx + (E.y - lineA.y) * ny;
      if ((dS <= 0 && dE >= 0) || (dS >= 0 && dE <= 0)) {
        const denom = dS - dE;
        if (Math.abs(denom) > 1e-9) {
          const t = dS / denom;
          const ix = S.x + (E.x - S.x) * t;
          const iy = S.y + (E.y - S.y) * t;
          chordTs.push((ix - lineA.x) * ux + (iy - lineA.y) * uy);
        }
      }
    }
    let chordA = { x: lineA.x, y: lineA.y };
    let chordB = { x: lineB.x, y: lineB.y };
    let cutA = { x: lineA.x, y: lineA.y };
    let cutB = { x: lineB.x, y: lineB.y };
    if (chordTs.length >= 2) {
      const chordMin = Math.min(...chordTs);
      const chordMax = Math.max(...chordTs);
      const ext = 32;
      chordA = { x: lineA.x + ux * chordMin, y: lineA.y + uy * chordMin };
      chordB = { x: lineA.x + ux * chordMax, y: lineA.y + uy * chordMax };
      cutA = { x: lineA.x + ux * (chordMin - ext), y: lineA.y + uy * (chordMin - ext) };
      cutB = { x: lineA.x + ux * (chordMax + ext), y: lineA.y + uy * (chordMax + ext) };
    }

    CAKE.rounds.push({
      cakeName: shape.name,
      leftPct,
      rightPct,
      accuracy
    });
    CAKE.splitData = {
      cakeIdx: CAKE.roundIdx,
      posPoly,
      negPoly,
      posPct,
      negPct,
      nx,
      ny,
      lineA: { x: lineA.x, y: lineA.y },
      lineB: { x: lineB.x, y: lineB.y },
      chordA,
      chordB,
      cutA,
      cutB
    };
    CAKE.phase = "animating";
    CAKE.animStartTs = 0;
    CAKE.animProgress = 0;

    SoundFX.playCakeSlice();
    renderCakeUI();

    const resEl = document.getElementById("cakeResult");
    if (resEl) {
      resEl.hidden = false;
      resEl.innerHTML =
        '<span class="rank-tag">第 ' + (CAKE.roundIdx + 1) + ' 轮</span>' +
        ' <strong style="font-size:16px;margin-left:6px">' + shape.name + '：' + leftPct.toFixed(1) + '% / ' + rightPct.toFixed(1) + '% · 精准度 ' + accuracy.toFixed(1) + '%</strong>';
    }

    stopCakeAnimLoop();
    CAKE.rafId = requestAnimationFrame(stepCakeAnim);
  }

  function resetCakeGame() {
    stopCakeAnimLoop();
    CAKE.phase = "ready";
    CAKE.roundIdx = 0;
    CAKE.rounds = [];
    CAKE.slicing = false;
    CAKE.pointerId = null;
    CAKE.sliceStart = null;
    CAKE.sliceEnd = null;
    CAKE.splitData = null;
    CAKE.animStartTs = 0;
    CAKE.animProgress = 0;
    CAKE.cooldownUntil = 0;
    CAKE.lastSpec = null;

    const resEl = document.getElementById("cakeResult");
    const posterBtn = document.getElementById("btnPosterCake");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;

    renderCakeUI();
    drawCakeScene();
  }

  // --- GAME 9: Color Hue Eagle Eye — 45s Odd-Color-Out Visual Acuity Challenge ---
  const HUE_DURATION_SEC = 45;
  const HUE_PENALTY_SEC = 2;
  const HUE_COOLDOWN_MS = 500;
  const HUE_MAX_GRID = 7;

  function loadHueBest() {
    const raw = safeStorageGet("pf_hue_best", "0");
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  const H = {
    phase: "idle", // "idle" | "running" | "finished"
    level: 1,
    cleared: 0,
    combo: 0,
    maxCombo: 0,
    mistakes: 0,
    best: loadHueBest(),
    remainingMs: HUE_DURATION_SEC * 1000,
    lastTs: 0,
    rafId: 0,
    cooldownUntil: 0,
    gridSize: 2,
    oddIndex: 0,
    baseColor: "hsl(24, 62%, 56%)",
    oddColor: "hsl(38, 62%, 68%)",
    lastHudKey: "",
    lastSpec: null
  };

  function getHueGridSize(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv <= 2) return 2;
    if (lv <= 5) return 3;
    if (lv <= 9) return 4;
    if (lv <= 14) return 5;
    if (lv <= 20) return 6;
    return HUE_MAX_GRID;
  }

  function getHueRank(cleared) {
    const score = Number.isFinite(cleared) ? Math.max(0, Math.floor(cleared)) : 0;
    if (score >= 28) {
      return {
        tier: "S",
        title: "潘通人形色卡",
        visionAge: "视龄 18 岁",
        quote: "4 级微弱色差都能一秒锁喉，设计师见了都想请你校准显示器！"
      };
    }
    if (score >= 20) {
      return {
        tier: "A",
        title: "设计师鹰眼",
        visionAge: "视龄 22 岁",
        quote: "对暖纸色阶拿捏极准，微调 1% 明度也逃不过你的火眼金睛。"
      };
    }
    if (score >= 12) {
      return {
        tier: "B",
        title: "稳健视觉人类",
        visionAge: "视龄 28 岁",
        quote: "日常挑口红色号游刃有余，7×7 终极棋盘再多练两局就能起飞！"
      };
    }
    return {
      tier: "C",
      title: "夜视随缘侠",
      visionAge: "视龄 40+",
      quote: "建议把屏幕亮度调高一档，闭眼休息 10 秒再来挑战鹰眼段位！"
    };
  }

  function generateHueRound(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    const gridSize = getHueGridSize(lv);
    const total = gridSize * gridSize;
    const delta = Math.max(4, Math.round(28 - (lv - 1) * 0.85));

    // Warm editorial daylight HSL bands for crisp readability on #FAF7F0
    const warmBands = [
      [8, 44],   // terracotta / apricot / ochre
      [138, 172], // sage / editorial jade
      [336, 356], // dusty rose / coral blush
      [190, 214]  // warm slate teal
    ];
    const band = warmBands[Math.floor(Math.random() * warmBands.length)];
    const baseH = Math.round(band[0] + Math.random() * (band[1] - band[0]));
    const baseS = Math.round(46 + Math.random() * 24);
    const baseL = Math.round(44 + Math.random() * 18);

    const dirH = Math.random() < 0.5 ? -1 : 1;
    let dirL = Math.random() < 0.5 ? -1 : 1;
    const shiftL = Math.max(2, Math.round(delta * 0.46));
    if (baseL + dirL * shiftL > 76 || baseL + dirL * shiftL < 28) {
      dirL = -dirL;
    }
    const shiftH = Math.max(2, Math.round(delta * 0.65));

    const oddH = (baseH + dirH * shiftH + 360) % 360;
    const oddL = Math.max(26, Math.min(78, baseL + dirL * shiftL));

    H.gridSize = gridSize;
    H.oddIndex = Math.floor(Math.random() * total);
    H.baseColor = "hsl(" + baseH + ", " + baseS + "%, " + baseL + "%)";
    H.oddColor = "hsl(" + oddH + ", " + baseS + "%, " + oddL + "%)";
  }

  function stopHueTimerLoop() {
    if (H.rafId) {
      cancelAnimationFrame(H.rafId);
      H.rafId = 0;
    }
  }

  function updateHueTimerDisplay() {
    const hud = document.getElementById("hueHud");
    const fill = document.getElementById("hueTimerFill");
    const secVal = Math.max(0, H.remainingMs / 1000);
    const secStr = secVal.toFixed(1);
    const hudKey = H.level + "|" + secStr + "|" + H.combo + "|" + H.best;

    if (hud && hudKey !== H.lastHudKey) {
      H.lastHudKey = hudKey;
      hud.textContent =
        "第 " + H.level + " 关 · 剩余 " + secStr + "s · 连击 " + H.combo + " · 最高 " + H.best + " 关";
    }

    if (fill) {
      const pct = Math.max(0, Math.min(100, (H.remainingMs / (HUE_DURATION_SEC * 1000)) * 100));
      fill.style.width = pct.toFixed(2) + "%";
      fill.classList.toggle("is-warn", secVal <= 12 && secVal > 5);
      fill.classList.toggle("is-danger", secVal <= 5);
    }
  }

  function renderHueGrid() {
    const grid = document.getElementById("hueGrid");
    if (!grid) return;

    const total = H.gridSize * H.gridSize;
    grid.style.gridTemplateColumns = "repeat(" + H.gridSize + ", minmax(0, 1fr))";
    grid.innerHTML = "";

    for (let i = 0; i < total; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hue-tile";
      btn.dataset.idx = String(i);
      btn.style.backgroundColor = i === H.oddIndex ? H.oddColor : H.baseColor;
      btn.setAttribute("aria-label", "色块 " + (i + 1));
      if (H.phase === "finished") {
        btn.disabled = true;
        if (i === H.oddIndex) btn.classList.add("is-answer");
      }
      grid.appendChild(btn);
    }
  }

  function setHueHint(text, tone) {
    const el = document.getElementById("hueHint");
    if (!el) return;
    el.textContent = text;
    el.className = "hue-penalty-note" + (tone ? " " + tone : "");
  }

  function renderHueUI() {
    H.lastHudKey = "";
    updateHueTimerDisplay();
    renderHueGrid();
  }

  function finishHueGame() {
    stopHueTimerLoop();
    H.phase = "finished";
    H.remainingMs = 0;
    H.cooldownUntil = performance.now() + HUE_COOLDOWN_MS;

    const cleared = Number.isFinite(H.cleared) ? Math.max(0, Math.floor(H.cleared)) : 0;
    const isNewBest = cleared > H.best;
    if (isNewBest) {
      H.best = cleared;
      safeStorageSet("pf_hue_best", String(H.best));
    }

    const rk = getHueRank(cleared);
    H.lastSpec = {
      gameTitle: "👁 色感鹰眼辨色（Color Hue Eagle Eye）",
      tier: rk.tier,
      bigMetric: cleared + " 关",
      rankTitle: rk.title + " · " + rk.visionAge,
      subMetric: "最高连击 " + H.maxCombo + " · 个人最高：" + H.best + " 关",
      quote: rk.quote,
      filename: "hue-eagle-eye-" + cleared
    };

    SoundFX.playReveal();
    renderHueUI();
    setHueHint("时间到！已用 ★ 标出本关异色块位置，点击下方可再来一局或晒海报", "");

    const resEl = document.getElementById("hueResult");
    const posterBtn = document.getElementById("btnPosterHue");
    if (resEl) {
      resEl.hidden = false;
      resEl.innerHTML =
        '<span class="rank-tag">' + rk.tier + ' 级</span>' +
        ' <strong style="font-size:17px;margin-left:6px">' + rk.title + ' · ' + rk.visionAge + '（过关 ' + cleared + ' 关）</strong>' +
        '<p style="margin:6px 0 0;font-size:13px;color:var(--muted)">最高连击 ' + H.maxCombo + ' 次 · 误点 ' + H.mistakes + ' 次 · 个人最高 ' + H.best + ' 关' + (isNewBest ? ' 🎉 新纪录！' : '') + '</p>' +
        '<p style="margin:6px 0 0;color:var(--ink-soft)">' + rk.quote + '</p>';
    }
    if (posterBtn) posterBtn.hidden = false;
  }

  function stepHueTimer(ts) {
    if (H.phase !== "running") {
      H.rafId = 0;
      return;
    }
    if (H.lastTs > 0 && ts > H.lastTs) {
      const dtMs = Math.min(100, ts - H.lastTs);
      H.remainingMs = Math.max(0, H.remainingMs - dtMs);
    }
    H.lastTs = ts;
    updateHueTimerDisplay();
    if (H.remainingMs <= 0) {
      finishHueGame();
      return;
    }
    H.rafId = requestAnimationFrame(stepHueTimer);
  }

  function startHueGame() {
    if (H.phase === "finished" && performance.now() < H.cooldownUntil) return;
    stopHueTimerLoop();
    H.phase = "running";
    H.level = 1;
    H.cleared = 0;
    H.combo = 0;
    H.maxCombo = 0;
    H.mistakes = 0;
    H.remainingMs = HUE_DURATION_SEC * 1000;
    H.lastTs = 0;
    H.lastSpec = null;

    const resEl = document.getElementById("hueResult");
    const posterBtn = document.getElementById("btnPosterHue");
    if (resEl) resEl.hidden = true;
    if (posterBtn) posterBtn.hidden = true;

    generateHueRound(H.level);
    SoundFX.playChoice();
    renderHueUI();
    setHueHint("火速找出唯一异色块！点错扣 " + HUE_PENALTY_SEC + " 秒", "");
    H.rafId = requestAnimationFrame(stepHueTimer);
  }

  function handleHueTileClick(tileBtn) {
    if (!tileBtn) return;
    if (H.phase === "finished") return;
    if (H.phase === "idle") {
      startHueGame();
      return;
    }
    if (H.phase !== "running") return;

    const idx = Number(tileBtn.dataset.idx);
    if (!Number.isInteger(idx)) return;

    if (idx === H.oddIndex) {
      H.cleared += 1;
      H.level += 1;
      H.combo += 1;
      if (H.combo > H.maxCombo) H.maxCombo = H.combo;
      SoundFX.playHueHit(H.combo);
      generateHueRound(H.level);
      renderHueUI();
      setHueHint("命中！连击 ×" + H.combo + " · 当前 " + H.gridSize + "×" + H.gridSize + " 棋盘", "is-ok");
    } else {
      H.combo = 0;
      H.mistakes += 1;
      H.remainingMs = Math.max(0, H.remainingMs - HUE_PENALTY_SEC * 1000);
      SoundFX.playInvalid();
      tileBtn.classList.remove("is-wrong");
      void tileBtn.offsetWidth;
      tileBtn.classList.add("is-wrong");
      updateHueTimerDisplay();
      setHueHint("点错啦！倒扣 " + HUE_PENALTY_SEC + " 秒 · 连击已清零", "is-err");
      if (H.remainingMs <= 0) {
        finishHueGame();
      }
    }
  }

  function cancelHueIfRunning() {
    stopHueTimerLoop();
    if (H.phase === "running") {
      H.phase = "idle";
      H.level = 1;
      H.cleared = 0;
      H.combo = 0;
      H.maxCombo = 0;
      H.mistakes = 0;
      H.remainingMs = HUE_DURATION_SEC * 1000;
      H.lastTs = 0;
      generateHueRound(1);
      renderHueUI();
      setHueHint("已自动暂停并重置，点击「开始 / 再来一局」重新挑战", "");
    }
  }

  function isStageInputBlocked() {
    const ds = document.body && document.body.dataset;
    return Boolean(ds && (ds.pfMode === "hub" || ds.pfOverlayOpen === "1"));
  }

  function pauseActiveTimers() {
    stopPelican();
    cancelReflexWaitIfActive();
    cancelCoffeePourAndLoop();
    cancelBlind10IfRunning();
    cancelHueIfRunning();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const tabP = document.getElementById("tabPelican");
    const tabO = document.getElementById("tabOffice");
    const tabC = document.getElementById("tabCircle");
    const tabI = document.getElementById("tabInkTown");
    const tabR = document.getElementById("tabReflex");
    const tabK = document.getElementById("tabCoffee");
    const tabB = document.getElementById("tabBlind10");
    const tabCk = document.getElementById("tabCake");
    const tabH = document.getElementById("tabHue");
    const vP = document.getElementById("viewPelican");
    const vO = document.getElementById("viewOffice");
    const vC = document.getElementById("viewCircle");
    const vI = document.getElementById("viewInkTown");
    const vR = document.getElementById("viewReflex");
    const vK = document.getElementById("viewCoffee");
    const vB = document.getElementById("viewBlind10");
    const vCk = document.getElementById("viewCake");
    const vH = document.getElementById("viewHue");

    function switchTab(target) {
      const isP = target === "pelican";
      const isO = target === "office";
      const isC = target === "circle";
      const isI = target === "inktown";
      const isR = target === "reflex";
      const isK = target === "coffee";
      const isB = target === "blind10";
      const isCk = target === "cake";
      const isH = target === "hue";
      tabP.classList.toggle("active", isP);
      tabO.classList.toggle("active", isO);
      if (tabC) tabC.classList.toggle("active", isC);
      if (tabI) tabI.classList.toggle("active", isI);
      if (tabR) tabR.classList.toggle("active", isR);
      if (tabK) tabK.classList.toggle("active", isK);
      if (tabB) tabB.classList.toggle("active", isB);
      if (tabCk) tabCk.classList.toggle("active", isCk);
      if (tabH) tabH.classList.toggle("active", isH);
      vP.hidden = !isP;
      vO.hidden = !isO;
      if (vC) vC.hidden = !isC;
      if (vI) vI.hidden = !isI;
      if (vR) vR.hidden = !isR;
      if (vK) vK.hidden = !isK;
      if (vB) vB.hidden = !isB;
      if (vCk) vCk.hidden = !isCk;
      if (vH) vH.hidden = !isH;
      if (!isP) stopPelican();
      if (!isC) cancelCircleDrawIfActive();
      if (!isI) {
        I.painting = false;
        I.pointerId = null;
        I.lastPaintedKey = "";
        I.hoverCell = null;
      }
      if (!isR) cancelReflexWaitIfActive();
      if (!isK) cancelCoffeePourAndLoop();
      if (!isB) cancelBlind10IfRunning();
      if (!isCk) cancelCakeSliceAndAnim();
      if (!isH) cancelHueIfRunning();
      if (isP) drawPelicanScene();
      if (isC) drawCircleScene();
      if (isI) drawInkTownScene();
      if (isR) {
        renderReflexUI();
        focusReflexPad();
      }
      if (isK) {
        renderCoffeeUI();
        drawCoffeeScene();
      }
      if (isB) {
        renderBlind10UI();
        focusBlind10Pad();
      }
      if (isCk) {
        renderCakeUI();
        drawCakeScene();
      }
      if (isH) {
        renderHueUI();
      }
    }

    tabP.addEventListener("click", () => switchTab("pelican"));
    tabO.addEventListener("click", () => switchTab("office"));
    if (tabC) tabC.addEventListener("click", () => switchTab("circle"));
    if (tabI) tabI.addEventListener("click", () => switchTab("inktown"));
    if (tabR) tabR.addEventListener("click", () => switchTab("reflex"));
    if (tabK) tabK.addEventListener("click", () => switchTab("coffee"));
    if (tabB) tabB.addEventListener("click", () => switchTab("blind10"));
    if (tabCk) tabCk.addEventListener("click", () => switchTab("cake"));
    if (tabH) tabH.addEventListener("click", () => switchTab("hue"));

    const soundBtn = document.getElementById("btnSoundToggle");
    syncSoundToggleButton();
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        SoundFX.toggle();
        syncSoundToggleButton();
      });
    }

    window.__PLAYFORGE_APP__ = {
      switchTab,
      pauseActiveTimers,
      toggleSound: () => {
        const btn = document.getElementById("btnSoundToggle");
        if (btn) btn.click();
      },
      isMuted: () => Boolean(SoundFX.isMuted()),
      safeStorageGet,
      closePosterModal
    };

    document.getElementById("btnStartPelican").addEventListener("click", startPelican);
    const leftBtn = document.getElementById("btnTiltLeft");
    const rightBtn = document.getElementById("btnTiltRight");
    const bindHold = (el, side) => {
      const setPressed = (pressed) => {
        const wasPressed = side === "left" ? steerState.touchLeft : steerState.touchRight;
        if (side === "left") steerState.touchLeft = pressed;
        else steerState.touchRight = pressed;
        if (pressed && !wasPressed && P.running) {
          SoundFX.playSteer(side === "left" ? -1 : 1);
        }
        syncSteer();
      };
      el.addEventListener("pointerdown", e => {
        e.preventDefault();
        try {
          if (typeof el.setPointerCapture === "function" && e.pointerId != null) {
            el.setPointerCapture(e.pointerId);
          }
        } catch (_) {}
        setPressed(true);
      });
      el.addEventListener("pointerup", () => setPressed(false));
      el.addEventListener("pointerleave", () => setPressed(false));
      el.addEventListener("pointercancel", () => setPressed(false));
      el.addEventListener("lostpointercapture", () => setPressed(false));
    };
    bindHold(leftBtn, "left");
    bindHold(rightBtn, "right");
    window.addEventListener("keydown", e => {
      if (vP.hidden) return;
      if (posterModalEl && !posterModalEl.hidden) return;
      if (isStageInputBlocked()) return;
      const key = (e.key || "").toLowerCase();
      if (P.running && (key === "arrowleft" || key === "arrowright")) {
        e.preventDefault();
      }
      if (key === "arrowleft" || key === "a") {
        if (!e.repeat && !steerState.keyLeft && P.running) SoundFX.playSteer(-1);
        steerState.keyLeft = true;
        syncSteer();
      } else if (key === "arrowright" || key === "d") {
        if (!e.repeat && !steerState.keyRight && P.running) SoundFX.playSteer(1);
        steerState.keyRight = true;
        syncSteer();
      }
    });
    window.addEventListener("keyup", e => {
      const key = (e.key || "").toLowerCase();
      if (key === "arrowleft" || key === "a") {
        steerState.keyLeft = false;
        syncSteer();
      } else if (key === "arrowright" || key === "d") {
        steerState.keyRight = false;
        syncSteer();
      }
    });
    window.addEventListener("blur", () => {
      resetSteer();
      if (C.drawing) finalizeCircleStroke();
      if (I.painting) {
        I.painting = false;
        I.pointerId = null;
        I.lastPaintedKey = "";
      }
      cancelReflexWaitIfActive();
      cancelCoffeePourAndLoop();
      cancelBlind10IfRunning();
      cancelCakeSliceAndAnim();
      cancelHueIfRunning();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        resetSteer();
        stopPelican();
        if (C.drawing) finalizeCircleStroke();
        I.painting = false;
        I.pointerId = null;
        I.lastPaintedKey = "";
        cancelReflexWaitIfActive();
        cancelCoffeePourAndLoop();
        cancelBlind10IfRunning();
        cancelCakeSliceAndAnim();
        cancelHueIfRunning();
      }
    });

    if (circleCanvas) {
      circleCanvas.addEventListener("pointerdown", e => {
        if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        try {
          if (typeof circleCanvas.setPointerCapture === "function" && e.pointerId != null) {
            circleCanvas.setPointerCapture(e.pointerId);
          }
        } catch (_) {}

        const pt = getCircleLogicalPoint(e);
        C.drawing = true;
        C.pointerId = e.pointerId != null ? e.pointerId : 0;
        C.points = [pt];
        C.unwrappedAngle = pt.angle;
        C.minAngle = pt.angle;
        C.maxAngle = pt.angle;
        C.totalSweep = 0;
        C.liveScore = null;
        C.finalScore = null;
        C.idealRadius = 0;
        C.lastSpec = null;

        const resEl = document.getElementById("circleResult");
        const posterBtn = document.getElementById("btnPosterCircle");
        if (resEl) resEl.hidden = true;
        if (posterBtn) posterBtn.hidden = true;

        SoundFX.playDrawStart();
        updateCircleHud(null);
        drawCircleScene();
      });

      circleCanvas.addEventListener("pointermove", e => {
        if (!C.drawing) return;
        if (e.pointerId != null && e.pointerId !== C.pointerId) return;
        e.preventDefault();

        const pt = getCircleLogicalPoint(e);
        const prev = C.points[C.points.length - 1];
        if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 2.5) return;

        let dTheta = pt.angle - prev.angle;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;
        C.unwrappedAngle += dTheta;
        if (C.unwrappedAngle < C.minAngle) C.minAngle = C.unwrappedAngle;
        if (C.unwrappedAngle > C.maxAngle) C.maxAngle = C.unwrappedAngle;
        C.totalSweep += Math.abs(dTheta);

        C.points.push(pt);
        C.liveScore = estimateLiveRoundness(C.points);
        updateCircleHud(C.liveScore);
        drawCircleScene();
      });

      const handlePointerEnd = e => {
        if (!C.drawing) return;
        if (e && e.pointerId != null && e.pointerId !== C.pointerId) return;
        try {
          if (typeof circleCanvas.releasePointerCapture === "function" && e && e.pointerId != null) {
            if (typeof circleCanvas.hasPointerCapture !== "function" || circleCanvas.hasPointerCapture(e.pointerId)) {
              circleCanvas.releasePointerCapture(e.pointerId);
            }
          }
        } catch (_) {}
        finalizeCircleStroke();
      };

      circleCanvas.addEventListener("pointerup", handlePointerEnd);
      circleCanvas.addEventListener("pointercancel", handlePointerEnd);
      circleCanvas.addEventListener("lostpointercapture", handlePointerEnd);
    }

    document.getElementById("btnPosterPelican").addEventListener("click", () => { if (P.lastSpec) downloadPosterPng(P.lastSpec); });
    document.getElementById("btnPosterOffice").addEventListener("click", () => { if (O.lastSpec) downloadPosterPng(O.lastSpec); });
    const btnPosterCircle = document.getElementById("btnPosterCircle");
    if (btnPosterCircle) {
      btnPosterCircle.addEventListener("click", () => { if (C.lastSpec) downloadPosterPng(C.lastSpec); });
    }
    const btnResetCircle = document.getElementById("btnResetCircle");
    if (btnResetCircle) {
      btnResetCircle.addEventListener("click", () => {
        SoundFX.playChoice();
        resetCircleCanvas();
      });
    }
    document.getElementById("btnResetOffice").addEventListener("click", () => {
      SoundFX.playChoice();
      O.idx = 0;
      O.sanity = 60;
      O.slack = 50;
      O.save = 50;
      O.lastSpec = null;
      renderOffice();
    });

    document.getElementById("pelicanHud").textContent = "距离：0 m · 最高：" + P.best + " m";
    updateCircleHud(null);
    drawPelicanScene();
    drawCircleScene();
    renderOffice();

    // --- Inkline Town UI & Pointer Wiring ---
    const paletteEl = document.getElementById("inkTilePalette");
    const eraserBtn = document.getElementById("btnInkEraser");
    const moodBar = document.getElementById("inkMoodBar");
    const styleBar = document.getElementById("inkStyleBar");
    const ratioBar = document.getElementById("inkRatioBar");
    const stampInput = document.getElementById("inkStampInput");
    const unlockCodeInput = document.getElementById("inkUnlockCode");
    const unlockBtn = document.getElementById("btnUnlockInkPro");
    const unlockStatus = document.getElementById("inkUnlockStatus");
    const btnDailyTown = document.getElementById("btnDailyTown");
    const btnRandomTown = document.getElementById("btnRandomTown");
    const btnClearTown = document.getElementById("btnClearTown");
    const btnExport1080 = document.getElementById("btnExportInk1080");
    const btnExport4K = document.getElementById("btnExportInk4K");

    function syncInkPaletteUI() {
      if (paletteEl) {
        paletteEl.querySelectorAll(".inktown-tile-btn").forEach((btn) => {
          btn.classList.toggle("active", !I.eraser && btn.dataset.tile === I.selectedTile);
        });
      }
      if (eraserBtn) {
        eraserBtn.classList.toggle("active", I.eraser);
        eraserBtn.setAttribute("aria-pressed", I.eraser ? "true" : "false");
      }
    }

    function syncInkMoodUI() {
      if (!moodBar) return;
      moodBar.querySelectorAll("[data-mood]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mood === I.mood);
      });
    }

    function syncInkStyleUI() {
      if (!styleBar) return;
      styleBar.querySelectorAll("[data-style]").forEach((btn) => {
        const key = btn.dataset.style;
        const cfg = INK_STYLES[key];
        btn.classList.toggle("active", key === I.style);
        const badge = btn.querySelector(".inktown-badge");
        if (badge && cfg && cfg.pro) {
          badge.textContent = I.proUnlocked ? "已解锁" : "Pro";
        }
      });
    }

    function syncInkRatioUI() {
      if (!ratioBar) return;
      ratioBar.querySelectorAll("[data-ratio]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.ratio === I.ratio);
      });
    }

    function syncInkProUI() {
      syncInkStyleUI();
      if (btnExport4K) {
        btnExport4K.textContent = I.proUnlocked ? "✨ 导出 4K 无水印壁纸 (已解锁)" : "✨ 导出 4K 无水印壁纸 (Pro)";
      }
      if (unlockStatus && I.proUnlocked) {
        unlockStatus.className = "inktown-status ok";
        unlockStatus.textContent = "Pro 已激活：4K 无水印三端导出与 3 套 Pro 建筑风格包（江南水乡 / 京都町屋 / 欧洲古镇）已全部解锁！";
      }
    }

    if (paletteEl) {
      paletteEl.innerHTML = "";
      INK_TILES.forEach((tile) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inktown-tile-btn";
        btn.dataset.tile = tile.id;
        btn.title = tile.name;
        btn.innerHTML = '<span class="inktown-tile-ico">' + tile.icon + '</span><span class="inktown-tile-name">' + tile.name + "</span>";
        btn.addEventListener("click", () => {
          I.selectedTile = tile.id;
          I.eraser = false;
          SoundFX.playChoice();
          syncInkPaletteUI();
        });
        paletteEl.appendChild(btn);
      });
    }

    if (eraserBtn) {
      eraserBtn.addEventListener("click", () => {
        I.eraser = !I.eraser;
        SoundFX.playChoice();
        syncInkPaletteUI();
      });
    }

    if (moodBar) {
      moodBar.querySelectorAll("[data-mood]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = btn.dataset.mood;
          if (!INK_MOODS[next]) return;
          I.mood = next;
          SoundFX.playChoice();
          syncInkMoodUI();
          saveInkTownState();
          drawInkTownScene();
        });
      });
    }

    if (styleBar) {
      styleBar.querySelectorAll("[data-style]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = btn.dataset.style;
          const cfg = INK_STYLES[next];
          if (!cfg) return;
          if (cfg.pro && !I.proUnlocked) {
            SoundFX.playInvalid();
            if (unlockStatus) {
              unlockStatus.className = "inktown-status err";
              unlockStatus.textContent = "「" + cfg.label + "」为 Pro 建筑风格包，请在下方输入 PF4K-XXXX-XXXX-CCCC 离线激活码解锁。";
            }
            if (unlockCodeInput) unlockCodeInput.focus();
            return;
          }
          I.style = next;
          SoundFX.playChoice();
          syncInkStyleUI();
          saveInkTownState();
          drawInkTownScene();
        });
      });
    }

    if (ratioBar) {
      ratioBar.querySelectorAll("[data-ratio]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = btn.dataset.ratio;
          if (!INK_RATIOS[next]) return;
          I.ratio = next;
          SoundFX.playChoice();
          syncInkRatioUI();
        });
      });
    }

    if (stampInput) {
      stampInput.addEventListener("input", () => {
        I.stampText = stampInput.value.slice(0, 24);
        saveInkTownState();
      });
    }

    if (btnDailyTown) {
      btnDailyTown.addEventListener("click", () => {
        I.grid = generateTownGridFromSeed("daily:" + getLocalDateString());
        SoundFX.playReveal();
        saveInkTownState();
        drawInkTownScene();
      });
    }

    if (btnRandomTown) {
      btnRandomTown.addEventListener("click", () => {
        I.grid = generateTownGridFromSeed("rand:" + Date.now() + ":" + Math.random());
        SoundFX.playPencilScratch();
        saveInkTownState();
        drawInkTownScene();
      });
    }

    if (btnClearTown) {
      btnClearTown.addEventListener("click", () => {
        I.grid = createEmptyInkGrid();
        SoundFX.playErase();
        saveInkTownState();
        drawInkTownScene();
      });
    }

    if (btnExport1080) {
      btnExport1080.addEventListener("click", () => exportInkTownWallpaper("1080p"));
    }
    if (btnExport4K) {
      btnExport4K.addEventListener("click", () => exportInkTownWallpaper("4k"));
    }

    if (unlockCodeInput && unlockBtn) {
      unlockCodeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          unlockBtn.click();
        }
      });
    }

    if (unlockBtn) {
      unlockBtn.addEventListener("click", () => {
        const raw = unlockCodeInput ? unlockCodeInput.value : "";
        const res = verifyInkProCode(raw);
        if (res.ok) {
          I.proUnlocked = true;
          safeStorageSet(INK_PRO_KEY, JSON.stringify({ unlocked: true, code: res.normalized }));
          SoundFX.playReveal();
          syncInkProUI();
          drawInkTownScene();
        } else {
          SoundFX.playInvalid();
          if (unlockStatus) {
            unlockStatus.className = "inktown-status err";
            unlockStatus.textContent = "激活码校验未通过：请确认格式为 PF4K-XXXX-XXXX-CCCC（零联网纯本地校验）。";
          }
        }
      });
    }

    if (inkCanvas) {
      const getInkLogicalPoint = (e) => {
        const rect = inkCanvas.getBoundingClientRect();
        const w = rect.width || INK_W;
        const h = rect.height || INK_H;
        return {
          x: ((e.clientX - rect.left) / w) * INK_W,
          y: ((e.clientY - rect.top) / h) * INK_H
        };
      };

      inkCanvas.addEventListener("contextmenu", (e) => e.preventDefault());

      inkCanvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        try {
          if (typeof inkCanvas.setPointerCapture === "function" && e.pointerId != null) {
            inkCanvas.setPointerCapture(e.pointerId);
          }
        } catch (_) {}
        const pt = getInkLogicalPoint(e);
        const cell = screenToInkCell(pt.x, pt.y);
        const rightClick = e.button === 2;
        I.painting = true;
        I.pointerId = e.pointerId != null ? e.pointerId : 0;
        I.paintMode = (rightClick || I.eraser) ? "erase" : "place";
        I.lastPaintedKey = "";
        I.hoverCell = cell;
        if (cell) {
          applyInkCellAction(cell.r, cell.c, I.paintMode === "erase");
        } else {
          drawInkTownScene();
        }
      });

      inkCanvas.addEventListener("pointermove", (e) => {
        const pt = getInkLogicalPoint(e);
        const cell = screenToInkCell(pt.x, pt.y);
        const changedHover =
          (cell && !I.hoverCell) ||
          (!cell && I.hoverCell) ||
          (cell && I.hoverCell && (cell.r !== I.hoverCell.r || cell.c !== I.hoverCell.c));
        I.hoverCell = cell;
        if (I.painting) {
          if (e.pointerId != null && e.pointerId !== I.pointerId) return;
          e.preventDefault();
          if (cell) {
            applyInkCellAction(cell.r, cell.c, I.paintMode === "erase");
          }
        } else if (changedHover) {
          drawInkTownScene();
        }
      });

      const endInkPaint = (e) => {
        if (!I.painting) return;
        if (e && e.pointerId != null && e.pointerId !== I.pointerId) return;
        try {
          if (typeof inkCanvas.releasePointerCapture === "function" && e && e.pointerId != null) {
            if (typeof inkCanvas.hasPointerCapture !== "function" || inkCanvas.hasPointerCapture(e.pointerId)) {
              inkCanvas.releasePointerCapture(e.pointerId);
            }
          }
        } catch (_) {}
        I.painting = false;
        I.pointerId = null;
        I.lastPaintedKey = "";
        if (e && e.pointerType !== "mouse" && I.hoverCell) {
          I.hoverCell = null;
          drawInkTownScene();
        }
      };

      inkCanvas.addEventListener("pointerup", endInkPaint);
      inkCanvas.addEventListener("pointercancel", endInkPaint);
      inkCanvas.addEventListener("lostpointercapture", endInkPaint);
      inkCanvas.addEventListener("pointerleave", () => {
        if (!I.painting && I.hoverCell) {
          I.hoverCell = null;
          drawInkTownScene();
        }
      });
    }

    // Load saved layout or generate today's harmonious miniature town on first visit
    if (!loadInkTownState()) {
      I.grid = generateTownGridFromSeed("daily:" + getLocalDateString());
    }
    if (stampInput) stampInput.value = I.stampText;
    syncInkPaletteUI();
    syncInkMoodUI();
    syncInkRatioUI();
    syncInkProUI();
    drawInkTownScene();

    // --- Reflex Bench bindings ---
    const reflexPad = document.getElementById("reflexPad");
    const btnResetReflex = document.getElementById("btnResetReflex");
    const btnPosterReflex = document.getElementById("btnPosterReflex");

    if (reflexPad) {
      reflexPad.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        focusReflexPad();
        handleReflexTrigger();
      });
    }

    if (btnResetReflex) {
      btnResetReflex.addEventListener("click", () => {
        SoundFX.playChoice();
        resetReflexGame();
        focusReflexPad();
      });
    }

    if (btnPosterReflex) {
      btnPosterReflex.addEventListener("click", () => {
        if (R.lastSpec) downloadPosterPng(R.lastSpec);
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!vR || vR.hidden) return;
      if (posterModalEl && !posterModalEl.hidden) return;
      if (isStageInputBlocked()) return;
      const isSpace = e.key === " " || e.code === "Space";
      const isEnter = e.key === "Enter";
      if (!isSpace && !isEnter) return;
      const targetEl = e.target;
      if (
        targetEl &&
        targetEl !== reflexPad &&
        (targetEl.tagName === "BUTTON" ||
          targetEl.tagName === "INPUT" ||
          targetEl.tagName === "TEXTAREA" ||
          targetEl.tagName === "A")
      ) {
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      handleReflexTrigger();
    });

    renderReflexUI();

    // --- Coffee Pour bindings ---
    const btnPourCoffee = document.getElementById("btnPourCoffee");
    const btnResetCoffee = document.getElementById("btnResetCoffee");
    const btnPosterCoffee = document.getElementById("btnPosterCoffee");

    const bindCoffeeHoldTarget = (el) => {
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        if (K.pointerHolding) return;
        beginCoffeePourInput("pointer");
        if (!K.pointerHolding) return;
        try {
          if (typeof el.setPointerCapture === "function" && e.pointerId != null) {
            el.setPointerCapture(e.pointerId);
          }
        } catch (_) {}
        K.pointerId = e.pointerId != null ? e.pointerId : 0;
        K.pointerSource = el;
      });

      const handleCoffeePointerRelease = (e) => {
        if (!K.pointerHolding || K.pointerSource !== el) return;
        if (e && e.pointerId != null && K.pointerId != null && e.pointerId !== K.pointerId) return;
        try {
          if (typeof el.releasePointerCapture === "function" && e && e.pointerId != null) {
            if (typeof el.hasPointerCapture !== "function" || el.hasPointerCapture(e.pointerId)) {
              el.releasePointerCapture(e.pointerId);
            }
          }
        } catch (_) {}
        if (e && (e.type === "pointercancel" || e.type === "lostpointercapture")) {
          cancelCoffeePourAndLoop();
        } else {
          endCoffeePourInput("pointer");
        }
      };

      el.addEventListener("pointerup", handleCoffeePointerRelease);
      el.addEventListener("pointercancel", handleCoffeePointerRelease);
      el.addEventListener("lostpointercapture", handleCoffeePointerRelease);
    };

    bindCoffeeHoldTarget(btnPourCoffee);
    bindCoffeeHoldTarget(coffeeCanvas);

    if (btnResetCoffee) {
      btnResetCoffee.addEventListener("click", () => {
        SoundFX.playChoice();
        resetCoffeeGame();
      });
    }

    if (btnPosterCoffee) {
      btnPosterCoffee.addEventListener("click", () => {
        if (K.lastSpec) downloadPosterPng(K.lastSpec);
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!vK || vK.hidden) return;
      if (posterModalEl && !posterModalEl.hidden) return;
      if (isStageInputBlocked()) return;
      const isSpace = e.key === " " || e.code === "Space";
      if (!isSpace) return;
      const targetEl = e.target;
      if (
        targetEl &&
        targetEl !== btnPourCoffee &&
        (targetEl.tagName === "BUTTON" ||
          targetEl.tagName === "INPUT" ||
          targetEl.tagName === "TEXTAREA" ||
          targetEl.tagName === "A")
      ) {
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      beginCoffeePourInput("key");
    });

    window.addEventListener("keyup", (e) => {
      const isSpace = e.key === " " || e.code === "Space";
      if (!isSpace) return;
      if (K.keyHolding) {
        endCoffeePourInput("key");
      }
    });

    resetCoffeeGame();

    // --- Blind 10.00s bindings ---
    const blind10Pad = document.getElementById("blind10Pad");
    const btnResetBlind10 = document.getElementById("btnResetBlind10");
    const btnPosterBlind10 = document.getElementById("btnPosterBlind10");

    if (blind10Pad) {
      blind10Pad.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        focusBlind10Pad();
        handleBlind10Trigger();
      });
    }

    if (btnResetBlind10) {
      btnResetBlind10.addEventListener("click", () => {
        SoundFX.playChoice();
        resetBlind10Game();
        focusBlind10Pad();
      });
    }

    if (btnPosterBlind10) {
      btnPosterBlind10.addEventListener("click", () => {
        if (B.lastSpec) downloadPosterPng(B.lastSpec);
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!vB || vB.hidden) return;
      if (posterModalEl && !posterModalEl.hidden) return;
      if (isStageInputBlocked()) return;
      const isSpace = e.key === " " || e.code === "Space";
      const isEnter = e.key === "Enter";
      if (!isSpace && !isEnter) return;
      const targetEl = e.target;
      if (
        targetEl &&
        targetEl !== blind10Pad &&
        (targetEl.tagName === "BUTTON" ||
          targetEl.tagName === "INPUT" ||
          targetEl.tagName === "TEXTAREA" ||
          targetEl.tagName === "A")
      ) {
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      handleBlind10Trigger();
    });

    renderBlind10UI();

    // --- Perfect Cake Slicer bindings ---
    const btnResetCake = document.getElementById("btnResetCake");
    const btnPosterCake = document.getElementById("btnPosterCake");

    if (cakeCanvas) {
      const getCakeLogicalPoint = (e) => {
        const rect = cakeCanvas.getBoundingClientRect();
        const w = rect.width || CAKE_W;
        const h = rect.height || CAKE_H;
        return {
          x: ((e.clientX - rect.left) / w) * CAKE_W,
          y: ((e.clientY - rect.top) / h) * CAKE_H
        };
      };

      cakeCanvas.addEventListener("pointerdown", (e) => {
        if (CAKE.slicing) return;
        if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
        if (CAKE.phase === "finished") {
          if (performance.now() >= CAKE.cooldownUntil) {
            e.preventDefault();
            SoundFX.playChoice();
            resetCakeGame();
          }
          return;
        }
        if (CAKE.phase !== "ready") return;
        e.preventDefault();
        try {
          if (typeof cakeCanvas.setPointerCapture === "function" && e.pointerId != null) {
            cakeCanvas.setPointerCapture(e.pointerId);
          }
        } catch (_) {}

        const resEl = document.getElementById("cakeResult");
        if (resEl) resEl.hidden = true;

        const pt = getCakeLogicalPoint(e);
        CAKE.slicing = true;
        CAKE.pointerId = e.pointerId != null ? e.pointerId : 0;
        CAKE.sliceStart = pt;
        CAKE.sliceEnd = pt;
        SoundFX.playDrawStart();
        drawCakeScene();
      });

      cakeCanvas.addEventListener("pointermove", (e) => {
        if (!CAKE.slicing) return;
        if (e.pointerId != null && e.pointerId !== CAKE.pointerId) return;
        e.preventDefault();
        CAKE.sliceEnd = getCakeLogicalPoint(e);
        drawCakeScene();
      });

      const releaseCakeCapture = (e) => {
        try {
          if (typeof cakeCanvas.releasePointerCapture === "function" && e && e.pointerId != null) {
            if (typeof cakeCanvas.hasPointerCapture !== "function" || cakeCanvas.hasPointerCapture(e.pointerId)) {
              cakeCanvas.releasePointerCapture(e.pointerId);
            }
          }
        } catch (_) {}
      };

      cakeCanvas.addEventListener("pointerup", (e) => {
        if (!CAKE.slicing) return;
        if (e && e.pointerId != null && e.pointerId !== CAKE.pointerId) return;
        releaseCakeCapture(e);
        const startPt = CAKE.sliceStart;
        const endPt = e ? getCakeLogicalPoint(e) : CAKE.sliceEnd;
        CAKE.slicing = false;
        CAKE.pointerId = null;
        CAKE.sliceStart = null;
        CAKE.sliceEnd = null;
        if (startPt && endPt) {
          evaluateCakeSlice(startPt, endPt);
        } else {
          drawCakeScene();
        }
      });

      const abortCakePointer = (e) => {
        if (!CAKE.slicing) return;
        if (e && e.pointerId != null && e.pointerId !== CAKE.pointerId) return;
        releaseCakeCapture(e);
        CAKE.slicing = false;
        CAKE.pointerId = null;
        CAKE.sliceStart = null;
        CAKE.sliceEnd = null;
        drawCakeScene();
      };

      cakeCanvas.addEventListener("pointercancel", abortCakePointer);
      cakeCanvas.addEventListener("lostpointercapture", abortCakePointer);
    }

    if (btnResetCake) {
      btnResetCake.addEventListener("click", () => {
        SoundFX.playChoice();
        resetCakeGame();
      });
    }

    if (btnPosterCake) {
      btnPosterCake.addEventListener("click", () => {
        if (CAKE.lastSpec) downloadPosterPng(CAKE.lastSpec);
      });
    }

    resetCakeGame();

    // --- Color Hue Eagle Eye bindings ---
    const hueGrid = document.getElementById("hueGrid");
    const btnStartHue = document.getElementById("btnStartHue");
    const btnPosterHue = document.getElementById("btnPosterHue");

    if (hueGrid) {
      hueGrid.addEventListener("click", (e) => {
        const tileBtn = e.target && e.target.closest ? e.target.closest(".hue-tile") : null;
        if (!tileBtn) return;
        handleHueTileClick(tileBtn);
      });
    }

    if (btnStartHue) {
      btnStartHue.addEventListener("click", () => {
        startHueGame();
      });
    }

    if (btnPosterHue) {
      btnPosterHue.addEventListener("click", () => {
        if (H.lastSpec) downloadPosterPng(H.lastSpec);
      });
    }

    generateHueRound(1);
    renderHueUI();
  });
})();
