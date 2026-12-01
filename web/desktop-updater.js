(function () {
  "use strict";

  const GAME_TAB_IDS = [
    "tabPelican",
    "tabOffice",
    "tabCircle",
    "tabInkTown",
    "tabReflex",
    "tabCoffee",
    "tabBlind10"
  ];
  const GAME_VIEW_IDS = [
    "viewPelican",
    "viewOffice",
    "viewCircle",
    "viewInkTown",
    "viewReflex",
    "viewCoffee",
    "viewBlind10"
  ];

  const isTauri = typeof window !== "undefined" && Boolean(window.__TAURI__ && window.__TAURI__.core);
  const invoke = isTauri ? window.__TAURI__.core.invoke : null;
  const listen = isTauri && window.__TAURI__.event ? window.__TAURI__.event.listen : null;

  let currentVersion = "0.2.0";
  let modalEl = null;
  let unlistenProgress = null;

  function safeGet(k) {
    try { return window.localStorage.getItem(k); } catch (_e) { return null; }
  }
  function safeSet(k, v) {
    try { window.localStorage.setItem(k, v); } catch (_e) {}
  }

  function refreshDashboardStats() {
    const el = document.getElementById("kpiRecordsVal");
    if (!el) return;
    let count = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i) || "";
        if (/best|record|high|pelican|circle|reflex|coffee|blind10|inktown/i.test(k)) {
          const val = window.localStorage.getItem(k);
          if (val && val !== "0" && val !== "{}" && val !== "[]") count++;
        }
      }
    } catch (_e) {}
    el.textContent = Math.min(7, count) + " / 7";
  }

  function showHomeView() {
    const home = document.getElementById("viewHome");
    const tabHome = document.getElementById("tabHome");
    const tbHome = document.getElementById("tbHomeBtn");
    GAME_VIEW_IDS.forEach(function (id) {
      const v = document.getElementById(id);
      if (v) v.hidden = true;
    });
    GAME_TAB_IDS.forEach(function (id) {
      const t = document.getElementById(id);
      if (t) t.classList.remove("active");
    });
    if (home) home.hidden = false;
    if (tabHome) tabHome.classList.add("active");
    if (tbHome) tbHome.classList.add("active");
    refreshDashboardStats();
  }

  function hideHomeView() {
    const home = document.getElementById("viewHome");
    const tabHome = document.getElementById("tabHome");
    const tbHome = document.getElementById("tbHomeBtn");
    if (home) home.hidden = true;
    if (tabHome) tabHome.classList.remove("active");
    if (tbHome) tbHome.classList.remove("active");
  }

  function launchGameTab(tabId) {
    hideHomeView();
    const el = document.getElementById(tabId);
    if (el) el.click();
  }

  function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    safeSet("playforge_theme", dark ? "dark" : "light");
    const ico = document.getElementById("icoTheme");
    if (ico) {
      ico.innerHTML = dark
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
        : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
    }
  }

  function ensureUpdaterModalStyles() {
    if (document.getElementById("pfDesktopUpdaterStyle")) return;
    const style = document.createElement("style");
    style.id = "pfDesktopUpdaterStyle";
    style.textContent = [
      ".pf-upd-backdrop{position:fixed;inset:0;background:rgba(17,24,39,0.52);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999;backdrop-filter:blur(3px)}",
      ".pf-upd-backdrop[hidden]{display:none}",
      ".pf-upd-card{width:min(440px,100%);background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:12px;padding:18px 20px;box-shadow:var(--shadow)}",
      ".pf-upd-title{margin:0 0 6px;font-size:16px;font-weight:700}",
      ".pf-upd-meta{font-size:12.5px;color:var(--muted);margin-bottom:10px}",
      ".pf-upd-notes{max-height:160px;overflow:auto;background:var(--sb-bg);border:1px solid var(--border);border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.55;white-space:pre-wrap;margin-bottom:12px}",
      ".pf-upd-bar-wrap{height:7px;background:var(--surface-soft);border-radius:999px;overflow:hidden;margin-bottom:10px}",
      ".pf-upd-bar{height:100%;width:0%;background:var(--jade);transition:width 0.15s ease}",
      ".pf-upd-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}"
    ].join("");
    document.head.appendChild(style);
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    ensureUpdaterModalStyles();
    modalEl = document.createElement("div");
    modalEl.className = "pf-upd-backdrop";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.innerHTML =
      '<div class="pf-upd-card">' +
        '<h3 class="pf-upd-title" id="pfUpdTitle">发现新版本</h3>' +
        '<div class="pf-upd-meta" id="pfUpdMeta"></div>' +
        '<div class="pf-upd-notes" id="pfUpdNotes"></div>' +
        '<div class="pf-upd-bar-wrap" id="pfUpdBarWrap" hidden><div class="pf-upd-bar" id="pfUpdBar"></div></div>' +
        '<div class="pf-upd-meta" id="pfUpdStatus" hidden></div>' +
        '<div class="pf-upd-actions">' +
          '<button type="button" class="btn" id="pfUpdLater">稍后再说</button>' +
          '<button type="button" class="btn btn-jade" id="pfUpdInstall">立即更新并重启</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modalEl);
    modalEl.addEventListener("click", function (e) {
      if (e.target === modalEl) modalEl.hidden = true;
    });
    modalEl.querySelector("#pfUpdLater").addEventListener("click", function () {
      modalEl.hidden = true;
    });
    modalEl.querySelector("#pfUpdInstall").addEventListener("click", startInstall);
    return modalEl;
  }

  async function startInstall() {
    if (!invoke) return;
    const m = ensureModal();
    const installBtn = m.querySelector("#pfUpdInstall");
    const laterBtn = m.querySelector("#pfUpdLater");
    const barWrap = m.querySelector("#pfUpdBarWrap");
    const bar = m.querySelector("#pfUpdBar");
    const status = m.querySelector("#pfUpdStatus");
    installBtn.disabled = true;
    laterBtn.disabled = true;
    barWrap.hidden = false;
    status.hidden = false;
    status.textContent = "正在下载并校验更新签名…";
    bar.style.width = "10%";

    if (listen && !unlistenProgress) {
      try {
        unlistenProgress = await listen("updater://progress", function (evt) {
          const p = evt && evt.payload ? evt.payload : {};
          if (p.finished) {
            bar.style.width = "100%";
            status.textContent = "下载完成，正在安装并重启…";
            return;
          }
          if (p.total && p.total > 0) {
            const pct = Math.min(98, Math.max(5, Math.round((p.downloaded / p.total) * 100)));
            bar.style.width = pct + "%";
            status.textContent = "正在下载更新：" + pct + "%";
          } else if (p.downloaded) {
            status.textContent = "正在下载更新：" + Math.round(p.downloaded / 1024) + " KB";
          }
        });
      } catch (_err) {}
    }

    try {
      await invoke("install_app_update");
    } catch (err) {
      status.textContent = "更新失败：" + String(err || "未知错误");
      installBtn.disabled = false;
      laterBtn.disabled = false;
    }
  }

  function showUpdateModal(info) {
    const m = ensureModal();
    m.querySelector("#pfUpdTitle").textContent = "发现新版本 v" + (info.version || "");
    m.querySelector("#pfUpdMeta").textContent = "当前版本 v" + (info.current_version || currentVersion) + " → 新版本 v" + (info.version || "");
    m.querySelector("#pfUpdNotes").textContent = (info.body && String(info.body).trim()) || "包含最新桌面工作台升级与小游戏优化，点击即可自动更新。";
    m.querySelector("#pfUpdBarWrap").hidden = true;
    m.querySelector("#pfUpdStatus").hidden = true;
    m.querySelector("#pfUpdInstall").disabled = false;
    m.querySelector("#pfUpdLater").disabled = false;
    m.hidden = false;
  }

  async function runCheck(silent) {
    const pill = document.getElementById("pfDesktopUpdateBtn");
    const label = document.getElementById("pfDesktopUpdateLabel");
    if (!invoke) {
      if (!silent && label) label.textContent = "v" + currentVersion + " · Web";
      return;
    }
    if (pill) pill.disabled = true;
    if (!silent && label) label.textContent = "检查中…";
    try {
      const info = await invoke("check_app_update");
      if (info && info.current_version) currentVersion = info.current_version;
      if (info && info.available) {
        if (pill) pill.classList.add("has-update");
        if (label) label.textContent = "新版本 v" + info.version;
        showUpdateModal(info);
      } else {
        if (pill) pill.classList.remove("has-update");
        if (label) label.textContent = silent ? ("v" + currentVersion) : ("v" + currentVersion + " 最新");
      }
    } catch (_err) {
      if (label) label.textContent = silent ? ("v" + currentVersion) : ("v" + currentVersion + " 离线");
    } finally {
      if (pill) pill.disabled = false;
    }
  }

  async function boot() {
    applyTheme(safeGet("playforge_theme") === "dark");

    const tabHome = document.getElementById("tabHome");
    const tbHome = document.getElementById("tbHomeBtn");
    if (tabHome) tabHome.addEventListener("click", showHomeView);
    if (tbHome) tbHome.addEventListener("click", showHomeView);

    GAME_TAB_IDS.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", hideHomeView, true);
    });

    document.querySelectorAll("[data-launch]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        launchGameTab(btn.getAttribute("data-launch"));
      });
    });

    function launchRandom() {
      const pick = GAME_TAB_IDS[Math.floor(Math.random() * GAME_TAB_IDS.length)];
      launchGameTab(pick);
    }
    const tbRand = document.getElementById("tbRandomBtn");
    const actRand = document.getElementById("actRandom");
    if (tbRand) tbRand.addEventListener("click", launchRandom);
    if (actRand) actRand.addEventListener("click", launchRandom);

    const searchEl = document.getElementById("sbSearchInput");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        const q = (searchEl.value || "").trim().toLowerCase();
        document.querySelectorAll(".tabs .tab").forEach(function (t) {
          if (t.id === "tabHome") return;
          const hay = ((t.getAttribute("data-search") || "") + " " + (t.textContent || "")).toLowerCase();
          t.classList.toggle("is-hidden-by-search", Boolean(q) && hay.indexOf(q) === -1);
        });
      });
    }

    function toggleSidebar() {
      const shell = document.getElementById("appShell");
      if (shell) shell.classList.toggle("sb-collapsed");
    }
    const btnSb = document.getElementById("btnToggleSidebar");
    const actSb = document.getElementById("actSidebar");
    if (btnSb) btnSb.addEventListener("click", toggleSidebar);
    if (actSb) actSb.addEventListener("click", toggleSidebar);

    function toggleTheme() {
      applyTheme(!document.body.classList.contains("dark"));
    }
    const btnTheme = document.getElementById("btnThemeToggle");
    const actTheme = document.getElementById("actTheme");
    if (btnTheme) btnTheme.addEventListener("click", toggleTheme);
    if (actTheme) actTheme.addEventListener("click", toggleTheme);

    window.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "0") { showHomeView(); return; }
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < GAME_TAB_IDS.length) {
        launchGameTab(GAME_TAB_IDS[idx]);
      }
    });

    const updBtn = document.getElementById("pfDesktopUpdateBtn");
    const actUpd = document.getElementById("actUpdate");
    if (updBtn) updBtn.addEventListener("click", function () { runCheck(false); });
    if (actUpd) actUpd.addEventListener("click", function () { runCheck(false); });

    if (isTauri && invoke) {
      const wc = document.getElementById("pfWinControls");
      if (wc) wc.hidden = false;
      const minBtn = document.getElementById("pfWinMin");
      const maxBtn = document.getElementById("pfWinMax");
      const closeBtn = document.getElementById("pfWinClose");
      const dragSpacer = document.getElementById("tbDragSpacer");
      if (minBtn) minBtn.addEventListener("click", function () { invoke("window_minimize").catch(function () {}); });
      if (maxBtn) maxBtn.addEventListener("click", function () { invoke("window_toggle_maximize").catch(function () {}); });
      if (closeBtn) closeBtn.addEventListener("click", function () { invoke("window_close").catch(function () {}); });
      if (dragSpacer) dragSpacer.addEventListener("dblclick", function () { invoke("window_toggle_maximize").catch(function () {}); });

      try {
        const v = await invoke("get_app_version");
        if (v) currentVersion = String(v);
      } catch (_err) {}
      const label = document.getElementById("pfDesktopUpdateLabel");
      if (label) label.textContent = "v" + currentVersion;
      setTimeout(function () { runCheck(true); }, 3000);
    }

    refreshDashboardStats();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
