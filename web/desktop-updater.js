(function () {
  "use strict";
  if (typeof window === "undefined" || !window.__TAURI__ || !window.__TAURI__.core) {
    return;
  }

  const invoke = window.__TAURI__.core.invoke;
  const listen = window.__TAURI__.event && window.__TAURI__.event.listen;
  let currentVersion = "0.1.0";
  let modalEl = null;
  let unlistenProgress = null;

  function ensureStyles() {
    if (document.getElementById("pfDesktopUpdaterStyle")) return;
    const style = document.createElement("style");
    style.id = "pfDesktopUpdaterStyle";
    style.textContent = [
      ".pf-upd-pill{margin-left:auto;display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;border:1.5px solid #1f8a70;background:#eef8f4;color:#166b56;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;transition:transform 0.12s ease,background 0.15s ease}",
      ".pf-upd-pill:hover{border-color:#1f8a70;color:#1f8a70}",
      ".pf-upd-pill.has-update{background:#1f8a70;color:#fff;border-color:#1f8a70}",
      ".pf-upd-backdrop{position:fixed;inset:0;background:rgba(28,24,20,0.48);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999}",
      ".pf-upd-backdrop[hidden]{display:none}",
      ".pf-upd-card{width:min(460px,100%);background:#faf7f0;color:#221e1a;border:1px solid #d9d0c1;border-radius:16px;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,0.22);font-family:system-ui,-apple-system,sans-serif}",
      ".pf-upd-title{margin:0 0 6px;font-size:17px;font-weight:800}",
      ".pf-upd-meta{font-size:12.5px;color:#6c6256;margin-bottom:10px}",
      ".pf-upd-notes{max-height:160px;overflow:auto;background:#fffdf9;border:1px solid #e6dfd2;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.55;white-space:pre-wrap;margin-bottom:12px}",
      ".pf-upd-bar-wrap{height:8px;background:#e8e1d3;border-radius:999px;overflow:hidden;margin-bottom:10px}",
      ".pf-upd-bar{height:100%;width:0%;background:#1f8a70;transition:width 0.15s ease}",
      ".pf-upd-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}",
      ".pf-upd-btn{padding:8px 14px;border-radius:10px;border:1px solid #d9d0c1;background:#fffdf9;color:#221e1a;font-size:13px;font-weight:700;cursor:pointer}",
      ".pf-upd-btn.primary{background:#1f8a70;color:#fff;border-color:#1f8a70}",
      ".pf-upd-btn:disabled{opacity:0.6;cursor:not-allowed}"
    ].join("");
    document.head.appendChild(style);
  }

  function ensureModal() {
    if (modalEl) return modalEl;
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
          '<button type="button" class="pf-upd-btn" id="pfUpdLater">稍后再说</button>' +
          '<button type="button" class="pf-upd-btn primary" id="pfUpdInstall">立即更新并重启</button>' +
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
    m.querySelector("#pfUpdNotes").textContent = (info.body && String(info.body).trim()) || "包含最新自动迭代小游戏与体验优化，点击即可自动升级。";
    m.querySelector("#pfUpdBarWrap").hidden = true;
    m.querySelector("#pfUpdStatus").hidden = true;
    m.querySelector("#pfUpdInstall").disabled = false;
    m.querySelector("#pfUpdLater").disabled = false;
    m.hidden = false;
  }

  async function runCheck(pill, silent) {
    pill.disabled = true;
    const prevText = pill.textContent;
    if (!silent) pill.textContent = "检查更新中…";
    try {
      const info = await invoke("check_app_update");
      if (info && info.current_version) currentVersion = info.current_version;
      if (info && info.available) {
        pill.classList.add("has-update");
        pill.textContent = "⬆ 新版本 v" + info.version;
        showUpdateModal(info);
      } else {
        pill.classList.remove("has-update");
        pill.textContent = "v" + currentVersion + (silent ? " · ↻ 检查更新" : " · 已是最新");
      }
    } catch (_err) {
      pill.textContent = silent ? ("v" + currentVersion + " · ↻ 检查更新") : ("v" + currentVersion + " · 暂无法连网");
    } finally {
      pill.disabled = false;
      if (!silent && pill.textContent === "检查更新中…") pill.textContent = prevText;
    }
  }

  async function boot() {
    ensureStyles();
    try {
      const v = await invoke("get_app_version");
      if (v) currentVersion = String(v);
    } catch (_err) {}
    const brand = document.querySelector(".topbar .brand");
    if (brand) { brand.style.width = "100%"; brand.style.alignItems = "center"; }
    const host = brand || document.querySelector(".topbar") || document.body;
    const pill = document.createElement("button");
    pill.type = "button";
    pill.id = "pfDesktopUpdateBtn";
    pill.className = "pf-upd-pill";
    pill.textContent = "v" + currentVersion + " · ↻ 检查更新";
    pill.addEventListener("click", function () {
      runCheck(pill, false);
    });
    host.appendChild(pill);
    setTimeout(function () {
      runCheck(pill, true);
    }, 3500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
