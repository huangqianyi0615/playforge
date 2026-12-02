"""Unit & HTTP integration tests for PlayForge Creative Mini-Game Studio."""

from __future__ import annotations

import json
import re
import struct
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from playforge import __version__ as PLAYFORGE_VERSION
from playforge.engine import (
    GAME_CATALOG,
    evaluate_circle_rank,
    evaluate_office_persona,
    evaluate_reflex_rank,
    pelican_rank,
)
from playforge.server import create_server

REPO_ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = REPO_ROOT / "web"


class PlayForgeTest(unittest.TestCase):
    def test_pelican_rank_tiers(self) -> None:
        self.assertEqual(pelican_rank(300)["tier"], "S")
        self.assertEqual(pelican_rank(160)["tier"], "A")
        self.assertEqual(pelican_rank(80)["tier"], "B")
        self.assertEqual(pelican_rank(12)["tier"], "C")

    def test_pelican_rank_rejects_bool_and_non_finite(self) -> None:
        for bad in (True, False, float("nan"), float("inf"), float("-inf"), 10**400):
            with self.assertRaises(ValueError):
                pelican_rank(bad)

    def test_office_persona_clamping_and_archetypes(self) -> None:
        # 1. s <= 15: 随时掀桌发疯文学大师 (S)
        s_crazy = evaluate_office_persona(-10, 20, 40)
        self.assertEqual(s_crazy["stats"]["sanity"], 0)
        self.assertEqual(s_crazy["tier"], "S")
        self.assertEqual(s_crazy["title"], "随时掀桌发疯文学大师")

        # 2. m >= 75 and c >= 50: 带薪摸鱼太极宗师 (S)
        s_slack = evaluate_office_persona(80, 90, 70)
        self.assertEqual(s_slack["tier"], "S")
        self.assertEqual(s_slack["title"], "带薪摸鱼太极宗师")

        # 3. c >= 75: 搞钱机器铁血打工人 (A)
        s_money = evaluate_office_persona(50, 40, 85)
        self.assertEqual(s_money["tier"], "A")
        self.assertEqual(s_money["title"], "搞钱机器铁血打工人")

        # 4. s >= 70: 职场防PUA禅修大师 (A)
        s_zen = evaluate_office_persona(75, 40, 40)
        self.assertEqual(s_zen["tier"], "A")
        self.assertEqual(s_zen["title"], "职场防PUA禅修大师")

        # 5. else: 倔强存活普通碳基牛马 (B)
        s_base = evaluate_office_persona(50, 50, 50)
        self.assertEqual(s_base["tier"], "B")
        self.assertEqual(s_base["title"], "倔强存活普通碳基牛马")

    def test_office_persona_rejects_bool_and_non_finite(self) -> None:
        for bad in (True, False, float("nan"), float("inf"), float("-inf")):
            with self.assertRaises(ValueError):
                evaluate_office_persona(bad, 50, 50)
            with self.assertRaises(ValueError):
                evaluate_office_persona(50, bad, 50)
            with self.assertRaises(ValueError):
                evaluate_office_persona(50, 50, bad)

    def test_circle_rank_tiers_clamping_and_validation(self) -> None:
        s_rank = evaluate_circle_rank(95.0)
        self.assertEqual(s_rank["tier"], "S")
        self.assertEqual(s_rank["title"], "人形圆规转世")
        self.assertEqual(s_rank["score"], 95.0)

        high = evaluate_circle_rank(120.5)
        self.assertEqual(high["tier"], "S")
        self.assertEqual(high["score"], 99.9)

        a_rank = evaluate_circle_rank(88.0)
        self.assertEqual(a_rank["tier"], "A")
        self.assertEqual(a_rank["title"], "几何课代表本尊")

        b_rank = evaluate_circle_rank(75.0)
        self.assertEqual(b_rank["tier"], "B")
        self.assertEqual(b_rank["title"], "灵魂画手土豆侠")

        c_rank = evaluate_circle_rank(74.9)
        self.assertEqual(c_rank["tier"], "C")
        self.assertEqual(c_rank["title"], "抽象派毕加索传人")

        low = evaluate_circle_rank(-12.3)
        self.assertEqual(low["tier"], "C")
        self.assertEqual(low["score"], 0.0)

        for bad in (True, False, float("nan"), float("inf"), float("-inf"), 10**400):
            with self.assertRaises(ValueError):
                evaluate_circle_rank(bad)
        with self.assertRaises(TypeError):
            evaluate_circle_rank(None)  # type: ignore[arg-type]

    def test_reflex_rank_tiers_and_validation(self) -> None:
        s_rank = evaluate_reflex_rank(200)
        self.assertEqual(s_rank["tier"], "S")
        self.assertEqual(s_rank["title"], "F1 现役车手")
        self.assertEqual(s_rank["avg_ms"], 200.0)

        a_rank = evaluate_reflex_rank(260)
        self.assertEqual(a_rank["tier"], "A")
        self.assertEqual(a_rank["title"], "电竞职业反应")

        b_rank = evaluate_reflex_rank(340)
        self.assertEqual(b_rank["tier"], "B")
        self.assertEqual(b_rank["title"], "冰美式续命人类")

        c_rank = evaluate_reflex_rank(340.1)
        self.assertEqual(c_rank["tier"], "C")
        self.assertEqual(c_rank["title"], "树懒本懒")

        for bad in (0, -1, -0.5, True, False, float("nan"), float("inf"), float("-inf"), 10**400):
            with self.assertRaises(ValueError):
                evaluate_reflex_rank(bad)
        with self.assertRaises(TypeError):
            evaluate_reflex_rank(None)  # type: ignore[arg-type]

    def test_static_web_zero_cdn_and_poster_renderer_present(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")
        self.assertNotIn("https://", html)
        self.assertNotIn("http://", html)
        self.assertNotIn("https://", js)
        self.assertNotIn("http://", js)
        self.assertNotIn("https://", css)
        self.assertNotIn("http://", css)
        self.assertIn("pelicanCanvas", html)
        self.assertIn("downloadPosterPng", js)
        self.assertEqual(len(GAME_CATALOG), 5)
        self.assertEqual(
            [g["id"] for g in GAME_CATALOG],
            ["pelican-ride", "office-chaos", "perfect-circle", "inkline-town", "reflex-bench"],
        )
        for item in GAME_CATALOG:
            for key in ("id", "title", "subtitle", "badge"):
                self.assertTrue(item.get(key))

    def test_pelican_loop_controls_and_damping_regressions(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        self.assertIn("cancelAnimationFrame", js)
        self.assertIn("stopPelican", js)
        self.assertIn("Math.pow(0.96, dt * 60)", js)
        self.assertNotIn("P.angVel *= 0.96;", js)
        self.assertIn("pointercancel", js)
        self.assertIn("lostpointercapture", js)
        self.assertIn("blur", js)

        thumb_lines = [line for line in css.splitlines() if ".thumb-btn" in line and ":active" not in line]
        self.assertTrue(thumb_lines, "Expected .thumb-btn rule in web/styles.css")
        thumb_rule = thumb_lines[0]
        self.assertIn("user-select: none", thumb_rule)
        self.assertIn("touch-action: none", thumb_rule)

    def test_sound_toggle_web_audio_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="btnSoundToggle"', html)
        self.assertIn("aria-pressed", html)
        self.assertIn("AudioContext", js)
        self.assertIn("webkitAudioContext", js)
        self.assertIn("pf_sound_muted", js)
        self.assertNotIn("http://", html)
        self.assertNotIn("https://", html)
        self.assertNotIn("http://", js)
        self.assertNotIn("https://", js)

    def test_storage_safety_timestep_dpr_and_pointer_capture(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        # 1. Safe localStorage wrappers and no bare pf_pelican_best localStorage calls
        self.assertIn("function safeStorageGet(", js)
        self.assertIn("function safeStorageSet(", js)
        self.assertIn('safeStorageGet("pf_pelican_best"', js)
        self.assertIn('safeStorageSet("pf_pelican_best"', js)
        self.assertNotIn('localStorage.getItem("pf_pelican_best")', js)
        self.assertNotIn('localStorage.setItem("pf_pelican_best"', js)

        # 2. First-frame timestep guard & positive dt lower bound
        self.assertIn("P.lastTs = 0;", js)
        self.assertNotIn("P.lastTs = performance.now();", js)
        self.assertIn("ts > P.lastTs", js)
        self.assertIn("Math.max(0.001, Math.min(0.05,", js)
        self.assertIn("Math.pow(0.96, dt * 60)", js)
        self.assertIn("cancelAnimationFrame", js)
        self.assertIn("stopPelican", js)

        # 3. DPR scaling for pelicanCanvas with logical 880x400 coordinates
        self.assertIn("PELICAN_W = 880", js)
        self.assertIn("PELICAN_H = 400", js)
        self.assertIn("devicePixelRatio", js)
        self.assertIn("ctx.setTransform(dpr, 0, 0, dpr, 0, 0)", js)

        # 4. Safe setPointerCapture on pointerdown & Pelican tab keydown guard
        self.assertIn("setPointerCapture", js)
        self.assertIn("if (vP.hidden) return;", js)

        # 5. Zero external http/https links
        self.assertNotIn("http://", js)
        self.assertNotIn("https://", js)

    def test_perfect_circle_game_markup_logic_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure & touch-action:none on #circleCanvas
        for token in (
            'id="tabCircle"',
            'id="viewCircle"',
            'id="circleHud"',
            'id="circleCanvas"',
            'id="btnResetCircle"',
            'id="btnPosterCircle"',
            'id="circleResult"',
            "touch-action:none",
        ):
            self.assertIn(token, html)

        circle_canvas_lines = [line for line in html.splitlines() if 'id="circleCanvas"' in line]
        self.assertTrue(circle_canvas_lines, "Expected #circleCanvas element in web/index.html")
        self.assertIn("touch-action:none", circle_canvas_lines[0])
        self.assertIn('width="880"', circle_canvas_lines[0])
        self.assertIn('height="440"', circle_canvas_lines[0])

        # 2. Safe localStorage persistence for pf_circle_best
        self.assertIn('safeStorageGet("pf_circle_best"', js)
        self.assertIn('safeStorageSet("pf_circle_best"', js)
        self.assertNotIn('localStorage.getItem("pf_circle_best")', js)
        self.assertNotIn('localStorage.setItem("pf_circle_best"', js)

        # 3. Pointer lifecycle, scoring tiers, poster wiring & tab switch stopPelican()
        for token in (
            'getElementById("circleCanvas")',
            'getElementById("tabCircle")',
            'getElementById("viewCircle")',
            'getElementById("btnPosterCircle")',
            'circleCanvas.addEventListener("pointerdown"',
            'circleCanvas.addEventListener("pointermove"',
            'circleCanvas.addEventListener("pointerup"',
            'circleCanvas.addEventListener("pointercancel"',
            'circleCanvas.addEventListener("lostpointercapture"',
            "downloadPosterPng(C.lastSpec)",
            "if (!isP) stopPelican();",
        ):
            self.assertIn(token, js)

        # 4. Zero external http/https links
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_poster_modal_preview_download_cleanup_and_responsive_css(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. Accessible #posterModal preview, download & cleanup logic in web/app.js
        for token in (
            "function downloadPosterPng(",
            'modal.id = "posterModal"',
            'setAttribute("role", "dialog")',
            'setAttribute("aria-modal", "true")',
            'img.id = "posterPreviewImg"',
            'img.alt = "PlayForge 3:4 成绩海报预览"',
            "📱 手机 / 微信端可长按图片保存到相册",
            "⬇️ 保存 PNG 海报",
            "toBlob",
            "createObjectURL",
            "revokeObjectURL",
            'toDataURL("image/png")',
            'e.key === "Escape"',
        ):
            self.assertIn(token, js)

        # 2. Warm editorial responsive styles in web/styles.css
        for token in (
            ".poster-modal",
            ".poster-sheet",
            ".poster-preview-img",
            "max-width: 100%",
            "max-height: 68vh",
            "width: auto",
            "height: auto",
            "@media (max-width: 640px)",
        ):
            self.assertIn(token, css)

        # 3. Zero external http/https links
        for content in (js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_inkline_town_markup_engine_export_pro_unlock_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering before #btnSoundToggle & touch-action:none on #inkTownCanvas
        self.assertLess(html.index('id="tabInkTown"'), html.index('id="btnSoundToggle"'))
        for token in (
            'id="tabInkTown"',
            'id="viewInkTown"',
            'id="inkTownHud"',
            'id="inkTownCanvas"',
            'id="inkTilePalette"',
            'id="btnInkEraser"',
            'id="inkMoodBar"',
            'data-mood="dawn"',
            'data-mood="afternoon"',
            'data-mood="sunset"',
            'data-mood="snow"',
            'id="inkStyleBar"',
            'data-style="classic"',
            'data-style="jiangnan"',
            'data-style="kyoto"',
            'data-style="europe"',
            'id="btnDailyTown"',
            'id="btnRandomTown"',
            'id="btnClearTown"',
            'id="inkStampInput"',
            'value="精神避难所 · 今日小城"',
            'maxlength="24"',
            'id="inkRatioBar"',
            'data-ratio="3:4"',
            'data-ratio="9:16"',
            'data-ratio="16:9"',
            'id="btnExportInk1080"',
            'id="btnExportInk4K"',
            'id="inkUnlockCode"',
            'id="btnUnlockInkPro"',
            'id="inkUnlockStatus"',
        ):
            self.assertIn(token, html)

        ink_canvas_lines = [line for line in html.splitlines() if 'id="inkTownCanvas"' in line]
        self.assertTrue(ink_canvas_lines, "Expected #inkTownCanvas element in web/index.html")
        self.assertIn('width="880"', ink_canvas_lines[0])
        self.assertIn('height="520"', ink_canvas_lines[0])
        self.assertIn("touch-action:none", ink_canvas_lines[0])

        # 2. All 16 architectural/landscape tiles defined in web/app.js
        for tile_id in (
            "bookshop",
            "cafe",
            "cottage",
            "clocktower",
            "lighthouse",
            "bridge",
            "ginkgo",
            "pine",
            "lake",
            "boat",
            "teahouse",
            "greenhouse",
            "windmill",
            "plaza",
            "lamp",
            "archway",
        ):
            self.assertIn(f'id: "{tile_id}"', js)

        # 3. Isometric hand-drawn engine, paper grain, Web Audio pencil synth, export & offline PF4K verifier
        for token in (
            "INK_GRID = 7",
            "function inkLine(",
            "function inkPoly(",
            "function inkHatch(",
            "function getPaperGrainCanvas(",
            "function screenToInkCell(",
            "function generateTownGridFromSeed(",
            "function getLocalDateString(",
            "function verifyInkProCode(",
            "PF4K-",
            "function openPosterModalWithCanvas(",
            "function exportInkTownWallpaper(",
            "playPencilScratch",
            "playErase",
            "createBiquadFilter",
            '"bandpass"',
            "w1080: 1080, h1080: 1440, w4k: 2160, h4k: 2880",
            "w1080: 1080, h1080: 1920, w4k: 2160, h4k: 3840",
            "w1080: 1920, h1080: 1080, w4k: 3840, h4k: 2160",
            'inkCanvas.addEventListener("pointerdown"',
            'inkCanvas.addEventListener("pointermove"',
            'inkCanvas.addEventListener("pointerup"',
            'inkCanvas.addEventListener("pointercancel"',
            'inkCanvas.addEventListener("lostpointercapture"',
            'switchTab("inktown")',
        ):
            self.assertIn(token, js)

        # 4. Safe storage keys for Inkline Town (no bare localStorage calls)
        self.assertIn('INK_STATE_KEY = "pf_inktown_state"', js)
        self.assertIn('INK_PRO_KEY = "pf_inktown_pro"', js)
        self.assertIn("safeStorageGet(INK_STATE_KEY", js)
        self.assertIn("safeStorageSet(INK_STATE_KEY", js)
        self.assertIn("safeStorageGet(INK_PRO_KEY", js)
        self.assertIn("safeStorageSet(INK_PRO_KEY", js)
        self.assertNotIn('localStorage.getItem("pf_inktown_state")', js)
        self.assertNotIn('localStorage.setItem("pf_inktown_state"', js)
        self.assertNotIn('localStorage.getItem("pf_inktown_pro")', js)
        self.assertNotIn('localStorage.setItem("pf_inktown_pro"', js)

        # 5. Zero external http/https links
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_reflex_bench_markup_state_machine_storage_cleanup_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering (#tabInkTown < #tabReflex < #btnSoundToggle) & touch-action:manipulation
        self.assertLess(html.index('id="tabInkTown"'), html.index('id="tabReflex"'))
        self.assertLess(html.index('id="tabReflex"'), html.index('id="btnSoundToggle"'))
        for token in (
            'id="tabReflex"',
            'id="viewReflex"',
            'id="reflexHud"',
            'id="reflexPad"',
            'id="reflexRounds"',
            'id="btnResetReflex"',
            'id="btnPosterReflex"',
            'id="reflexResult"',
            "touch-action:manipulation",
        ):
            self.assertIn(token, html)

        reflex_pad_lines = [line for line in html.splitlines() if 'id="reflexPad"' in line]
        self.assertTrue(reflex_pad_lines, "Expected #reflexPad element in web/index.html")
        self.assertIn("touch-action:manipulation", reflex_pad_lines[0])

        # 2. Safe storage for pf_reflex_best (no bare localStorage calls)
        self.assertIn('safeStorageGet("pf_reflex_best"', js)
        self.assertIn('safeStorageSet("pf_reflex_best"', js)
        self.assertNotIn('localStorage.getItem("pf_reflex_best")', js)
        self.assertNotIn('localStorage.setItem("pf_reflex_best"', js)

        # 3. State machine, timing, foul SFX, clearTimeout cleanup, keyboard Space/Enter & 3:4 poster wiring
        for token in (
            "REFLEX_TOTAL_ROUNDS = 5",
            "REFLEX_MIN_DELAY = 1400",
            "REFLEX_MAX_DELAY = 4200",
            "function clearReflexTimer(",
            "clearTimeout(R.timerId)",
            "function focusReflexPad(",
            "function cancelReflexWaitIfActive(",
            "if (!isR) cancelReflexWaitIfActive();",
            'document.addEventListener("visibilitychange"',
            "if (document.hidden)",
            "if (!isP) stopPelican();",
            "performance.now()",
            "SoundFX.playInvalid()",
            "downloadPosterPng(R.lastSpec)",
            'switchTab("reflex")',
            'getElementById("reflexPad")',
            'getElementById("btnResetReflex")',
            'getElementById("btnPosterReflex")',
            'e.code === "Space"',
            'e.key === "Enter"',
        ):
            self.assertIn(token, js)

        # 4. Zero external http/https links
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_coffee_pour_markup_physics_storage_cleanup_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering (#tabInkTown < #tabReflex < #tabCoffee < #btnSoundToggle)
        self.assertLess(html.index('id="tabInkTown"'), html.index('id="tabReflex"'))
        self.assertLess(html.index('id="tabReflex"'), html.index('id="tabCoffee"'))
        self.assertLess(html.index('id="tabCoffee"'), html.index('id="btnSoundToggle"'))
        self.assertLess(html.index('id="viewReflex"'), html.index('id="viewCoffee"'))

        for token in (
            'id="tabCoffee"',
            'id="viewCoffee"',
            'id="coffeeHud"',
            'id="coffeeCanvas"',
            'id="btnPourCoffee"',
            'id="btnResetCoffee"',
            'id="btnPosterCoffee"',
            'id="coffeeResult"',
        ):
            self.assertIn(token, html)

        coffee_canvas_lines = [line for line in html.splitlines() if 'id="coffeeCanvas"' in line]
        self.assertTrue(coffee_canvas_lines, "Expected #coffeeCanvas element in web/index.html")
        self.assertIn('width="880"', coffee_canvas_lines[0])
        self.assertIn('height="440"', coffee_canvas_lines[0])
        self.assertIn("touch-action:none", coffee_canvas_lines[0])

        pour_btn_lines = [line for line in html.splitlines() if 'id="btnPourCoffee"' in line]
        self.assertTrue(pour_btn_lines, "Expected #btnPourCoffee element in web/index.html")
        self.assertIn("user-select:none", pour_btn_lines[0])
        self.assertIn("touch-action:none", pour_btn_lines[0])

        # 2. Safe storage persistence for pf_coffee_best (no bare localStorage calls)
        self.assertIn('safeStorageGet("pf_coffee_best"', js)
        self.assertIn('safeStorageSet("pf_coffee_best"', js)
        self.assertNotIn('localStorage.getItem("pf_coffee_best")', js)
        self.assertNotIn('localStorage.setItem("pf_coffee_best"', js)

        # 3. Physics, 3 rounds, 0.22s inertia, tiers, DPR, Web Audio pour synth, cleanup & 3:4 poster wiring
        for token in (
            "COFFEE_TOTAL_ROUNDS = 3",
            "COFFEE_INERTIA_SEC = 0.22",
            "function syncCoffeeCanvasDpr(",
            "kCtx.setTransform(dpr, 0, 0, dpr, 0, 0)",
            "playCoffeePourPulse(",
            "米其林手冲之神",
            "精品咖啡主理人",
            "打工人续命咖啡师",
            "桌面瀑布制造机",
            "cancelAnimationFrame(K.rafId)",
            "function cancelCoffeePourAndLoop(",
            "if (!isK) cancelCoffeePourAndLoop();",
            'switchTab("coffee")',
            'el.addEventListener("pointercancel"',
            'el.addEventListener("lostpointercapture"',
            'document.addEventListener("visibilitychange"',
            "if (!vK || vK.hidden) return;",
            "if (posterModalEl && !posterModalEl.hidden) return;",
            "downloadPosterPng(K.lastSpec)",
        ):
            self.assertIn(token, js)

        # 4. Zero external http/https links across all frontend files
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_blind10_markup_state_machine_storage_cleanup_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering (#tabInkTown < #tabReflex < #tabCoffee < #tabBlind10 < #btnSoundToggle)
        self.assertLess(html.index('id="tabInkTown"'), html.index('id="tabReflex"'))
        self.assertLess(html.index('id="tabReflex"'), html.index('id="tabCoffee"'))
        self.assertLess(html.index('id="tabCoffee"'), html.index('id="tabBlind10"'))
        self.assertLess(html.index('id="tabBlind10"'), html.index('id="btnSoundToggle"'))
        self.assertLess(html.index('id="viewCoffee"'), html.index('id="viewBlind10"'))

        for token in (
            'id="tabBlind10"',
            'id="viewBlind10"',
            'id="blind10Hud"',
            'id="blind10Pad"',
            'id="blind10History"',
            'id="btnResetBlind10"',
            'id="btnPosterBlind10"',
            'id="blind10Result"',
            "#FAF7F0",
        ):
            self.assertIn(token, html)

        pad_lines = [line for line in html.splitlines() if 'id="blind10Pad"' in line]
        self.assertTrue(pad_lines, "Expected #blind10Pad element in web/index.html")
        self.assertIn("touch-action:manipulation", pad_lines[0])
        self.assertIn("user-select:none", pad_lines[0])

        # 2. Safe storage persistence for pf_blind10_best (no bare localStorage calls)
        self.assertIn('safeStorageGet("pf_blind10_best"', js)
        self.assertIn('safeStorageSet("pf_blind10_best"', js)
        self.assertNotIn('localStorage.getItem("pf_blind10_best")', js)
        self.assertNotIn('localStorage.setItem("pf_blind10_best"', js)

        # 3. Timing, 3s blind mask, 20s timeout, 550ms cooldown, 4 tiers, rAF cleanup, keyboard & 3:4 poster wiring
        for token in (
            "BLIND10_TARGET_MS = 10000",
            "BLIND10_HIDE_MS = 3000",
            "BLIND10_TIMEOUT_MS = 20000",
            "BLIND10_COOLDOWN_MS = 550",
            "BLIND10_MAX_HISTORY = 5",
            "Math.round(Math.abs(elapsedMs - 10000))",
            "??.?? s · 凭直觉默数",
            "人形原子钟",
            "绝对节拍大师",
            "稳健卡点人类",
            "时间管理随缘侠",
            "playBlindTick(",
            "requestAnimationFrame(stepBlind10)",
            "cancelAnimationFrame(B.rafId)",
            "function cancelBlind10IfRunning(",
            "if (!isB) cancelBlind10IfRunning();",
            'switchTab("blind10")',
            "if (!vB || vB.hidden) return;",
            "if (posterModalEl && !posterModalEl.hidden) return;",
            "downloadPosterPng(B.lastSpec)",
        ):
            self.assertIn(token, js)

        # 4. Lifecycle cleanup in blur & visibilitychange (after I.lastPaintedKey)
        vis_idx = js.index('document.addEventListener("visibilitychange"')
        vis_block = js[vis_idx:vis_idx + 450]
        self.assertIn("cancelBlind10IfRunning();", vis_block)
        self.assertLess(vis_block.index('I.lastPaintedKey = "";'), vis_block.index("cancelBlind10IfRunning();"))

        blur_idx = js.index('window.addEventListener("blur"')
        blur_block = js[blur_idx:blur_idx + 360]
        self.assertIn("cancelBlind10IfRunning();", blur_block)

        # 5. Zero external http/https links across all frontend files
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_local_http_server_serves_games_and_rank_api(self) -> None:
        srv = create_server("127.0.0.1", 0)
        port = srv.server_address[1]
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        try:
            base = f"http://127.0.0.1:{port}"
            with urllib.request.urlopen(f"{base}/", timeout=5) as r:
                self.assertEqual(r.status, 200)
                self.assertIn("PlayForge", r.read().decode("utf-8"))
            with urllib.request.urlopen(f"{base}/api/games", timeout=5) as r:
                d = json.loads(r.read().decode("utf-8"))
                self.assertTrue(d["ok"])
                self.assertEqual(len(d["games"]), 5)
                self.assertEqual(
                    [g["id"] for g in d["games"]],
                    ["pelican-ride", "office-chaos", "perfect-circle", "inkline-town", "reflex-bench"],
                )
            req = urllib.request.Request(
                f"{base}/api/rank/pelican",
                data=json.dumps({"distance_m": 280}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as r:
                d2 = json.loads(r.read().decode("utf-8"))
                self.assertEqual(d2["rank"]["tier"], "S")

            # POST /api/rank/office valid response
            req_office = urllib.request.Request(
                f"{base}/api/rank/office",
                data=json.dumps({"sanity": 50, "slacking": 40, "savings": 85}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req_office, timeout=5) as r:
                d_office = json.loads(r.read().decode("utf-8"))
                self.assertTrue(d_office["ok"])
                self.assertEqual(d_office["result"]["tier"], "A")
                self.assertEqual(d_office["result"]["title"], "搞钱机器铁血打工人")

            # POST /api/rank/circle valid response
            req_circle = urllib.request.Request(
                f"{base}/api/rank/circle",
                data=json.dumps({"score": 96.4}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req_circle, timeout=5) as r:
                d_circle = json.loads(r.read().decode("utf-8"))
                self.assertTrue(d_circle["ok"])
                self.assertEqual(d_circle["rank"]["tier"], "S")
                self.assertEqual(d_circle["rank"]["title"], "人形圆规转世")

            # POST /api/rank/reflex valid response
            req_reflex = urllib.request.Request(
                f"{base}/api/rank/reflex",
                data=json.dumps({"avg_ms": 185}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req_reflex, timeout=5) as r:
                d_reflex = json.loads(r.read().decode("utf-8"))
                self.assertTrue(d_reflex["ok"])
                self.assertEqual(d_reflex["rank"]["tier"], "S")
                self.assertEqual(d_reflex["rank"]["title"], "F1 现役车手")

            # Malformed, non-dict, and invalid field payloads -> 400 JSON
            bad_cases = [
                ("/api/rank/pelican", b"{not-json"),
                ("/api/rank/pelican", b"[1, 2, 3]"),
                ("/api/rank/pelican", json.dumps({"distance_m": True}).encode("utf-8")),
                ("/api/rank/pelican", json.dumps({"distance_m": None}).encode("utf-8")),
                ("/api/rank/pelican", json.dumps({"distance_m": "abc"}).encode("utf-8")),
                ("/api/rank/pelican", b'{"distance_m": NaN}'),
                ("/api/rank/pelican", b'{"distance_m": Infinity}'),
                ("/api/rank/pelican", json.dumps({"distance_m": 10**400}).encode("utf-8")),
                ("/api/rank/office", b'"just-a-string"'),
                ("/api/rank/office", json.dumps({"sanity": False, "slacking": 50, "savings": 50}).encode("utf-8")),
                ("/api/rank/office", json.dumps({"sanity": 50, "slacking": None, "savings": 50}).encode("utf-8")),
                ("/api/rank/office", json.dumps({"sanity": 50, "slacking": 50, "savings": "oops"}).encode("utf-8")),
                ("/api/rank/office", b'{"sanity": NaN, "slacking": 50, "savings": 50}'),
                ("/api/rank/circle", b"{not-json"),
                ("/api/rank/circle", b"[]"),
                ("/api/rank/circle", json.dumps({}).encode("utf-8")),
                ("/api/rank/circle", json.dumps({"score": True}).encode("utf-8")),
                ("/api/rank/circle", json.dumps({"score": "abc"}).encode("utf-8")),
                ("/api/rank/circle", b'{"score": NaN}'),
                ("/api/rank/circle", b'{"score": Infinity}'),
                ("/api/rank/circle", json.dumps({"score": 10**400}).encode("utf-8")),
                ("/api/rank/reflex", b"{not-json"),
                ("/api/rank/reflex", b"[]"),
                ("/api/rank/reflex", json.dumps({}).encode("utf-8")),
                ("/api/rank/reflex", json.dumps({"avg_ms": 0}).encode("utf-8")),
                ("/api/rank/reflex", json.dumps({"avg_ms": -12}).encode("utf-8")),
                ("/api/rank/reflex", json.dumps({"avg_ms": False}).encode("utf-8")),
                ("/api/rank/reflex", json.dumps({"avg_ms": "fast"}).encode("utf-8")),
                ("/api/rank/reflex", b'{"avg_ms": NaN}'),
                ("/api/rank/reflex", b'{"avg_ms": Infinity}'),
                ("/api/rank/reflex", json.dumps({"avg_ms": 10**400}).encode("utf-8")),
            ]
            for endpoint, payload in bad_cases:
                bad_req = urllib.request.Request(
                    f"{base}{endpoint}",
                    data=payload,
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(bad_req, timeout=5)
                try:
                    self.assertEqual(ctx.exception.code, 400)
                    err_body = json.loads(ctx.exception.read().decode("utf-8"))
                    self.assertFalse(err_body["ok"])
                    self.assertIn("error", err_body)
                finally:
                    ctx.exception.close()

            # Path traversal and null-byte paths -> 400; missing static file -> 404
            for bad_path in ("/%2e%2e/README.md", "/%2e%2e%2fREADME.md", "/%5c..%5cREADME.md", "/%00", "/index.html%00"):
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(f"{base}{bad_path}", timeout=5)
                try:
                    self.assertEqual(ctx.exception.code, 400)
                finally:
                    ctx.exception.close()

            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(f"{base}/does-not-exist.txt", timeout=5)
            try:
                self.assertEqual(ctx.exception.code, 404)
            finally:
                ctx.exception.close()

            # HEAD requests: valid paths return 200 with headers and empty body; traversal -> 400; missing -> 404
            for head_path, expected_ctype in (
                ("/", "text/html"),
                ("/styles.css", "text/css"),
                ("/api/games", "application/json"),
            ):
                head_req = urllib.request.Request(f"{base}{head_path}", method="HEAD")
                with urllib.request.urlopen(head_req, timeout=5) as r:
                    self.assertEqual(r.status, 200)
                    self.assertIn(expected_ctype, r.headers.get("Content-Type", ""))
                    self.assertGreater(int(r.headers.get("Content-Length", "0")), 0)
                    self.assertEqual(r.headers.get("Cache-Control"), "no-store")
                    self.assertEqual(r.read(), b"")

            for bad_head in ("/%2e%2e/README.md", "/%00"):
                head_req = urllib.request.Request(f"{base}{bad_head}", method="HEAD")
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(head_req, timeout=5)
                try:
                    self.assertEqual(ctx.exception.code, 400)
                finally:
                    ctx.exception.close()

            missing_head = urllib.request.Request(f"{base}/does-not-exist.txt", method="HEAD")
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(missing_head, timeout=5)
            try:
                self.assertEqual(ctx.exception.code, 404)
            finally:
                ctx.exception.close()
        finally:
            srv.shutdown()
            srv.server_close()

    def test_inktown_empty_persist_export_layout_poster_overflow_and_lifecycle_fixes(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        # 1. InkTown empty canvas persistence: saved flag present & no count === 0 fallback
        save_idx = js.index("function saveInkTownState()")
        load_idx = js.index("function loadInkTownState()")
        load_end = js.index("const inkCanvas = document.getElementById", load_idx)
        save_block = js[save_idx:load_idx]
        load_block = js[load_idx:load_end]
        self.assertIn("saved: true", save_block)
        self.assertNotIn("if (count === 0) return false;", load_block)

        # 2. InkTown 1080P export stamp box clamped & watermark moved to top-left safe zone, Enter key on unlock input
        export_idx = js.index("function renderInkTownToContext(")
        export_end = js.index("function countInkTiles()", export_idx)
        export_block = js[export_idx:export_end]
        self.assertIn("const maxBoxW = Math.max(", export_block)
        self.assertIn("const boxW = Math.min(maxBoxW,", export_block)
        self.assertIn("const textMaxW = Math.max(", export_block)
        self.assertIn("targetCtx.fillText(stampText,", export_block)
        self.assertIn("textMaxW);", export_block)
        self.assertIn('targetCtx.fillText("PlayForge · 手绘微缩造景", pad + Math.round(24 * s), pad + Math.round(36 * s));', export_block)
        self.assertNotIn('targetCtx.fillText("PlayForge · 手绘微缩造景", pad + Math.round(24 * s), H - pad - Math.round(28 * s));', export_block)
        self.assertIn('unlockCodeInput.addEventListener("keydown"', js)
        self.assertIn('if (e.key === "Enter")', js)

        # 3. 3:4 Poster maxWidth guards against card overflow
        poster_idx = js.index("function downloadPosterPng(spec)")
        poster_end = js.index("function openPosterModalWithCanvas(", poster_idx)
        poster_block = js[poster_idx:poster_end]
        for token in (
            'ctx.fillText("PLAYFORGE · 实测成绩单", 88, 145, 560);',
            'ctx.fillText(spec.gameTitle || "创意小游戏", 88, 195, 560);',
            'ctx.fillText(spec.bigMetric || "0", 128, 395, 644);',
            'ctx.fillText(spec.rankTitle || "神秘挑战者", 128, 485, 644);',
            'ctx.fillText(spec.subMetric || "", 128, 550, 644);',
            'ctx.fillText("纯前端离线小游戏 · 来评论区晒晒你能超越我的成绩吗？", 88, 1065, 724);',
        ):
            self.assertIn(token, poster_block)

        # 4. Poster modal focus restore, pelican keydown guard, visibilitychange & reset cleanup
        self.assertIn("let posterReturnFocusEl = null;", js)
        self.assertIn("returnEl.isConnected", js)
        self.assertIn("if (posterModalEl && !posterModalEl.hidden) return;", js)

        vis_idx = js.index('document.addEventListener("visibilitychange"')
        vis_block = js[vis_idx:vis_idx + 450]
        self.assertIn("stopPelican();", vis_block)
        self.assertIn("I.painting = false;", vis_block)
        self.assertIn("I.pointerId = null;", vis_block)
        self.assertIn('I.lastPaintedKey = "";', vis_block)

        cancel_idx = js.index("function cancelCircleDrawIfActive()")
        cancel_block = js[cancel_idx:cancel_idx + 280]
        self.assertIn("C.points = [];", cancel_block)
        self.assertIn("drawCircleScene();", cancel_block)

        reset_idx = js.index('document.getElementById("btnResetOffice")')
        reset_block = js[reset_idx:reset_idx + 240]
        self.assertIn("O.lastSpec = null;", reset_block)
        self.assertIn("SoundFX.playChoice();", reset_block)

        # 5. Zero external links
        self.assertNotIn("http://", js)
        self.assertNotIn("https://", js)

    def test_reflex_cooldown_state_cleanup_modal_focus_pressed_sync_and_mobile_topbar(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. Reflex finished (650ms) and foul (450ms) cooldown guard + reset clearing cooldownUntil
        self.assertIn("cooldownUntil: 0", js)
        self.assertIn("R.cooldownUntil = performance.now() + 650;", js)
        self.assertIn("R.cooldownUntil = performance.now() + 450;", js)
        self.assertIn('if ((R.state === "finished" || R.state === "foul") && performance.now() < R.cooldownUntil)', js)
        reset_reflex_idx = js.index("function resetReflexGame()")
        reset_reflex_end = js.index("function handleReflexTrigger()", reset_reflex_idx)
        self.assertIn("R.cooldownUntil = 0;", js[reset_reflex_idx:reset_reflex_end])

        # 2. visibilitychange, switchTab leaving inktown & touch endInkPaint hoverCell cleanup
        vis_idx = js.index('document.addEventListener("visibilitychange"')
        vis_block = js[vis_idx:vis_idx + 450]
        self.assertIn("stopPelican();", vis_block)
        self.assertIn("I.painting = false;", vis_block)

        switch_idx = js.index("function switchTab(target)")
        switch_end = js.index("tabP.addEventListener", switch_idx)
        switch_block = js[switch_idx:switch_end]
        self.assertIn("if (!isI)", switch_block)
        self.assertIn("I.painting = false;", switch_block)
        self.assertIn("I.pointerId = null;", switch_block)
        self.assertIn('I.lastPaintedKey = "";', switch_block)

        end_paint_idx = js.index("const endInkPaint = (e) => {")
        end_paint_block = js[end_paint_idx:end_paint_idx + 700]
        self.assertIn('e.pointerType !== "mouse"', end_paint_block)
        self.assertIn("I.hoverCell = null;", end_paint_block)
        self.assertIn("drawInkTownScene();", end_paint_block)

        # 3. Poster modal focus restore & Pelican keydown guard
        self.assertIn("posterReturnFocusEl", js)
        self.assertIn("if (vP.hidden) return;", js)
        self.assertIn("if (posterModalEl && !posterModalEl.hidden) return;", js)

        # 4. Tilt buttons .is-pressed sync in JS & CSS + 390px mobile topbar/tabs overflow guard
        self.assertIn('classList.toggle("is-pressed"', js)
        self.assertIn('classList.remove("is-pressed")', js)
        self.assertIn(".thumb-btn.is-pressed", css)
        media_idx = css.index("@media (max-width: 640px)")
        media_block = css[media_idx:]
        self.assertIn(".topbar", media_block)
        self.assertIn(".tabs", media_block)
        self.assertIn("overflow-x: auto", media_block)

        # 5. Zero external links
        for content in (js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_cake_slicer_markup_geometry_storage_cleanup_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering (#tabInkTown < #tabReflex < #tabCoffee < #tabBlind10 < #tabCake < #btnSoundToggle)
        self.assertLess(html.index('id="tabInkTown"'), html.index('id="tabReflex"'))
        self.assertLess(html.index('id="tabReflex"'), html.index('id="tabCoffee"'))
        self.assertLess(html.index('id="tabCoffee"'), html.index('id="tabBlind10"'))
        self.assertLess(html.index('id="tabBlind10"'), html.index('id="tabCake"'))
        self.assertLess(html.index('id="tabCake"'), html.index('id="btnSoundToggle"'))
        self.assertLess(html.index('id="viewBlind10"'), html.index('id="viewCake"'))

        for token in (
            'id="tabCake"',
            'id="viewCake"',
            'id="cakeHud"',
            'id="cakeCanvas"',
            'id="cakeRounds"',
            'id="btnResetCake"',
            'id="btnPosterCake"',
            'id="cakeResult"',
            "#FAF7F0",
        ):
            self.assertIn(token, html)

        cake_canvas_lines = [line for line in html.splitlines() if 'id="cakeCanvas"' in line]
        self.assertTrue(cake_canvas_lines, "Expected #cakeCanvas element in web/index.html")
        self.assertIn('width="880"', cake_canvas_lines[0])
        self.assertIn('height="440"', cake_canvas_lines[0])
        self.assertIn("touch-action:none", cake_canvas_lines[0])
        self.assertIn("cursor:crosshair", cake_canvas_lines[0])

        # 2. Safe storage persistence for pf_cake_best (no bare localStorage calls)
        self.assertIn('safeStorageGet("pf_cake_best"', js)
        self.assertIn('safeStorageSet("pf_cake_best"', js)
        self.assertNotIn('localStorage.getItem("pf_cake_best")', js)
        self.assertNotIn('localStorage.setItem("pf_cake_best"', js)

        # 3. 3-round engine, polygon clipping/area, accuracy formula, 4 rank tiers, SFX, pointer & poster wiring
        for token in (
            "CAKE_TOTAL_ROUNDS = 3",
            "CAKE_W = 880",
            "CAKE_H = 440",
            "function syncCakeCanvasDpr(",
            "cakeCtx.setTransform(dpr, 0, 0, dpr, 0, 0)",
            "function polygonArea(",
            "function clipPolygonHalfPlane(",
            "Math.max(0, Math.round((100 - Math.abs(leftPct - 50) * 2) * 10) / 10)",
            "米其林端水刀神",
            "强迫症烘焙师",
            "氛围组切糕侠",
            "塑料姐妹花制造机",
            "playCakeSlice()",
            "SoundFX.playCakeSlice()",
            "SoundFX.playInvalid()",
            'cakeCanvas.addEventListener("pointerdown"',
            'cakeCanvas.addEventListener("pointermove"',
            'cakeCanvas.addEventListener("pointerup"',
            'cakeCanvas.addEventListener("pointercancel"',
            'cakeCanvas.addEventListener("lostpointercapture"',
            "cancelAnimationFrame(CAKE.rafId)",
            "function cancelCakeSliceAndAnim(",
            "if (!isCk) cancelCakeSliceAndAnim();",
            'switchTab("cake")',
            "downloadPosterPng(CAKE.lastSpec)",
        ):
            self.assertIn(token, js)

        # 4. Lifecycle cleanup in blur & visibilitychange
        vis_idx = js.index('document.addEventListener("visibilitychange"')
        vis_block = js[vis_idx:vis_idx + 520]
        self.assertIn("cancelCakeSliceAndAnim();", vis_block)

        blur_idx = js.index('window.addEventListener("blur"')
        blur_block = js[blur_idx:blur_idx + 420]
        self.assertIn("cancelCakeSliceAndAnim();", blur_block)

        # 5. Zero external http/https links across all frontend files
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_blind10_live_clock_timeout_best_restart_cleanup_and_debounce_regressions(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. Lightweight live clock update during first 3s (no per-frame renderBlind10UI/History rebuild)
        self.assertIn("function updateBlind10LiveClock(elapsedMs)", js)
        live_idx = js.index("function updateBlind10LiveClock(elapsedMs)")
        live_end = js.index("function renderBlind10UI(liveElapsedMs)", live_idx)
        live_block = js[live_idx:live_end]
        self.assertIn('document.getElementById("blind10Clock")', live_block)
        self.assertIn('document.getElementById("blind10MeterFill")', live_block)
        self.assertNotIn("renderBlind10History", live_block)
        self.assertNotIn("renderBlind10UI", live_block)

        step_idx = js.index("function stepBlind10()")
        step_end = js.index("function startBlind10()", step_idx)
        step_block = js[step_idx:step_end]
        hide_branch_end = step_block.index("} else if (!B.blinded) {")
        hide_branch = step_block[:hide_branch_end]
        self.assertIn("updateBlind10LiveClock(elapsedMs);", hide_branch)
        self.assertNotIn("renderBlind10UI(", hide_branch)
        self.assertNotIn("renderBlind10History(", hide_branch)
        blind_branch = step_block[hide_branch_end:]
        self.assertIn("renderBlind10UI(elapsedMs);", blind_branch)

        # 2. 20s timeout must not update personal best / new record, and history best excludes timedOut
        finish_idx = js.index("function finishBlind10(rawElapsedMs, timedOut)")
        finish_end = js.index("function stepBlind10()", finish_idx)
        finish_block = js[finish_idx:finish_end]
        self.assertIn("const isNewBest = !timedOut && (B.bestErrMs === null || absErrMs < B.bestErrMs);", finish_block)
        self.assertIn('const bestStr = B.bestErrMs !== null ? "±" + B.bestErrMs + " ms" : "-- ms";', finish_block)

        hist_idx = js.index("function renderBlind10History()")
        hist_end = js.index("function updateBlind10LiveClock(elapsedMs)", hist_idx)
        hist_block = js[hist_idx:hist_end]
        self.assertIn("B.history.filter((item) => !item.timedOut)", hist_block)

        # 3. startBlind10 clears stale B.lastSpec and hides #blind10Result / #btnPosterBlind10
        start_idx = js.index("function startBlind10()")
        start_end = js.index("function resetBlind10Game()", start_idx)
        start_block = js[start_idx:start_end]
        self.assertIn("B.lastSpec = null;", start_block)
        self.assertIn('document.getElementById("blind10Result")', start_block)
        self.assertIn('document.getElementById("btnPosterBlind10")', start_block)
        self.assertIn("if (resEl) resEl.hidden = true;", start_block)
        self.assertIn("if (posterBtn) posterBtn.hidden = true;", start_block)

        # 4. 250ms debounce against accidental instant stop after start
        self.assertIn("BLIND10_MIN_STOP_MS = 250", js)
        trig_idx = js.index("function handleBlind10Trigger()")
        trig_block = js[trig_idx:trig_idx + 500]
        self.assertIn("if (elapsedMs < BLIND10_MIN_STOP_MS)", trig_block)

        # 5. Zero external http/https links across all frontend files
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_hue_eagle_eye_markup_logic_storage_cleanup_poster_and_zero_external_links(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")

        # 1. HTML structure, tab ordering (#tabCake < #tabHue < #btnSoundToggle) & view ordering
        self.assertLess(html.index('id="tabCake"'), html.index('id="tabHue"'))
        self.assertLess(html.index('id="tabHue"'), html.index('id="btnSoundToggle"'))
        self.assertLess(html.index('id="viewCake"'), html.index('id="viewHue"'))

        for token in (
            'id="tabHue"',
            'id="viewHue"',
            'id="hueHud"',
            'id="hueGrid"',
            'id="hueTimerFill"',
            'id="btnStartHue"',
            'id="btnPosterHue"',
            'id="hueResult"',
            ".hue-tile",
            "touch-action: manipulation",
            "user-select: none",
            "#FAF7F0",
        ):
            self.assertIn(token, html)

        # 2. Safe storage persistence for pf_hue_best (no bare localStorage calls)
        self.assertIn('safeStorageGet("pf_hue_best"', js)
        self.assertIn('safeStorageSet("pf_hue_best"', js)
        self.assertNotIn('localStorage.getItem("pf_hue_best")', js)
        self.assertNotIn('localStorage.setItem("pf_hue_best"', js)

        # 3. 45s timer, 2s penalty, 500ms cooldown, 2x2..7x7 grid, 4 tiers, Web Audio & poster wiring
        for token in (
            "HUE_DURATION_SEC = 45",
            "HUE_PENALTY_SEC = 2",
            "HUE_COOLDOWN_MS = 500",
            "HUE_MAX_GRID = 7",
            "function getHueGridSize(",
            "function generateHueRound(",
            "function getHueRank(",
            "潘通人形色卡",
            "视龄 18 岁",
            "设计师鹰眼",
            "视龄 22 岁",
            "稳健视觉人类",
            "视龄 28 岁",
            "夜视随缘侠",
            "视龄 40+",
            "playHueHit(",
            "SoundFX.playHueHit(H.combo)",
            "SoundFX.playInvalid()",
            "cancelAnimationFrame(H.rafId)",
            "function cancelHueIfRunning(",
            "if (!isH) cancelHueIfRunning();",
            'switchTab("hue")',
            "downloadPosterPng(H.lastSpec)",
            "is-wrong",
            "is-answer",
        ):
            self.assertIn(token, js)

        # 4. Lifecycle cleanup in blur & visibilitychange (after cancelCakeSliceAndAnim)
        vis_idx = js.index('document.addEventListener("visibilitychange"')
        vis_block = js[vis_idx:vis_idx + 560]
        self.assertIn("cancelHueIfRunning();", vis_block)
        self.assertLess(vis_block.index("cancelCakeSliceAndAnim();"), vis_block.index("cancelHueIfRunning();"))

        blur_idx = js.index('window.addEventListener("blur"')
        blur_block = js[blur_idx:blur_idx + 460]
        self.assertIn("cancelHueIfRunning();", blur_block)
        self.assertLess(blur_block.index("cancelCakeSliceAndAnim();"), blur_block.index("cancelHueIfRunning();"))

        # 5. Zero external http/https links across all frontend files
        for content in (html, js, css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)

    def test_cake_slicer_silent_settle_multitouch_cut_edge_storage_and_cooldown_regressions(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        # 1. Silent settlement on background/tab cancel (skip SoundFX.playReveal when silent === true)
        finish_idx = js.index("function finishCakeChallenge(silent)")
        finish_end = js.index("function stopCakeAnimLoop()", finish_idx)
        finish_block = js[finish_idx:finish_end]
        self.assertIn("if (!silent) SoundFX.playReveal();", finish_block)
        self.assertIn("CAKE.cooldownUntil = performance.now() + 550;", finish_block)

        settle_idx = js.index("function settleCakeRoundAfterAnim(silent)")
        settle_end = js.index("function cancelCakeSliceAndAnim()", settle_idx)
        settle_block = js[settle_idx:settle_end]
        self.assertIn("finishCakeChallenge(Boolean(silent));", settle_block)
        self.assertIn('document.getElementById("cakeResult")', settle_block)
        self.assertIn("resEl.hidden = true;", settle_block)

        cancel_idx = js.index("function cancelCakeSliceAndAnim()")
        cancel_end = js.index("function stepCakeAnim(", cancel_idx)
        cancel_block = js[cancel_idx:cancel_end]
        self.assertIn("settleCakeRoundAfterAnim(true);", cancel_block)

        # 2. Multi-touch pointerdown guard, stale #cakeResult cleanup, and finished cooldown quick-restart
        pdown_idx = js.index('cakeCanvas.addEventListener("pointerdown"')
        pdown_end = js.index('cakeCanvas.addEventListener("pointermove"', pdown_idx)
        pdown_block = js[pdown_idx:pdown_end]
        self.assertIn("if (CAKE.slicing) return;", pdown_block)
        self.assertLess(pdown_block.index("if (CAKE.slicing) return;"), pdown_block.index("CAKE.pointerId ="))
        self.assertIn('CAKE.phase === "finished"', pdown_block)
        self.assertIn("performance.now() >= CAKE.cooldownUntil", pdown_block)
        self.assertIn("resetCakeGame();", pdown_block)
        self.assertIn('document.getElementById("cakeResult")', pdown_block)
        self.assertIn("resEl.hidden = true;", pdown_block)

        # 3. Full-chord through-cake cut line (cutA/cutB) and fresh interior cutEdge rendering
        eval_idx = js.index("function evaluateCakeSlice(lineA, lineB)")
        eval_end = js.index("function resetCakeGame()", eval_idx)
        eval_block = js[eval_idx:eval_end]
        self.assertIn("cutA", eval_block)
        self.assertIn("cutB", eval_block)
        self.assertIn("chordA", eval_block)
        self.assertIn("chordB", eval_block)

        half_idx = js.index("function drawCakeHalf(")
        half_end = js.index("function drawCakePctBadge(", half_idx)
        half_block = js[half_idx:half_end]
        self.assertIn("shape.cutEdge", half_block)

        scene_idx = js.index("function drawCakeScene()")
        scene_end = js.index("function renderCakeUI()", scene_idx)
        scene_block = js[scene_idx:scene_end]
        self.assertIn("sd.cutA", scene_block)
        self.assertIn("sd.cutB", scene_block)
        self.assertIn("点击画布或下方按钮再来一局", scene_block)

        # 4. Safe finite + [0, 100] clamped CAKE.best initialization
        load_best_idx = js.index("function loadCakeBest()")
        load_best_end = js.index("const CAKE = {", load_best_idx)
        load_best_block = js[load_best_idx:load_best_end]
        self.assertIn("Number.isFinite", load_best_block)
        self.assertIn("Math.min(100,", load_best_block)
        self.assertIn("Math.max(0,", load_best_block)

    def test_coffee_pour_iss23_inertia_cooldown_pointer_capture_spill_and_label_regressions(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        # 1. K state includes settling and cooldownUntil; prepare/reset zero both
        k_idx = js.index("const K = {")
        k_end = js.index("function randomCoffeeTarget()", k_idx)
        k_block = js[k_idx:k_end]
        self.assertIn("settling: false", k_block)
        self.assertIn("cooldownUntil: 0", k_block)

        prep_idx = js.index("function prepareCoffeeRound(idx)")
        reset_idx = js.index("function resetCoffeeGame()", prep_idx)
        cancel_idx = js.index("function cancelCoffeePourAndLoop()", reset_idx)
        settle_idx = js.index("function settleCoffeeRound(isOverflow)", cancel_idx)
        begin_idx = js.index("function beginCoffeePourInput(source)", settle_idx)
        end_idx = js.index("function endCoffeePourInput(source)", begin_idx)
        draw_idx = js.index("function drawCoffeeScene()", end_idx)
        step_idx = js.index("function stepCoffee(ts)", draw_idx)
        step_end = js.index("const BLIND10_TARGET_MS", step_idx)

        prep_block = js[prep_idx:reset_idx]
        reset_block = js[reset_idx:cancel_idx]
        cancel_block = js[cancel_idx:settle_idx]
        settle_block = js[settle_idx:begin_idx]
        begin_block = js[begin_idx:end_idx]
        end_block = js[end_idx:draw_idx]
        draw_block = js[draw_idx:step_idx]
        step_block = js[step_idx:step_end]

        for block in (prep_block, reset_block):
            self.assertIn("K.settling = false;", block)
            self.assertIn("K.cooldownUntil = 0;", block)

        # 2. endCoffeePourInput marks K.settling = true before inertia; beginCoffeePourInput guards cooldown & settling
        self.assertIn("K.settling = true;", end_block)
        self.assertLess(end_block.index("K.settling = true;"), end_block.index("K.inertiaTimer = COFFEE_INERTIA_SEC;"))
        self.assertIn("if (performance.now() < K.cooldownUntil) return;", begin_block)
        self.assertIn("if (K.settling) return;", begin_block)

        # 3. settleCoffeeRound clears settling and sets 450ms / 650ms cooldowns
        self.assertIn("K.settling = false;", settle_block)
        self.assertIn("K.cooldownUntil = now + 450;", settle_block)
        self.assertIn("K.cooldownUntil = now + 650;", settle_block)

        # 4. bindCoffeeHoldTarget calls beginCoffeePourInput before setPointerCapture
        bind_idx = js.index("const bindCoffeeHoldTarget = (el) => {")
        bind_end = js.index("const handleCoffeePointerRelease = (e) => {", bind_idx)
        bind_block = js[bind_idx:bind_end]
        self.assertIn('beginCoffeePourInput("pointer");', bind_block)
        self.assertIn("if (!K.pointerHolding) return;", bind_block)
        self.assertLess(bind_block.index('beginCoffeePourInput("pointer");'), bind_block.index("setPointerCapture"))

        # 5. stepCoffee overflow & cancelCoffeePourAndLoop release pointer capture & clean spillDrops
        for block in (cancel_block, step_block):
            self.assertIn("hasPointerCapture", block)
            self.assertIn("releasePointerCapture", block)
            self.assertIn("K.pointerId = null;", block)
            self.assertIn("K.pointerSource = null;", block)
            self.assertIn("K.spillDrops = [];", block)
        self.assertIn("else if (K.overflowed && K.spillProgress < 1)", cancel_block)
        self.assertIn("if (K.spillProgress >= 1)", step_block)
        self.assertIn("if (K.overflowed && K.spillProgress < 1 && K.spillDrops.length > 0)", draw_block)

        # 6. Target label shifted left away from cup handle & lastRoundBanner maxWidth clamped
        self.assertIn("const tagX = cupLeft - 176;", draw_block)
        self.assertIn("kCtx.moveTo(tagX + 122, targetY);", draw_block)
        self.assertIn("kCtx.fillText(K.lastRoundBanner, bx + 14, by + 23, bw - 28);", draw_block)

    def test_four_end_version_alignment_and_tauri_rust_backend_contract(self) -> None:
        expected_ver = "0.3.0"
        tauri_conf = json.loads((REPO_ROOT / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
        cargo_toml = (REPO_ROOT / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")
        lib_rs = (REPO_ROOT / "src-tauri" / "src" / "lib.rs").read_text(encoding="utf-8")
        shell_js = (WEB_DIR / "desktop-shell.js").read_text(encoding="utf-8")
        index_html = (WEB_DIR / "index.html").read_text(encoding="utf-8")

        # 1. Four-end version alignment
        self.assertEqual(PLAYFORGE_VERSION, expected_ver)
        self.assertEqual(tauri_conf["version"], expected_ver)
        self.assertRegex(cargo_toml, rf'(?m)^version\s*=\s*"{re.escape(expected_ver)}"$')
        self.assertIn(f'const DEFAULT_APP_VERSION = "{expected_ver}";', shell_js)
        self.assertIn(f'id="pfDesktopUpdateLabel">v{expected_ver}</span>', index_html)

        # 2. Updater config preserves real pubkey/endpoint and enables Windows passive mode
        updater = tauri_conf["plugins"]["updater"]
        self.assertTrue(updater["pubkey"].startswith("dW50cnVzdGVkIGNvbW1lbnQ6"))
        self.assertEqual(
            updater["endpoints"],
            ["https://github.com/huangqianyi0615/playforge/releases/latest/download/latest.json"],
        )
        self.assertEqual(updater["windows"]["installMode"], "passive")

        # 3. Zero new Cargo dependencies
        dep_names = re.findall(r'(?m)^([a-zA-Z0-9_-]+)\s*=\s*(?:"|\{)', cargo_toml)
        allowed_deps = {
            "name",
            "version",
            "description",
            "license",
            "edition",
            "tauri-build",
            "tauri",
            "serde",
            "serde_json",
            "tauri-plugin-updater",
        }
        self.assertTrue(set(dep_names).issubset(allowed_deps), f"Unexpected Cargo keys/deps: {set(dep_names) - allowed_deps}")

        # 4. Rust lib.rs 8 commands, DesktopMeta, allowlisted open_external_url, CREATE_NO_WINDOW
        for token in (
            'const REPO_SLUG: &str = "huangqianyi0615/playforge";',
            'const RELEASES_URL: &str = "https://github.com/huangqianyi0615/playforge/releases";',
            'const PAGES_URL: &str = "https://huangqianyi0615.github.io/playforge/";',
            '"https://github.com/huangqianyi0615/playforge"',
            '"https://huangqianyi0615.github.io/playforge"',
            "const CREATE_NO_WINDOW: u32 = 0x08000000;",
            "struct DesktopMeta",
            "fn is_allowed_external_url(raw: &str) -> bool",
            "fn get_app_version(",
            "fn get_desktop_meta(",
            "fn open_external_url(",
            ".creation_flags(CREATE_NO_WINDOW)",
            "fn window_minimize(",
            "fn window_toggle_maximize(",
            "fn window_close(",
            "async fn check_app_update(",
            "async fn install_app_update(",
            '"updater://progress"',
        ):
            self.assertIn(token, lib_rs)

        handler_idx = lib_rs.index("tauri::generate_handler![")
        handler_end = lib_rs.index("])", handler_idx)
        handler_block = lib_rs[handler_idx:handler_end]
        for cmd in (
            "get_app_version",
            "get_desktop_meta",
            "open_external_url",
            "window_minimize",
            "window_toggle_maximize",
            "window_close",
            "check_app_update",
            "install_app_update",
        ):
            self.assertIn(cmd, handler_block)

    def test_desktop_shell_update_center_ui_escape_coordination_and_hygiene(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        styles_css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")
        shell_js = (WEB_DIR / "desktop-shell.js").read_text(encoding="utf-8")
        shell_css = (WEB_DIR / "desktop-shell.css").read_text(encoding="utf-8")

        # 1. Zero http(s):// in core web files & desktop-shell.css; zero xmlns in index.html
        for content in (html, app_js, styles_css, shell_css):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)
        self.assertNotIn("xmlns=", html)

        # 2. Frameless desktop bar markup in web/index.html
        for token in (
            'href="desktop-shell.css"',
            'src="desktop-shell.js"',
            'id="pfDesktopBar"',
            'id="pfDragSpacer"',
            "data-tauri-drag-region",
            'id="pfDesktopUpdateBtn"',
            'id="pfDesktopUpdateLabel"',
            'id="pfDesktopUpdateDot"',
            'id="pfWinControls"',
            'id="pfBtnMin"',
            'id="pfBtnMax"',
            'id="pfBtnClose"',
        ):
            self.assertIn(token, html)

        # 3. DBX-grade Update Center, 6-state machine, BUILTIN_CHANGELOG, Escape coordination, zero CDK terms
        for token in (
            "BUILTIN_CHANGELOG",
            '"0.2.1"',
            '"0.2.0"',
            '"0.1.0"',
            '"idle"',
            '"checking"',
            '"available"',
            '"downloading"',
            '"latest"',
            '"error"',
            "pfUpdateCenterModal",
            "updater://progress",
            "get_desktop_meta",
            "check_app_update",
            "install_app_update",
            "open_external_url",
            "sanitizeReleaseUrl",
            "window_minimize",
            "window_toggle_maximize",
            "window_close",
            'e.key === "Escape"',
            "stopImmediatePropagation()",
            "历史版本",
            "更新日志",
        ):
            self.assertIn(token, shell_js)

        for forbidden in ("CDK", "激活码", "卡密"):
            self.assertNotIn(forbidden, shell_js)
            self.assertNotIn(forbidden, shell_css)

        # 4. Warm editorial styling + safe-area + 100dvh in desktop-shell.css
        for token in (
            ".pf-desktop-bar",
            ".pf-uc-dialog",
            ".pf-uc-progress-fill",
            ".poster-save-status",
            "100dvh",
            "env(safe-area-inset-top",
            "env(safe-area-inset-bottom",
            "@media (max-width: 640px)",
        ):
            self.assertIn(token, shell_css)

    def test_pwa_manifest_real_png_icons_nojekyll_safe_area_and_server_mime(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")

        # 1. .nojekyll & PWA head tags
        self.assertTrue((WEB_DIR / ".nojekyll").is_file())
        for token in (
            "viewport-fit=cover",
            'name="theme-color" content="#FAF7F0"',
            'name="apple-mobile-web-app-capable" content="yes"',
            'name="mobile-web-app-capable" content="yes"',
            'name="apple-mobile-web-app-title" content="PlayForge"',
            'name="apple-mobile-web-app-status-bar-style" content="default"',
            'rel="manifest" href="./manifest.webmanifest"',
            'rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png"',
            'rel="icon" type="image/png" sizes="32x32" href="./favicon.png"',
        ):
            self.assertIn(token, html)

        # 2. Manifest schema & fields
        manifest = json.loads((WEB_DIR / "manifest.webmanifest").read_text(encoding="utf-8"))
        self.assertEqual(manifest["name"], "PlayForge")
        self.assertEqual(manifest["short_name"], "PlayForge")
        self.assertTrue(manifest.get("description"))
        self.assertEqual(manifest["start_url"], "./")
        self.assertEqual(manifest["scope"], "./")
        self.assertEqual(manifest["display"], "standalone")
        self.assertEqual(manifest["background_color"], "#FAF7F0")
        self.assertEqual(manifest["theme_color"], "#FAF7F0")
        self.assertEqual(manifest["lang"], "zh-CN")
        self.assertEqual(manifest["categories"], ["games", "entertainment"])
        self.assertEqual(
            [(ic["src"], ic["sizes"], ic.get("purpose")) for ic in manifest["icons"]],
            [
                ("./icon-192.png", "192x192", "any"),
                ("./icon-512.png", "512x512", "any"),
                ("./icon-maskable-512.png", "512x512", "maskable"),
            ],
        )

        # 3. Validate all 5 real PNGs via PNG signature + IHDR dimensions + opaque RGB check
        expected_pngs = {
            "favicon.png": (32, 32, None),
            "apple-touch-icon.png": (180, 180, 2),
            "icon-192.png": (192, 192, None),
            "icon-512.png": (512, 512, None),
            "icon-maskable-512.png": (512, 512, 2),
        }
        for fname, (exp_w, exp_h, exp_color_type) in expected_pngs.items():
            raw = (WEB_DIR / fname).read_bytes()
            self.assertTrue(raw.startswith(b"\x89PNG\r\n\x1a\n"), f"{fname} missing PNG magic header")
            self.assertEqual(raw[12:16], b"IHDR", f"{fname} missing IHDR chunk")
            width, height, _bit_depth, color_type = struct.unpack(">IIBB", raw[16:26])
            self.assertEqual((width, height), (exp_w, exp_h), f"{fname} unexpected dimensions")
            if exp_color_type is not None:
                self.assertEqual(color_type, exp_color_type, f"{fname} must be opaque RGB (color_type=2)")

        # 4. Local HTTP server GET & HEAD for .webmanifest, desktop-shell assets, and 5 icons
        srv = create_server("127.0.0.1", 0)
        port = srv.server_address[1]
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        try:
            base = f"http://127.0.0.1:{port}"
            for method in ("GET", "HEAD"):
                req = urllib.request.Request(f"{base}/manifest.webmanifest", method=method)
                with urllib.request.urlopen(req, timeout=5) as r:
                    self.assertEqual(r.status, 200)
                    self.assertEqual(r.headers.get("Content-Type"), "application/manifest+json; charset=utf-8")
                    body = r.read()
                    if method == "HEAD":
                        self.assertEqual(body, b"")
                    else:
                        self.assertEqual(json.loads(body.decode("utf-8"))["short_name"], "PlayForge")

            for asset_path, expected_prefix in (
                ("/desktop-shell.css", "text/css"),
                ("/desktop-shell.js", "javascript"),
                ("/favicon.png", "image/png"),
                ("/apple-touch-icon.png", "image/png"),
                ("/icon-192.png", "image/png"),
                ("/icon-512.png", "image/png"),
                ("/icon-maskable-512.png", "image/png"),
            ):
                for method in ("GET", "HEAD"):
                    req = urllib.request.Request(f"{base}{asset_path}", method=method)
                    with urllib.request.urlopen(req, timeout=5) as r:
                        self.assertEqual(r.status, 200)
                        self.assertIn(expected_prefix, r.headers.get("Content-Type", ""))
                        self.assertGreater(int(r.headers.get("Content-Length", "0")), 0)
        finally:
            srv.shutdown()
            srv.server_close()

    def test_poster_native_save_file_picker_abort_fallback_and_status_element(self) -> None:
        js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        dl_idx = js.index("async function triggerCanvasPngDownload(canvasEl, filename)")
        dl_end = js.index("function closePosterModal()", dl_idx)
        dl_block = js[dl_idx:dl_end]
        for token in (
            "window.showSaveFilePicker",
            "suggestedName",
            '"image/png": [".png"]',
            "handle.createWritable()",
            "writable.write(blob)",
            "writable.close()",
            "writable.abort()",
            'err.name === "AbortError"',
            'status: "cancelled"',
            "URL.createObjectURL(blob)",
            "URL.revokeObjectURL",
            'canvasEl.toDataURL("image/png")',
            "setPosterSaveStatus(",
        ):
            self.assertIn(token, dl_block)

        modal_idx = js.index("function ensurePosterModal()")
        modal_end = js.index("function downloadPosterPng(spec)", modal_idx)
        modal_block = js[modal_idx:modal_end]
        for token in (
            'saveStatus.id = "posterSaveStatus"',
            'saveStatus.className = "poster-save-status"',
            'saveStatus.setAttribute("aria-live", "polite")',
            "saveStatus.hidden = true",
            "sheet.appendChild(saveStatus)",
            "📱 手机 / 微信端可长按图片保存到相册",
            "⬇️ 保存 PNG 海报",
        ):
            self.assertIn(token, modal_block)
        self.assertLess(modal_block.index("sheet.appendChild(actions)"), modal_block.index("sheet.appendChild(saveStatus)"))

        open_idx = js.index("function openPosterModalWithCanvas(")
        open_end = js.index("const PELICAN_W = 880", open_idx)
        self.assertIn('setPosterSaveStatus("", "");', js[open_idx:open_end])

    def test_ci_workflows_deploy_pages_version_sync_and_repo_lf_tab_hygiene(self) -> None:
        rel_yml = (REPO_ROOT / ".github" / "workflows" / "release.yml").read_text(encoding="utf-8")
        daily_yml = (REPO_ROOT / ".github" / "workflows" / "daily-beta-release.yml").read_text(encoding="utf-8")
        gitattributes = (REPO_ROOT / ".gitattributes").read_text(encoding="utf-8")

        for token in (
            "pages: write",
            "id-token: write",
            "node --check web/app.js",
            "node --check web/desktop-shell.js",
            "deploy-pages:",
            "needs: verify",
            "actions/configure-pages@v5",
            "actions/upload-pages-artifact@v3",
            "actions/deploy-pages@v4",
            "web/desktop-shell.js",
            "web/index.html",
            "playforge/__init__.py",
        ):
            self.assertIn(token, rel_yml)

        for token in (
            "web/desktop-shell.js",
            "web/index.html",
            "playforge/__init__.py",
        ):
            self.assertIn(token, daily_yml)

        self.assertIn("* text=auto eol=lf", gitattributes)
        self.assertIn("*.png binary", gitattributes)

        # Core text files strictly LF-only and zero literal tabs
        checked_paths = [
            REPO_ROOT / ".gitattributes",
            REPO_ROOT / ".github" / "workflows" / "release.yml",
            REPO_ROOT / ".github" / "workflows" / "daily-beta-release.yml",
            REPO_ROOT / ".github" / "workflows" / "rollback-update-channel.yml",
            REPO_ROOT / "playforge" / "__init__.py",
            REPO_ROOT / "playforge" / "server.py",
            REPO_ROOT / "src-tauri" / "Cargo.toml",
            REPO_ROOT / "src-tauri" / "tauri.conf.json",
            REPO_ROOT / "src-tauri" / "build.rs",
            REPO_ROOT / "src-tauri" / "src" / "main.rs",
            REPO_ROOT / "src-tauri" / "src" / "lib.rs",
            WEB_DIR / "index.html",
            WEB_DIR / "styles.css",
            WEB_DIR / "app.js",
            WEB_DIR / "desktop-shell.css",
            WEB_DIR / "desktop-shell.js",
            WEB_DIR / "arcade-hub.css",
            WEB_DIR / "arcade-hub.js",
            WEB_DIR / "manifest.webmanifest",
            REPO_ROOT / "tests" / "test_playforge.py",
        ]
        for p in checked_paths:
            raw = p.read_bytes()
            self.assertNotIn(b"\r", raw, f"CRLF detected in {p.relative_to(REPO_ROOT)}")
            self.assertNotIn(b"\t", raw, f"Literal Tab detected in {p.relative_to(REPO_ROOT)}")

    def test_v030_arcade_hub_markup_assets_zero_url_xmlns_and_http_serving(self) -> None:
        html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
        hub_css = (WEB_DIR / "arcade-hub.css").read_text(encoding="utf-8")
        hub_js = (WEB_DIR / "arcade-hub.js").read_text(encoding="utf-8")
        app_js = (WEB_DIR / "app.js").read_text(encoding="utf-8")

        # 1. Zero http(s):// and zero xmlns= across HTML, app.js, arcade-hub.css, arcade-hub.js
        for content in (html, app_js, hub_css, hub_js):
            self.assertNotIn("http://", content)
            self.assertNotIn("https://", content)
            self.assertNotIn("xmlns=", content)

        # 2. Zero forbidden monetization terms in arcade-hub assets
        for forbidden in ("CDK", "激活码", "卡密"):
            self.assertNotIn(forbidden, hub_css)
            self.assertNotIn(forbidden, hub_js)

        # 3. Link/script ordering and v0.3.0 DOM mount points in web/index.html
        self.assertLess(html.index('href="desktop-shell.css"'), html.index('href="arcade-hub.css"'))
        self.assertLess(html.index('src="desktop-shell.js"'), html.index('src="arcade-hub.js"'))
        self.assertIn('<script src="arcade-hub.js" defer></script>', html)
        self.assertLess(html.index('</header>'), html.index('id="pfArcadeHub"'))
        self.assertLess(html.index('id="pfArcadeHub"'), html.index('id="viewPelican"'))
        self.assertLess(html.index('id="viewHue"'), html.index('id="pfStageDock"'))
        self.assertLess(html.index('id="pfTopSoundBtn"'), html.index('id="pfDesktopUpdateBtn"'))

        for token in (
            'id="pfBackHubBtn"',
            'class="pf-back-full"',
            'class="pf-back-short"',
            'id="pfQuickSwitchBtn"',
            'aria-haspopup="menu"',
            'id="pfTopSoundBtn"',
            'title="切换复古音效"',
            'id="pfQuickMenu"',
            'role="menu"',
            'id="pfArcadeHub"',
            'id="pfStageDock"',
            '<header class="topbar">',
        ):
            self.assertIn(token, html)

        # 4. Local HTTP server serves arcade-hub.css and arcade-hub.js for GET & HEAD
        srv = create_server("127.0.0.1", 0)
        port = srv.server_address[1]
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        try:
            base = f"http://127.0.0.1:{port}"
            for asset_path, expected_prefix in (
                ("/arcade-hub.css", "text/css"),
                ("/arcade-hub.js", "javascript"),
            ):
                for method in ("GET", "HEAD"):
                    req = urllib.request.Request(f"{base}{asset_path}", method=method)
                    with urllib.request.urlopen(req, timeout=5) as r:
                        self.assertEqual(r.status, 200)
                        self.assertIn(expected_prefix, r.headers.get("Content-Type", ""))
                        self.assertGreater(int(r.headers.get("Content-Length", "0")), 0)
        finally:
            srv.shutdown()
            srv.server_close()

    def test_v030_arcade_hub_nine_svg_covers_storage_parsers_and_dual_mode_engine(self) -> None:
        hub_js = (WEB_DIR / "arcade-hub.js").read_text(encoding="utf-8")
        hub_css = (WEB_DIR / "arcade-hub.css").read_text(encoding="utf-8")

        # 1. All 9 bespoke SVG covers present with 320x200 viewBox
        self.assertEqual(hub_js.count('viewBox="0 0 320 200"'), 9)
        for game_key in ("pelican", "office", "circle", "inktown", "reflex", "coffee", "blind10", "cake", "hue"):
            self.assertIn(f'key: "{game_key}"', hub_js)
            self.assertIn(f"{game_key}: [", hub_js)

        # 2. All 9 storage keys parsed, including blind10 zero-error support and inktown saved flag
        for token in (
            '"pf_pelican_best"',
            '"pf_office_best"',
            '"pf_circle_best"',
            '"pf_inktown_state"',
            '"pf_inktown_pro"',
            '"pf_reflex_best"',
            '"pf_coffee_best"',
            '"pf_blind10_best"',
            '"pf_cake_best"',
            '"pf_hue_best"',
            "parsed.saved === true",
            "Number.isFinite(n) && n >= 0",
            "BEST ±",
            "待挑战",
            "function pickDailyGameKey(",
            "function applyCategoryFilter(",
            "function renderStageDock(",
            "function openQuickMenu(",
            "function closeQuickMenu(",
            "function enterHub(",
            "function enterStage(",
            'document.body.classList.add("pf-v3-ready")',
            'document.body.dataset.pfMode = "hub"',
            'document.body.dataset.pfMode = "stage"',
            'document.body.dataset.pfOverlayOpen = "1"',
            "pfUpdateCenterModal",
            "posterModal",
            "stopImmediatePropagation()",
            'window.addEventListener("playforge:sound"',
            'window.addEventListener("playforge:storage"',
            'window.addEventListener("blur"',
        ):
            self.assertIn(token, hub_js)

        # 3. Dual-mode layout, responsive cartridge grid, z-index layering, and reduced motion in arcade-hub.css
        for token in (
            "body.pf-v3-ready .topbar",
            "display: none !important;",
            'body.pf-v3-ready[data-pf-mode="hub"] .wrap',
            'body.pf-v3-ready[data-pf-mode="stage"] .wrap',
            "z-index: 950;",
            "grid-template-columns: repeat(3, minmax(0, 1fr));",
            "grid-template-columns: repeat(2, minmax(0, 1fr));",
            "font-variant-numeric: tabular-nums;",
            "@media (max-width: 640px)",
            "@media (max-width: 520px)",
            "@media (prefers-reduced-motion: reduce)",
        ):
            self.assertIn(token, hub_css)

    def test_v030_app_bridge_office_persistence_input_guard_and_ci_check(self) -> None:
        app_js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
        shell_js = (WEB_DIR / "desktop-shell.js").read_text(encoding="utf-8")
        rel_yml = (REPO_ROOT / ".github" / "workflows" / "release.yml").read_text(encoding="utf-8")

        # 1. Real-time storage/sound events, office best persistence via safeStorage, and no bare localStorage
        self.assertIn('new CustomEvent("playforge:storage"', app_js)
        self.assertIn('new CustomEvent("playforge:sound"', app_js)
        self.assertIn('safeStorageGet("pf_office_best"', app_js)
        self.assertIn('safeStorageSet("pf_office_best"', app_js)
        self.assertNotIn('localStorage.getItem("pf_office_best")', app_js)
        self.assertNotIn('localStorage.setItem("pf_office_best"', app_js)

        # 2. Global keyboard stage-input guard on all 4 game keydown listeners & app bridge exposure
        self.assertIn("function isStageInputBlocked()", app_js)
        self.assertEqual(app_js.count("if (isStageInputBlocked()) return;"), 4)
        self.assertIn("function pauseActiveTimers()", app_js)
        self.assertIn("I.hoverCell = null;", app_js)
        self.assertIn("if (isP) drawPelicanScene();", app_js)
        self.assertIn("window.__PLAYFORGE_APP__ = {", app_js)

        # 3. Changelog v0.3.0 entry before v0.2.1 and CI syntax check for arcade-hub.js
        self.assertIn('const DEFAULT_APP_VERSION = "0.3.0";', shell_js)
        self.assertLess(shell_js.index('"0.3.0"'), shell_js.index('"0.2.1"'))
        self.assertIn("node --check web/arcade-hub.js", rel_yml)
        self.assertIn('"0.3.0"', rel_yml)


if __name__ == "__main__":
    unittest.main()
