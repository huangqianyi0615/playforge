(function () {
  "use strict";

  const DEFAULT_APP_VERSION = "0.3.0";
  const DEFAULT_REPO_SLUG = "huangqianyi0615/playforge";
  const REPO_URL_PREFIX = "https://github.com/huangqianyi0615/playforge";
  const DEFAULT_RELEASES_URL = "https://github.com/huangqianyi0615/playforge/releases";
  const RELEASES_API_URL = "https://api.github.com/repos/huangqianyi0615/playforge/releases?per_page=10";
  const LATEST_RELEASE_API_URL = "https://api.github.com/repos/huangqianyi0615/playforge/releases/latest";
  const DEFAULT_PAGES_URL = "https://huangqianyi0615.github.io/playforge/";
  const PAGES_URL_PREFIX = "https://huangqianyi0615.github.io/playforge";

  const BUILTIN_CHANGELOG = [
    {
      version: "0.3.0",
      date: "2026-12-02",
      highlights: [
        "全新双态「实体卡带游戏大厅 + 沉浸单游戏舞台」架构：启动直达 3×3 温暖编辑部纸感卡带大厅，9 幅纯离线手绘风矢量版画封面告别文字标签墙",
        "新增「今日推荐挑战」横卡、9 键实时 BEST 成绩徽章与「已探索 X / 9」点阵进度灯，补齐 60 秒打工人生存最佳成绩持久化",
        "支持按「物理手感 / 极限反应 / 创意造景」分类筛选与「随机来一款」一键开玩，内置零溢出 390px 手机端双列卡带自适应",
        "单游戏舞台升级顶栏返回大厅、快速切换浮层菜单（自动暂停定时类游戏 + Esc 协调防键盘穿透）、紧凑静音按钮与底部三段式连刷导航栏"
      ]
    },
    {
      version: "0.2.1",
      date: "2026-12-01",
      highlights: [
        "升级温暖编辑部日间风无边框一体化桌面顶栏与 DBX 级「更新中心」（版本胶囊、新版绿点角标、实时下载进度条与历史版本清单）",
        "新增零成本 PWA 离线安装支持与 5 套实像素应用图标，适配移动端安全区与 390px 窄屏单行零溢出",
        "修复「精准手冲咖啡」松手惯性窗防续倒、结算冷却防跳关、溢出水滴清理与目标刻度避让杯柄等 4 项细节",
        "3:4 成绩海报与手绘壁纸支持原生系统「另存为」弹窗，提供取消状态提示并保留浏览器自动降级下载",
        "Tauri 2 桌面壳补齐元信息读取、白名单安全外链跳转与 Windows 被动静默更新模式"
      ]
    },
    {
      version: "0.2.0",
      date: "2026-12-01",
      highlights: [
        "新增「毫秒反应力测试」「精准手冲咖啡」「10.00 秒盲按停表」「一刀平分蛋糕」「色感鹰眼辨色」5 款纯前端小游戏",
        "上线「手绘微缩造景（Inkline Town）」等距线稿小城搭建器，支持 4 种情绪光影与多比例高清壁纸导出",
        "接入 Tauri 2 跨平台原生桌面打包与签名增量自动更新通道"
      ]
    },
    {
      version: "0.1.0",
      date: "2026-11-30",
      highlights: [
        "首发「鹈鹕骑车平衡」「60 秒打工人生存」「完美画圆挑战」3 款创意物理小游戏",
        "内置纯本地 Canvas 3:4 小红书成绩晒图海报工坊与 Web Audio 合成音效引擎"
      ]
    }
  ];

  const SVG_ICONS = {
    cloud: '<svg class="pf-ico pf-ico-cloud" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 13v8l-4-4"/><path d="m12 21 4-4"/><path d="M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284"/></svg>',
    close: '<svg class="pf-ico" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    refresh: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    refreshSpin: '<svg class="pf-ico pf-ico-sm pf-uc-spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    checkCircle: '<svg class="pf-ico pf-uc-status-ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
    sparkles: '<svg class="pf-ico pf-uc-status-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>',
    alertCircle: '<svg class="pf-ico pf-uc-status-err" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    chevronDown: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    chevronUp: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>',
    download: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    external: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>'
  };

  let currentVersion = DEFAULT_APP_VERSION;
  let repoSlug = DEFAULT_REPO_SLUG;
  let releasesUrl = DEFAULT_RELEASES_URL;
  let pagesUrl = DEFAULT_PAGES_URL;
  let updateState = "idle"; // idle | checking | available | downloading | latest | error
  let availableVersion = "";
  let availableNotes = "";
  let downloadPercent = 0;
  let downloadFinished = false;
  let errorMsg = "";
  let activeTab = "app"; // app | changelog
  let historyOpen = false;
  let historyLoaded = false;
  let historyLoading = false;
  let historyItems = [];
  let modalEl = null;
  let returnFocusEl = null;
  let unlistenProgress = null;

  function getTauriApi() {
    const t = typeof window !== "undefined" ? window.__TAURI__ : null;
    const isTauri = Boolean(t && t.core && typeof t.core.invoke === "function");
    return {
      isTauri: isTauri,
      invoke: isTauri ? t.core.invoke : null,
      listen: isTauri && t.event && typeof t.event.listen === "function" ? t.event.listen : null
    };
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeVersion(v) {
    return String(v || "").trim().replace(/^v/i, "").split("-")[0];
  }

  function isNewerVersion(remoteVer, curVer) {
    const a = normalizeVersion(remoteVer).split(".").map(function (n) { return parseInt(n, 10) || 0; });
    const b = normalizeVersion(curVer).split(".").map(function (n) { return parseInt(n, 10) || 0; });
    const len = Math.max(a.length, b.length, 3);
    for (let i = 0; i < len; i++) {
      const av = a[i] || 0;
      const bv = b[i] || 0;
      if (av !== bv) return av > bv;
    }
    return false;
  }

  function sanitizeReleaseUrl(candidate) {
    const raw = String(candidate || "").trim();
    const prefixes = [REPO_URL_PREFIX, PAGES_URL_PREFIX];
    for (let i = 0; i < prefixes.length; i++) {
      const prefix = prefixes[i];
      if (raw === prefix || raw.indexOf(prefix + "/") === 0) {
        return raw;
      }
    }
    return releasesUrl;
  }

  function openExternalUrl(url) {
    const safeUrl = sanitizeReleaseUrl(url);
    const api = getTauriApi();
    if (api.isTauri && api.invoke) {
      api.invoke("open_external_url", { url: safeUrl }).catch(function () {
        window.open(safeUrl, "_blank", "noopener,noreferrer");
      });
      return;
    }
    window.open(safeUrl, "_blank", "noopener,noreferrer");
  }

  function syncTopbarChrome() {
    const btn = document.getElementById("pfDesktopUpdateBtn");
    const label = document.getElementById("pfDesktopUpdateLabel");
    const dot = document.getElementById("pfDesktopUpdateDot");
    const hasUpdate = updateState === "available" && Boolean(availableVersion);

    if (label) {
      label.textContent = "v" + currentVersion;
    }
    if (btn) {
      btn.classList.toggle("has-update", hasUpdate);
      const tip = hasUpdate
        ? "发现新版本 v" + availableVersion + "，点击打开更新中心"
        : "打开更新中心";
      btn.title = tip;
      btn.setAttribute("aria-label", tip);
    }
    if (dot) {
      dot.hidden = !hasUpdate;
    }
  }

  function isModalOpen() {
    return Boolean(modalEl && !modalEl.hidden);
  }

  function closeModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    const prev = returnFocusEl;
    returnFocusEl = null;
    if (prev && prev.isConnected && typeof prev.focus === "function") {
      try {
        prev.focus();
      } catch (_err) {}
    }
  }

  function isBlockedGameKey(e) {
    const key = e.key || "";
    const code = e.code || "";
    return (
      key === " " ||
      code === "Space" ||
      key === "Enter" ||
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "a" ||
      key === "A" ||
      key === "d" ||
      key === "D"
    );
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "pfUpdateCenterModal";
    modalEl.className = "pf-uc-backdrop";
    modalEl.hidden = true;
    modalEl.addEventListener("click", function (e) {
      if (e.target === modalEl) closeModal();
    });
    modalEl.addEventListener("keydown", function (e) {
      if (!isModalOpen()) return;
      if (isBlockedGameKey(e)) {
        e.stopPropagation();
      }
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  async function loadHistory(force) {
    if (historyLoading) return;
    if (historyLoaded && !force) return;
    historyLoading = true;
    renderModal();
    try {
      const resp = await fetch(RELEASES_API_URL, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (resp.ok) {
        const items = await resp.json();
        if (Array.isArray(items)) {
          historyItems = items
            .filter(function (it) { return Boolean(it && typeof it === "object"); })
            .map(function (it) {
              return {
                tag: String(it.tag_name || ""),
                name: String(it.name || it.tag_name || ""),
                date: String(it.published_at || "").slice(0, 10),
                url: sanitizeReleaseUrl(it.html_url || releasesUrl),
                notes: String(it.body || "").trim()
              };
            })
            .filter(function (x) { return Boolean(x.tag); });
        }
      }
    } catch (_err) {
      // Offline or rate-limited: fallback to BUILTIN_CHANGELOG
    } finally {
      historyLoading = false;
      historyLoaded = true;
      renderModal();
    }
  }

  function renderStatusHtml() {
    const api = getTauriApi();

    if (updateState === "checking") {
      return (
        '<div class="pf-uc-status-row">' +
          SVG_ICONS.refreshSpin +
          '<span>正在检查 PlayForge 最新版本…</span>' +
        '</div>'
      );
    }

    if (updateState === "available") {
      const notesHtml = availableNotes
        ? '<div class="pf-uc-notes">' + escapeHtml(availableNotes) + '</div>'
        : "";
      const subText = api.isTauri
        ? "支持签名增量热更新，点击下方按钮即可自动下载并原地重启升级。"
        : "已检测到最新 GitHub Release，点击右下角前往下载桌面客户端或查看发行说明。";
      return (
        '<div>' +
          '<div class="pf-uc-status-row pf-uc-status-avail">' +
            SVG_ICONS.sparkles +
            '<span>发现新版本 v' + escapeHtml(availableVersion) + '（当前版本 v' + escapeHtml(currentVersion) + '）</span>' +
          '</div>' +
          '<p class="pf-uc-sub">' + escapeHtml(subText) + '</p>' +
          notesHtml +
        '</div>'
      );
    }

    if (updateState === "downloading") {
      const pct = Math.min(100, Math.max(0, Math.round(downloadPercent)));
      const widthPct = Math.max(6, pct);
      const labelText = downloadFinished
        ? "下载完成，正在安装并重启…"
        : "正在下载签名更新包 v" + availableVersion + "…";
      return (
        '<div class="pf-uc-progress-box" id="pfUpdProgressBox">' +
          '<div class="pf-uc-progress-head">' +
            '<span>' + escapeHtml(labelText) + '</span>' +
            '<span class="pf-uc-progress-pct" id="pfUpdProgressPct">' + pct + '%</span>' +
          '</div>' +
          '<div class="pf-uc-progress-track">' +
            '<div class="pf-uc-progress-fill" id="pfUpdProgressBar" style="width:' + widthPct + '%"></div>' +
          '</div>' +
        '</div>'
      );
    }

    if (updateState === "error") {
      const msg = errorMsg || "网络异常，可直接打开发布页手动下载更新。";
      return (
        '<div class="pf-uc-status-row pf-uc-status-err">' +
          SVG_ICONS.alertCircle +
          '<span>检查或下载更新失败：' + escapeHtml(msg) + '</span>' +
        '</div>'
      );
    }

    const calmText = api.isTauri
      ? "PlayForge 桌面端已是最新版本（v" + currentVersion + "）。"
      : "当前为纯离线网页 / PWA 版（v" + currentVersion + "），可随时添加到主屏幕，或点击下方检查最新 Release 并下载原生桌面端。";
    return (
      '<div class="pf-uc-status-row">' +
        SVG_ICONS.checkCircle +
        '<span>' + escapeHtml(calmText) + '</span>' +
      '</div>'
    );
  }

  function renderHistoryHtml() {
    const count = historyItems.length > 0 ? historyItems.length : (historyLoaded ? BUILTIN_CHANGELOG.length : 0);
    const countSuffix = count > 0 ? "（" + count + "）" : "";
    let listHtml = "";

    if (historyOpen) {
      if (historyLoading && historyItems.length === 0) {
        listHtml = '<div class="pf-uc-history-list"><div class="pf-uc-history-loading">正在拉取 GitHub Releases 历史版本…</div></div>';
      } else if (historyItems.length > 0) {
        listHtml = '<div class="pf-uc-history-list">' + historyItems.map(function (item) {
          const isCur = normalizeVersion(item.tag) === normalizeVersion(currentVersion);
          return (
            '<a class="pf-uc-history-row" href="' + escapeHtml(item.url) + '" data-external-url="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
              '<span class="pf-uc-history-left">' +
                '<span class="pf-uc-tag">' + escapeHtml(item.tag) + '</span>' +
                (isCur ? '<span class="pf-uc-badge-cur">当前</span>' : '') +
              '</span>' +
              '<span class="pf-uc-history-right">' +
                '<span class="pf-uc-date">' + escapeHtml(item.date) + '</span>' +
                SVG_ICONS.external +
              '</span>' +
            '</a>'
          );
        }).join("") + '</div>';
      } else {
        listHtml = '<div class="pf-uc-history-list">' + BUILTIN_CHANGELOG.map(function (c) {
          const isCur = normalizeVersion(c.version) === normalizeVersion(currentVersion);
          return (
            '<div class="pf-uc-history-row">' +
              '<span class="pf-uc-history-left">' +
                '<span class="pf-uc-tag">v' + escapeHtml(c.version) + '</span>' +
                (isCur ? '<span class="pf-uc-badge-cur">当前</span>' : '') +
              '</span>' +
              '<span class="pf-uc-history-right">' +
                '<span class="pf-uc-date">' + escapeHtml(c.date) + '</span>' +
              '</span>' +
            '</div>'
          );
        }).join("") + '</div>';
      }
    }

    return (
      '<div class="pf-uc-accordion">' +
        '<button type="button" class="pf-uc-acc-trigger" id="pfUpdHistoryToggle" aria-expanded="' + (historyOpen ? "true" : "false") + '">' +
          '<span>历史版本' + escapeHtml(countSuffix) + '</span>' +
          (historyOpen ? SVG_ICONS.chevronUp : SVG_ICONS.chevronDown) +
        '</button>' +
        listHtml +
      '</div>'
    );
  }

  function renderChangelogHtml() {
    return (
      '<div class="pf-uc-changelog" id="pfUpdChangelogList">' +
        BUILTIN_CHANGELOG.map(function (entry) {
          const isCur = normalizeVersion(entry.version) === normalizeVersion(currentVersion);
          const bullets = entry.highlights || [];
          return (
            '<div class="pf-uc-cl-entry">' +
              '<div class="pf-uc-cl-head">' +
                '<div class="pf-uc-history-left">' +
                  '<span class="pf-uc-cl-ver">v' + escapeHtml(entry.version) + '</span>' +
                  (isCur ? '<span class="pf-uc-badge-cur">当前版本</span>' : '') +
                '</div>' +
                '<span class="pf-uc-date">' + escapeHtml(entry.date) + '</span>' +
              '</div>' +
              '<ul class="pf-uc-cl-list">' +
                bullets.map(function (line) { return '<li>' + escapeHtml(line) + '</li>'; }).join("") +
              '</ul>' +
            '</div>'
          );
        }).join("") +
      '</div>'
    );
  }

  function renderModal() {
    if (!modalEl) return;
    const api = getTauriApi();
    const busy = updateState === "checking" || updateState === "downloading";
    const bodyHtml = activeTab === "app"
      ? ('<div class="pf-uc-stack">' + renderStatusHtml() + renderHistoryHtml() + '</div>')
      : renderChangelogHtml();

    const recheckText = api.isTauri ? "重新检查" : "检查最新 Release";
    const rightBtnHtml = (updateState === "available" && api.isTauri)
      ? (
        '<button type="button" class="pf-uc-btn pf-uc-btn-emerald" id="pfUpdInstallBtn">' +
          SVG_ICONS.download +
          '<span>立即更新到 v' + escapeHtml(availableVersion) + '</span>' +
        '</button>'
      )
      : (
        '<a class="pf-uc-btn pf-uc-btn-primary" id="pfUpdDownloadBtn" href="' + escapeHtml(releasesUrl) + '" data-external-url="' + escapeHtml(releasesUrl) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>打开发布页</span>' +
          SVG_ICONS.external +
        '</a>'
      );

    modalEl.innerHTML =
      '<div class="pf-uc-dialog" role="dialog" aria-modal="true" aria-labelledby="pfUcTitle">' +
        '<div class="pf-uc-header">' +
          '<div class="pf-uc-title-wrap">' +
            SVG_ICONS.cloud +
            '<h2 class="pf-uc-title" id="pfUcTitle">更新中心</h2>' +
          '</div>' +
          '<button type="button" class="pf-uc-close" id="pfUcCloseBtn" aria-label="关闭更新中心">' +
            SVG_ICONS.close +
          '</button>' +
        '</div>' +
        '<div class="pf-uc-tabs" role="tablist">' +
          '<button type="button" role="tab" class="pf-uc-tab' + (activeTab === "app" ? " is-active" : "") + '" data-uc-tab="app" aria-selected="' + (activeTab === "app" ? "true" : "false") + '">PlayForge</button>' +
          '<button type="button" role="tab" class="pf-uc-tab' + (activeTab === "changelog" ? " is-active" : "") + '" data-uc-tab="changelog" aria-selected="' + (activeTab === "changelog" ? "true" : "false") + '">更新日志</button>' +
        '</div>' +
        '<div class="pf-uc-body">' + bodyHtml + '</div>' +
        '<div class="pf-uc-footer">' +
          '<button type="button" class="pf-uc-btn pf-uc-btn-ghost" id="pfUpdCheckBtn"' + (busy ? ' disabled' : '') + '>' +
            (updateState === "checking" ? SVG_ICONS.refreshSpin : SVG_ICONS.refresh) +
            '<span>' + escapeHtml(recheckText) + '</span>' +
          '</button>' +
          rightBtnHtml +
        '</div>' +
      '</div>';

    const closeBtn = modalEl.querySelector("#pfUcCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);

    modalEl.querySelectorAll("[data-uc-tab]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        activeTab = tabBtn.getAttribute("data-uc-tab") === "changelog" ? "changelog" : "app";
        renderModal();
      });
    });

    const histBtn = modalEl.querySelector("#pfUpdHistoryToggle");
    if (histBtn) {
      histBtn.addEventListener("click", function () {
        historyOpen = !historyOpen;
        renderModal();
        if (historyOpen && !historyLoaded) {
          loadHistory(false);
        }
      });
    }

    const checkBtn = modalEl.querySelector("#pfUpdCheckBtn");
    if (checkBtn) {
      checkBtn.addEventListener("click", function () {
        runCheck(false);
        if (historyOpen) loadHistory(true);
      });
    }

    const installBtn = modalEl.querySelector("#pfUpdInstallBtn");
    if (installBtn) {
      installBtn.addEventListener("click", startInstall);
    }

    modalEl.querySelectorAll("[data-external-url]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        const apiNow = getTauriApi();
        if (apiNow.isTauri && apiNow.invoke) {
          e.preventDefault();
          openExternalUrl(link.getAttribute("data-external-url") || releasesUrl);
        }
      });
    });
  }

  function openModal() {
    ensureModal();
    if (document.activeElement && document.activeElement !== document.body && !modalEl.contains(document.activeElement)) {
      returnFocusEl = document.activeElement;
    } else {
      returnFocusEl = null;
    }
    modalEl.hidden = false;
    renderModal();
    const closeBtn = modalEl.querySelector("#pfUcCloseBtn");
    if (closeBtn && typeof closeBtn.focus === "function") {
      try {
        closeBtn.focus();
      } catch (_err) {}
    }
    const api = getTauriApi();
    if (api.isTauri && (updateState === "idle" || updateState === "error")) {
      runCheck(false);
    }
  }

  async function startInstall() {
    const api = getTauriApi();
    if (!api.isTauri || !api.invoke) return;
    if (updateState === "downloading") return;

    updateState = "downloading";
    downloadPercent = 6;
    downloadFinished = false;
    errorMsg = "";
    renderModal();

    if (api.listen && !unlistenProgress) {
      try {
        unlistenProgress = await api.listen("updater://progress", function (evt) {
          const p = evt && evt.payload ? evt.payload : {};
          if (p.finished) {
            downloadPercent = 100;
            downloadFinished = true;
            renderModal();
            return;
          }
          if (p.total && p.total > 0) {
            downloadPercent = Math.min(99, Math.max(6, Math.round((p.downloaded / p.total) * 100)));
            renderModal();
          } else if (p.downloaded) {
            downloadPercent = Math.min(95, Math.max(downloadPercent, 15));
            renderModal();
          }
        });
      } catch (_err) {}
    }

    try {
      await api.invoke("install_app_update");
    } catch (err) {
      updateState = "error";
      errorMsg = String(err || "下载或安装更新失败，请稍后重试。");
      syncTopbarChrome();
      renderModal();
    }
  }

  async function runCheck(silent) {
    if (updateState === "checking" || updateState === "downloading") return;
    const api = getTauriApi();

    if (!api.isTauri || !api.invoke) {
      if (silent) return;
      updateState = "checking";
      errorMsg = "";
      renderModal();
      try {
        const resp = await fetch(LATEST_RELEASE_API_URL, {
          headers: { Accept: "application/vnd.github+json" }
        });
        if (resp.status === 404) {
          updateState = "latest";
          availableVersion = "";
          availableNotes = "";
        } else if (!resp.ok) {
          throw new Error("HTTP " + resp.status);
        } else {
          const data = await resp.json();
          const remoteVer = normalizeVersion(data && data.tag_name);
          if (remoteVer && isNewerVersion(remoteVer, currentVersion)) {
            updateState = "available";
            availableVersion = remoteVer;
            availableNotes = String((data && data.body) || "").trim();
          } else {
            updateState = "latest";
            availableVersion = "";
            availableNotes = "";
          }
        }
      } catch (err) {
        updateState = "error";
        errorMsg = String((err && err.message) || "网络异常，可直接打开发布页手动更新。");
      }
      syncTopbarChrome();
      renderModal();
      return;
    }

    if (!silent) {
      updateState = "checking";
      errorMsg = "";
      renderModal();
    }

    try {
      const info = await api.invoke("check_app_update");
      if (info && info.current_version) {
        currentVersion = normalizeVersion(info.current_version) || currentVersion;
      }
      if (info && info.available && info.version) {
        updateState = "available";
        availableVersion = normalizeVersion(info.version);
        availableNotes = String(info.body || "").trim();
      } else {
        updateState = "latest";
        availableVersion = "";
        availableNotes = "";
      }
    } catch (err) {
      if (silent) {
        updateState = "idle";
      } else {
        updateState = "error";
        errorMsg = String((err && err.message) || err || "网络异常，可直接打开发布页手动更新。");
      }
    }
    syncTopbarChrome();
    if (isModalOpen()) renderModal();
  }

  async function boot() {
    syncTopbarChrome();

    const updBtn = document.getElementById("pfDesktopUpdateBtn");
    if (updBtn) {
      updBtn.addEventListener("click", openModal);
    }

    // Capture-phase keyboard guard: Escape closes Update Center first; game keys blocked while modal is open
    window.addEventListener("keydown", function (e) {
      if (!isModalOpen()) return;
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        closeModal();
        e.stopImmediatePropagation();
        return;
      }
      if (isBlockedGameKey(e)) {
        const insideModal = Boolean(modalEl && e.target && modalEl.contains(e.target));
        const tag = (e.target && e.target.tagName) || "";
        const allowNativeActivate =
          insideModal &&
          ((e.key === "Enter" && (tag === "BUTTON" || tag === "A")) ||
            ((e.key === " " || e.code === "Space") && tag === "BUTTON"));
        if (allowNativeActivate) {
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    const api = getTauriApi();
    if (api.isTauri && api.invoke) {
      const wc = document.getElementById("pfWinControls");
      if (wc) wc.hidden = false;
      const minBtn = document.getElementById("pfBtnMin");
      const maxBtn = document.getElementById("pfBtnMax");
      const closeBtn = document.getElementById("pfBtnClose");
      const dragSpacer = document.getElementById("pfDragSpacer");
      if (minBtn) minBtn.addEventListener("click", function () { api.invoke("window_minimize").catch(function () {}); });
      if (maxBtn) maxBtn.addEventListener("click", function () { api.invoke("window_toggle_maximize").catch(function () {}); });
      if (closeBtn) closeBtn.addEventListener("click", function () { api.invoke("window_close").catch(function () {}); });
      if (dragSpacer) dragSpacer.addEventListener("dblclick", function () { api.invoke("window_toggle_maximize").catch(function () {}); });

      try {
        const meta = await api.invoke("get_desktop_meta");
        if (meta && typeof meta === "object") {
          if (meta.version) currentVersion = normalizeVersion(meta.version) || currentVersion;
          if (meta.repo_slug) repoSlug = String(meta.repo_slug);
          if (meta.releases_url) releasesUrl = sanitizeReleaseUrl(meta.releases_url);
          if (meta.pages_url) pagesUrl = sanitizeReleaseUrl(meta.pages_url);
        }
      } catch (_metaErr) {
        try {
          const v = await api.invoke("get_app_version");
          if (v) currentVersion = normalizeVersion(v) || currentVersion;
        } catch (_verErr) {}
      }
      window.__PLAYFORGE_DESKTOP_META__ = {
        version: currentVersion,
        repoSlug: repoSlug,
        releasesUrl: releasesUrl,
        pagesUrl: pagesUrl
      };
      syncTopbarChrome();
      setTimeout(function () { runCheck(true); }, 3000);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
