"""
Live Global & IDX Market Pulse Bar Fetcher (`GET /api/market/pulse`).
Fetches real-time quotes via Yahoo v8 chart API in parallel (~400ms total, 60s TTL cache):
  - IHSG (^JKSE)
  - USD/IDR (IDR=X)
  - Gold Futures (GC=F)
  - Brent Oil (BZ=F)
  - S&P 500 (^GSPC)
Plus real-time IDX Regular Market Session status (WIB).
"""

from __future__ import annotations

import asyncio
from typing import Any

import httpx

from database.supabase_manager import db_manager
from quant_engine.utils import (
    get_idx_market_session,
    now_wib_display,
    safe_float,
    sanitize_for_json,
)
from scrapers.yahoo_scraper import YF_CHART_HEADERS

PULSE_INSTRUMENTS: list[dict[str, str]] = [
    {"id": "IHSG", "symbol": "^JKSE", "label": "IHSG", "unit": "pts"},
    {"id": "USDIDR", "symbol": "IDR=X", "label": "USD/IDR", "unit": "idr"},
    {"id": "GOLD", "symbol": "GC=F", "label": "Emas", "unit": "usd"},
    {"id": "BRENT", "symbol": "BZ=F", "label": "Brent Oil", "unit": "usd"},
    {"id": "SPX", "symbol": "^GSPC", "label": "S&P 500", "unit": "pts"},
]


async def _fetch_single_pulse(
    client: httpx.AsyncClient, spec: dict[str, str]
) -> dict[str, Any] | None:
    sym = spec["symbol"]
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range=5d&interval=1d"
    try:
        resp = await client.get(url)
        resp.raise_for_status()
        results = ((resp.json().get("chart") or {}).get("result")) or []
        if not results:
            return None
        r0 = results[0]
        meta = r0.get("meta") or {}
        closes = ((r0.get("indicators") or {}).get("quote") or [{}])[0].get("close") or []
        valid_closes = [float(c) for c in closes if safe_float(c) is not None and float(c) > 0]

        price = safe_float(meta.get("regularMarketPrice")) or (
            valid_closes[-1] if valid_closes else None
        )
        if price is None or price <= 0:
            return None

        prev = (
            valid_closes[-2]
            if len(valid_closes) >= 2 and abs(valid_closes[-1] - price) < 1e-3
            else (
                valid_closes[-1]
                if valid_closes and abs(valid_closes[-1] - price) >= 1e-3
                else (safe_float(meta.get("previousClose")) or safe_float(meta.get("chartPreviousClose")) or price)
            )
        )
        change_abs = round(price - prev, 2)
        change_pct = round(((price - prev) / prev) * 100.0, 2) if prev > 0 else 0.0

        return {
            "id": spec["id"],
            "symbol": sym,
            "label": spec["label"],
            "unit": spec["unit"],
            "price": round(price, 2),
            "change": change_abs,
            "changePercent": change_pct,
        }
    except Exception:
        return None


async def fetch_market_pulse() -> dict[str, Any]:
    hit = db_manager.pulse_cache.get("pulse_v1")
    if hit is not None:
        # Always keep marketSession & clock fresh even on cached quotes
        return {**hit, "marketSession": get_idx_market_session()}

    async with httpx.AsyncClient(
        headers=YF_CHART_HEADERS, timeout=6.0, follow_redirects=True
    ) as client:
        results = await asyncio.gather(
            *[_fetch_single_pulse(client, spec) for spec in PULSE_INSTRUMENTS]
        )

    items = [r for r in results if r is not None]
    payload = sanitize_for_json(
        {
            "items": items,
            "marketSession": get_idx_market_session(),
            "syncedAt": now_wib_display(),
        }
    )

    if items:
        db_manager.pulse_cache.set("pulse_v1", payload, ttl=60.0)
    return payload
