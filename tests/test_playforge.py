"""Unit & HTTP integration tests for PlayForge Creative Mini-Game Studio."""

from __future__ import annotations

import json
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from playforge.engine import (
    GAME_CATALOG,
    evaluate_circle_rank,
    evaluate_office_persona,
    evaluate_reflex_rank,
    pelican_rank,
)
from playforge.server import create_server

WEB_DIR = Path(__file__).resolve().parent.parent / "web"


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


    def test_tauri_desktop_updater_blueprint_and_workflows_valid(self):
        root = Path(__file__).resolve().parent.parent
        cargo_txt = (root / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")
        try:
            import tomllib
            cargo = tomllib.loads(cargo_txt)
            self.assertEqual(cargo["package"]["name"], "playforge-desktop")
            self.assertIn("tauri", cargo["dependencies"])
        except ModuleNotFoundError:
            self.assertIn('name = "playforge-desktop"', cargo_txt)
            self.assertIn("tauri-plugin-updater", cargo_txt)

        conf = json.loads((root / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
        self.assertEqual(conf["build"]["frontendDist"], "../web")
        self.assertTrue(conf["app"]["withGlobalTauri"])
        self.assertTrue(conf["bundle"]["createUpdaterArtifacts"])
        upd = conf["plugins"]["updater"]
        self.assertGreater(len(upd["pubkey"]), 40)
        self.assertTrue(any(u.endswith("/releases/latest/download/latest.json") for u in upd["endpoints"]))
        for rel_icon in conf["bundle"]["icon"]:
            self.assertTrue((root / "src-tauri" / rel_icon).is_file(), f"Missing icon: {rel_icon}")

        caps = json.loads((root / "src-tauri" / "capabilities" / "default.json").read_text(encoding="utf-8"))
        self.assertIn("updater:default", caps["permissions"])
        self.assertIn("core:window:allow-start-dragging", caps["permissions"])
        self.assertFalse(conf["app"]["windows"][0]["decorations"])

        updater_js = (root / "web" / "desktop-updater.js").read_text(encoding="utf-8")
        self.assertIn("window.__TAURI__", updater_js)
        self.assertIn("check_app_update", updater_js)
        self.assertIn("install_app_update", updater_js)
        self.assertNotIn("http://", updater_js)
        self.assertNotIn("https://", updater_js)

        index_html = (root / "web" / "index.html").read_text(encoding="utf-8")
        self.assertIn('src="desktop-updater.js"', index_html)

        for wf_name in ("release.yml", "daily-beta-release.yml", "rollback-update-channel.yml"):
            p_wf = root / ".github" / "workflows" / wf_name
            self.assertTrue(p_wf.is_file(), f"Missing workflow: {wf_name}")

if __name__ == "__main__":
    unittest.main()
