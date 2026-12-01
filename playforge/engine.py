"""Core scoring, rank titles, game catalog, and Office Chaos simulation logic for PlayForge."""

from __future__ import annotations

import math
from typing import Any

GAME_CATALOG: tuple[dict[str, str], ...] = (
    {
        "id": "pelican-ride",
        "title": "鹈鹕平衡大挑战",
        "subtitle": "骑车顶住侧风与颠簸，测测你是不是物理学奇迹",
        "badge": "物理魔性",
    },
    {
        "id": "office-chaos",
        "title": "60秒打工人生存测试",
        "subtitle": "6 轮职场名场面抉择，解锁你的隐藏摸鱼人格",
        "badge": "晒图爆款",
    },
    {
        "id": "perfect-circle",
        "title": "完美画圆挑战",
        "subtitle": "一笔画圆实时几何打分，测测你是不是人形圆规",
        "badge": "手感解压",
    },
    {
        "id": "inkline-town",
        "title": "手绘微缩造景",
        "subtitle": "等距纸墨搭建治愈小城，一键导出高清壁纸",
        "badge": "治愈造景",
    },
    {
        "id": "reflex-bench",
        "title": "毫秒反应力测试",
        "subtitle": "5 轮绿灯毫秒级触发，测测你的神经反应段位",
        "badge": "极限手速",
    },
)


def _parse_finite_float(value: Any, name: str) -> float:
    if isinstance(value, bool):
        raise ValueError(f"{name} must be a finite number, not bool")
    try:
        num = float(value)
    except OverflowError as exc:
        raise ValueError(f"{name} must be a finite number") from exc
    if not math.isfinite(num):
        raise ValueError(f"{name} must be a finite number")
    return num


def _parse_bounded_stat(value: Any, name: str) -> int:
    if isinstance(value, bool):
        raise ValueError(f"{name} must be a finite number, not bool")
    if isinstance(value, int):
        val = value
    else:
        num = float(value)
        if not math.isfinite(num):
            raise ValueError(f"{name} must be a finite number")
        val = int(num)
    return max(0, min(100, val))


def pelican_rank(distance_m: float) -> dict[str, str]:
    """Return a witty shareable rank & roast quote for Pelican Ride distance."""
    d = max(0.0, _parse_finite_float(distance_m, "distance_m"))
    if d >= 260:
        return {"tier": "S", "title": "秋名山车神鹈鹕", "quote": "侧风在你面前只是发型吹风机，牛顿连夜给你点了个赞。"}
    if d >= 140:
        return {"tier": "A", "title": "稳如老狗特技鸟", "quote": "单轮压弯稳得一批，建议直接报名环法自行车赛。"}
    if d >= 60:
        return {"tier": "B", "title": "摇摇晃晃通勤鹅", "quote": "虽然车把抖成了帕金森，但至少坚持到了小区门口。"}
    return {"tier": "C", "title": "刚出门就翻车鹅", "quote": "自行车没事，主要是鹈鹕的自尊心摔得有点碎。"}


def evaluate_office_persona(sanity: int, slacking: int, savings: int) -> dict[str, Any]:
    """Compute shareable workplace survival persona from bounded 0..100 stats."""
    s = _parse_bounded_stat(sanity, "sanity")
    m = _parse_bounded_stat(slacking, "slacking")
    c = _parse_bounded_stat(savings, "savings")
    score = int(round(0.4 * s + 0.3 * m + 0.3 * c))

    if s <= 15:
        title, tier, quote = "随时掀桌发疯文学大师", "S", "已读乱回是你的保护色，老板的饼你一口没咽。"
    elif m >= 75 and c >= 50:
        title, tier, quote = "带薪摸鱼太极宗师", "S", "工位上看似敲得飞起，实则精准卡点下班零内耗。"
    elif c >= 75:
        title, tier, quote = "搞钱机器铁血打工人", "A", "情绪可以不要，但绩效奖金一分不能少。"
    elif s >= 70:
        title, tier, quote = "职场防PUA禅修大师", "A", "左耳进右耳出，情绪稳定到让周会失去意义。"
    else:
        title, tier, quote = "倔强存活普通碳基牛马", "B", "靠冰美式续命，靠周五盼头撑完一整周。"

    return {
        "score": score,
        "tier": tier,
        "title": title,
        "quote": quote,
        "stats": {"sanity": s, "slacking": m, "savings": c},
    }


def evaluate_circle_rank(score: float) -> dict[str, Any]:
    """Return a shareable rank & quote for Perfect Circle score clamped to 0.0..99.9."""
    clamped = max(0.0, min(99.9, _parse_finite_float(score, "score")))
    if clamped >= 95.0:
        tier, title, quote = "S", "人形圆规转世", "手稳得像装了工业陀螺仪，达芬奇看完都想管你叫声师父。"
    elif clamped >= 88.0:
        tier, title, quote = "A", "几何课代表本尊", "圆润得像刚出锅的糯米糍，只差一丢丢就能气死圆规厂家。"
    elif clamped >= 75.0:
        tier, title, quote = "B", "灵魂画手土豆侠", "远远看是个圆，走近看像被生活压扁的鸡蛋，但很有艺术感。"
    else:
        tier, title, quote = "C", "抽象派毕加索传人", "这已经不是圆不圆的问题了，建议直接装裱送进现代艺术馆。"
    return {
        "score": clamped,
        "tier": tier,
        "title": title,
        "quote": quote,
    }


def evaluate_reflex_rank(avg_ms: float) -> dict[str, Any]:
    """Return a shareable rank & quote for Reflex Bench positive average reaction time (ms)."""
    ms = _parse_finite_float(avg_ms, "avg_ms")
    if ms <= 0:
        raise ValueError("avg_ms must be a positive finite number")
    if ms <= 200:
        tier, title, quote = "S", "F1 现役车手", "绿灯还没亮透你的手指已经落地，五盏红灯熄灭那刻你就是杆位。"
    elif ms <= 260:
        tier, title, quote = "A", "电竞职业反应", "中路闪现躲大招如喝水般丝滑，建议直接去职业青训营试训。"
    elif ms <= 340:
        tier, title, quote = "B", "冰美式续命人类", "神经传导稳健在线，再来半杯冰美式就能突破人类反应极限。"
    else:
        tier, title, quote = "C", "树懒本懒", "从容不迫、佛系出手，主打一个情绪稳定绝不内耗。"
    return {
        "avg_ms": ms,
        "tier": tier,
        "title": title,
        "quote": quote,
    }
