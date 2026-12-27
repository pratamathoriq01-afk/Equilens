"""
EquiLens Backend API — FastAPI Server (Port 8000).

Endpoints:
  - GET /api/health
  - GET /api/sources/health
  - GET /api/stocks/search?q=&sector=&limit=30
  - GET /api/stocks/presets
  - GET /api/compare?tickers=BBCA,ADRO,ICBP&force_refresh=false
  - GET /api/charts/{ticker}?timeframe=1Y&compare=ADRO,ICBP
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

from fastapi import BackgroundTasks, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database.supabase_manager import db_manager
from middleware.security import RateLimitAndSecurityMiddleware
from quant_engine.utils import (
    get_idx_market_session,
    now_wib,
    now_wib_display,
    safe_float,
    sanitize_for_json,
)
from scrapers.circuit_breaker import circuit_breaker
from scrapers.market_pulse import fetch_market_pulse
from scrapers.news_scraper import fetch_live_market_news
from scrapers.orchestrator import (
    orchestrate_chart_bundle,
    orchestrate_comparison,
    persist_comparison_updates,
)
from scrapers.quote_hub import (
    force_refresh_guard,
    shared_quote_hub,
    singleflight_group,
)
from scrapers.yahoo_scraper import fetch_yf_financial_statements

TICKER_RE = re.compile(r"^[A-Z0-9]{4}$")


def _validate_tickers(raw_list: list[str], max_count: int = 5) -> list[str]:
    valid: list[str] = []
    seen: set[str] = set()
    for raw in raw_list:
        code = raw.strip().upper()
        if not code or not TICKER_RE.match(code) or code in seen:
            continue
        seen.add(code)
        valid.append(code)
        if len(valid) >= max_count:
            break
    return valid


class StrictJSONResponse(Response):
    """Forces RFC-8259 strict JSON serialization (allow_nan=False) on every API response."""

    media_type = "application/json"

    def render(self, content: Any) -> bytes:
        clean = sanitize_for_json(content)
        return json.dumps(
            clean,
            ensure_ascii=False,
            allow_nan=False,
            separators=(",", ":"),
        ).encode("utf-8")


_is_prod = (
    os.getenv("ENV", "").strip().lower() == "production"
    or os.getenv("VERCEL_ENV", "").strip().lower() == "production"
    or os.getenv("VERCEL", "").strip() == "1"
)

app = FastAPI(
    title="EquiLens IDX Quantitative Backend API",
    version="6.0.0",
    description=(
        "4-Layer Live Scraping + Circuit Breaker + Triple/Quad-Check Audit + "
        "Shared SSE Quote Hub + Supabase 4-Kamar Quantitative Engine for BEI (IDX) Stocks."
    ),
    default_response_class=StrictJSONResponse,
    docs_url=None if _is_prod else "/docs",
    redoc_url=None if _is_prod else "/redoc",
    openapi_url=None if _is_prod else "/openapi.json",
)

_extra_origins = [
    o.strip().rstrip("/")
    for o in os.getenv("FRONTEND_ORIGINS", "").split(",")
    if o.strip()
]

for _vercel_host_env in ("VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"):
    _vh = os.getenv(_vercel_host_env, "").strip().rstrip("/")
    if _vh:
        _origin = _vh if _vh.startswith("http") else f"https://{_vh}"
        if _origin not in _extra_origins:
            _extra_origins.append(_origin)

_cors_origins = (
    [*_extra_origins]
    if _is_prod and _extra_origins
    else [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        *_extra_origins,
    ]
)

app.add_middleware(RateLimitAndSecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_origin_regex=(
        None
        if _is_prod
        else r"^https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?$"
    ),
    allow_credentials=False,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "Cache-Control"],
)

STOCK_PRESETS: list[dict[str, Any]] = [
    {
        "id": "big4-perbankan",
        "title": "Big 4 Perbankan",
        "subtitle": "BBCA • BMRI • BBRI • BBNI",
        "sectorLabel": "Perbankan & Keuangan",
        "tickers": ["BBCA", "BMRI", "BBRI", "BBNI"],
    },
    {
        "id": "pemimpin-batubara",
        "title": "Pemimpin Batu Bara & Energi",
        "subtitle": "ADRO • ITMG • PTBA • MEDC",
        "sectorLabel": "Energi & Tambang",
        "tickers": ["ADRO", "ITMG", "PTBA", "MEDC"],
    },
    {
        "id": "defensive-consumer",
        "title": "Defensive Consumer",
        "subtitle": "ICBP • INDF • MYOR • AMRT",
        "sectorLabel": "Consumer Non-Cyclicals",
        "tickers": ["ICBP", "INDF", "MYOR", "AMRT"],
    },
    {
        "id": "infra-otomotif",
        "title": "Infrastruktur & Konglomerasi",
        "subtitle": "TLKM • ISAT • ASII",
        "sectorLabel": "Infrastruktur",
        "tickers": ["TLKM", "ISAT", "ASII"],
    },
    {
        "id": "bluechip-dividen",
        "title": "Pemburu Dividen BEI",
        "subtitle": "ITMG • PTBA • BBRI • ASII • ADRO",
        "sectorLabel": "Mode Lintas Sektor",
        "tickers": ["ITMG", "PTBA", "BBRI", "ASII", "ADRO"],
    },
    {
        "id": "cross-sector-default",
        "title": "Lintas Sektor (Default)",
        "subtitle": "BBCA • ADRO • ICBP",
        "sectorLabel": "Mode Lintas Sektor",
        "tickers": ["BBCA", "ADRO", "ICBP"],
    },
]


@app.get("/")
async def get_root() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "equilens-backend",
        "message": "EquiLens IDX Quantitative Backend API is running.",
        "endpoints": {
            "health": "/api/health",
            "sourcesHealth": "/api/sources/health",
            "search": "/api/stocks/search?q=BBCA",
            "compare": "/api/compare?tickers=BBCA,ADRO,ICBP",
            "charts": "/api/charts/BBCA?timeframe=1Y",
            "financials": "/api/financials/BBCA?period=annual",
            **({} if _is_prod else {"docs": "/docs"}),
        },
        "syncedAt": now_wib_display(),
    }


@app.get("/api/health")
async def get_health() -> dict[str, Any]:
    sb = await db_manager.check_health()
    if sb["healthy"]:
        circuit_breaker.record_success("SUPABASE_BEI", sb["latency_ms"])
    else:
        circuit_breaker.record_failure(
            "SUPABASE_BEI", sb.get("error") or "Supabase unavailable", sb["latency_ms"]
        )

    return {
        "status": "ok",
        "service": "equilens-backend",
        "env": "production" if _is_prod else "development",
        "supabaseHealthy": sb["healthy"],
        "supabaseMode": sb["mode"],
        "masterEmitenCount": sb["master_count"],
        "quoteHubStats": {
            "upstreamFetches": shared_quote_hub.upstream_fetch_count,
            "cacheHits": shared_quote_hub.cache_hit_count,
        },
        "syncedAt": now_wib_display(),
    }


@app.get("/api/sources/health")
async def get_sources_health() -> dict[str, Any]:
    sb = await db_manager.check_health()
    if sb["healthy"]:
        circuit_breaker.record_success("SUPABASE_BEI", sb["latency_ms"])
    else:
        circuit_breaker.record_failure(
            "SUPABASE_BEI", sb.get("error") or "Supabase unavailable", sb["latency_ms"]
        )

    sources = circuit_breaker.get_all_status()
    return {
        "status": "ok",
        "masterEmitenCount": sb["master_count"],
        "supabase": sb,
        "sources": sources,
        "syncedAt": now_wib_display(),
    }


@app.get("/api/stocks/presets")
async def get_stock_presets() -> dict[str, Any]:
    return {
        "presets": STOCK_PRESETS,
        "count": len(STOCK_PRESETS),
    }


@app.get("/api/stocks/search")
async def search_stocks(
    q: str = Query(default="", max_length=64),
    sector: str = Query(default="", max_length=64),
    limit: int = Query(default=30, ge=1, le=50),
) -> dict[str, Any]:
    directory = await db_manager.fetch_all_master_emiten()
    live_caps = await db_manager.fetch_all_live_market_caps()

    query = q.strip().lower()
    sec_filter = sector.strip().lower()
    if sec_filter in {"semua", "all", "mode lintas sektor", ""}:
        sec_filter = ""

    scored: list[tuple[int, float, dict[str, Any]]] = []

    for row in directory:
        ticker = str(row.get("ticker") or "").upper()
        name = str(row.get("company_name") or "")
        sec = str(row.get("sector_idx") or "Lainnya")
        subsec = str(row.get("subsector_idx") or "")

        if sec_filter and sec_filter not in sec.lower():
            continue

        t_low = ticker.lower()
        n_low = name.lower()
        s_low = sec.lower()
        sub_low = subsec.lower()

        if query:
            rank = 0
            if t_low == query:
                rank = 100
            elif t_low.startswith(query):
                rank = 85
            elif query in t_low:
                rank = 65
            elif n_low.startswith(query):
                rank = 55
            elif query in n_low:
                rank = 45
            elif query in sub_low or query in s_low:
                rank = 25
            if rank == 0:
                continue
        else:
            rank = 10

        live = live_caps.get(ticker) or {}
        mcap = safe_float(live.get("market_cap"), 0.0) or 0.0
        item = {
            "ticker": ticker,
            "name": name,
            "sector": sec,
            "subsector": subsec,
            "accountingType": row.get("accounting_type", "general"),
            "price": safe_float(live.get("live_price")),
            "changePercent": safe_float(live.get("change_pct")),
            "marketCap": mcap if mcap > 0 else None,
            "quantScore": live.get("quant_score"),
            "verdictStatus": live.get("verdict_status"),
        }
        scored.append((rank, mcap, item))

    scored.sort(key=lambda entry: (-entry[0], -entry[1], entry[2]["ticker"]))
    total_matches = len(scored)
    items = [entry[2] for entry in scored[:limit]]

    return {
        "query": q,
        "sector": sector or "Semua",
        "totalMatches": total_matches,
        "totalUniverse": len(directory),
        "items": items,
    }


@app.get("/api/compare")
async def compare_stocks(
    background_tasks: BackgroundTasks,
    tickers: str = Query(
        default="BBCA,ADRO,ICBP",
        description="Daftar 1-5 kode saham BEI dipisahkan koma (misal BBCA,ADRO,ICBP)",
    ),
    force_refresh: bool = Query(default=False),
) -> dict[str, Any]:
    parsed = _validate_tickers(tickers.split(","), max_count=5)
    if not parsed:
        raise HTTPException(
            status_code=400, detail="Minimal 1 kode saham BEI valid (4 huruf) harus diberikan."
        )

    sf_key = f"compare:{','.join(sorted(parsed))}"
    effective_force = force_refresh and force_refresh_guard.allow_force_refresh(sf_key)

    payload, m_upserts, f_upserts, l_upserts, a_upserts = await singleflight_group.do(
        f"{sf_key}:{effective_force}",
        lambda: orchestrate_comparison(parsed, force_refresh=effective_force),
    )

    if not payload.get("stocks"):
        raise HTTPException(
            status_code=404,
            detail=f"Data saham untuk {','.join(parsed)} tidak ditemukan dari seluruh sumber.",
        )

    if m_upserts or f_upserts or l_upserts or a_upserts:
        background_tasks.add_task(
            persist_comparison_updates, m_upserts, f_upserts, l_upserts, a_upserts
        )

    return payload


@app.get("/api/charts/{ticker}")
async def get_stock_chart(
    ticker: str,
    timeframe: str = Query(
        default="1Y", pattern="^(1D|5D|1M|3M|1Y|5Y|1d|5d|1m|3m|1y|5y)$"
    ),
    compare: str = Query(default=""),
) -> dict[str, Any]:
    valid_main = _validate_tickers([ticker], max_count=1)
    if not valid_main:
        raise HTTPException(status_code=400, detail="Kode saham tidak valid (harus 4 karakter alfanumerik).")
    code = valid_main[0]
    peers = _validate_tickers(compare.split(","), max_count=5)
    tf = timeframe.upper()

    sf_key = f"chart:{code}:{tf}:{','.join(sorted(peers))}"
    try:
        return await singleflight_group.do(
            sf_key,
            lambda: orchestrate_chart_bundle(
                ticker=code,
                timeframe=tf,
                compare_tickers=peers,
            ),
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


async def _build_quote_envelope(parsed: list[str]) -> dict[str, Any]:
    tv_map = await shared_quote_hub.get_quotes(parsed)
    session = get_idx_market_session()
    now_dt = now_wib()
    quotes_payload: dict[str, Any] = {}
    for code in parsed:
        row = tv_map.get(code)
        if not row or safe_float(row.get("live_price")) is None:
            continue
        lp = float(row["live_price"])
        quotes_payload[code] = {
            "ticker": code,
            "price": round(lp, 2),
            "open": safe_float(row.get("open")) or lp,
            "high": safe_float(row.get("high")) or lp,
            "low": safe_float(row.get("low")) or lp,
            "prevClose": safe_float(row.get("prev_close")) or lp,
            "change": safe_float(row.get("change_abs"), 0.0) or 0.0,
            "changePercent": safe_float(row.get("change_pct"), 0.0) or 0.0,
            "volume": int(safe_float(row.get("volume"), 0.0) or 0),
        }
    return sanitize_for_json(
        {
            "quotes": quotes_payload,
            "timeUnix": int(time.time()),
            "dateWib": now_dt.strftime("%Y-%m-%d"),
            "marketSession": session,
            "syncedAt": now_wib_display(),
        }
    )


@app.get("/api/quotes/batch")
async def get_live_quotes_batch(
    tickers: str = Query(default="BBCA,ADRO,ICBP"),
) -> dict[str, Any]:
    """Lightweight JSON live quote snapshot via SharedQuoteHub (also used as SSE fallback)."""
    parsed = _validate_tickers(tickers.split(","), max_count=15)
    if not parsed:
        parsed = ["BBCA"]
    return await _build_quote_envelope(parsed)


@app.get("/api/stream/quotes")
async def stream_live_quotes(
    request: Request,
    tickers: str = Query(default="BBCA,ADRO,ICBP"),
) -> StreamingResponse:
    """
    Server-Sent Events (SSE) live price & candle tick stream backed by SharedQuoteHub.
    Supports up to 15 tickers (active compare + demo portfolio + price alerts).
    Even 100-500 concurrent classroom users share 1 upstream TradingView fetch per ~4s!
    """
    parsed = _validate_tickers(tickers.split(","), max_count=15)
    if not parsed:
        parsed = ["BBCA"]

    async def event_generator():
        while True:
            if await request.is_disconnected():
                break
            try:
                msg = await _build_quote_envelope(parsed)
                yield f"event: tick\ndata: {json.dumps(msg, ensure_ascii=False, allow_nan=False)}\n\n"
            except Exception:
                yield 'event: ping\ndata: {"status":"retrying"}\n\n'

            wait_sec = 4.0 if get_idx_market_session()["isOpen"] else 12.0
            for _ in range(int(wait_sec * 2)):
                if await request.is_disconnected():
                    return
                await asyncio.sleep(0.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/financials/{ticker}")
async def get_stock_financials(
    ticker: str,
    period: str = Query(default="annual", pattern="^(annual|quarterly)$"),
) -> dict[str, Any]:
    """Return real multi-period Income Statement, Balance Sheet, and Cash Flow in Miliar IDR."""
    valid_main = _validate_tickers([ticker], max_count=1)
    if not valid_main:
        raise HTTPException(status_code=400, detail="Ticker tidak valid.")
    code = valid_main[0]

    cache_key = f"financials:{code}:{period}"
    cached = db_manager.chart_cache.get(cache_key)
    if cached is not None:
        return cached

    async def _fetch_fin() -> dict[str, Any]:
        data = await fetch_yf_financial_statements(code, period=period)
        if data is None:
            raise HTTPException(
                status_code=503,
                detail=f"Laporan keuangan {code} ({period}) sementara tidak tersedia dari sumber data.",
            )
        data["syncedAt"] = now_wib_display()
        db_manager.chart_cache.set(cache_key, data, ttl=900.0)
        return data

    return await singleflight_group.do(cache_key, _fetch_fin)


@app.get("/api/market/pulse")
async def get_market_pulse() -> dict[str, Any]:
    """Return live IHSG, USD/IDR, Gold, Brent Oil, S&P 500 + BEI session status."""
    return await singleflight_group.do("market_pulse", fetch_market_pulse)


@app.get("/api/news")
async def get_market_news(
    ticker: str = Query(default="", max_length=12),
    scope: str = Query(
        default="stock", pattern="^(stock|market|national|international|all)$"
    ),
    limit: int = Query(default=12, ge=1, le=25),
    force_refresh: bool = Query(default=False),
) -> dict[str, Any]:
    """Return live Indonesian (national) & global (international) market/stock news with sentiment tags."""
    valid_list = _validate_tickers([ticker], max_count=1) if ticker.strip() else []
    code = valid_list[0] if valid_list else ""
    company_name: str | None = None
    if code and scope == "stock":
        master = await db_manager.fetch_master_by_tickers([code])
        if code in master:
            company_name = str(master[code].get("company_name") or "")
    return await fetch_live_market_news(
        ticker=code,
        company_name=company_name,
        scope=scope,
        limit=limit,
        force_refresh=force_refresh,
    )


@app.get("/api/stocks/screener")
async def get_stocks_screener(
    sort: str = Query(default="score", pattern="^(score|gainers|losers|mcap|active)$"),
    sector: str = Query(default="", max_length=64),
    limit: int = Query(default=40, ge=5, le=950),
) -> dict[str, Any]:
    """
    Ultra-fast pre-cached multi-factor IDX screener powered by the 841+ issuer database.
    Snapshot is cached for 45s with Singleflight coalescing so client-side filtering is instant (< 15ms).
    """

    async def _build_snapshot() -> dict[str, Any]:
        cached_snap = db_manager.ticker_cache.get("screener_snapshot_v1")
        if cached_snap is not None:
            return cached_snap

        directory = await db_manager.fetch_all_master_emiten()
        live_caps = await db_manager.fetch_all_live_market_caps()

        all_rows: list[dict[str, Any]] = []
        sectors_set: set[str] = set()

        for row in directory:
            ticker = str(row.get("ticker") or "").upper()
            if not ticker:
                continue
            sec = str(row.get("sector_idx") or "Lainnya")
            sectors_set.add(sec)

            live = live_caps.get(ticker) or {}
            price = safe_float(live.get("live_price"))
            if price is None or price <= 0:
                continue

            chg_pct = safe_float(live.get("change_pct"), 0.0) or 0.0
            mcap = safe_float(live.get("market_cap"), 0.0) or 0.0
            q_score = safe_float(live.get("quant_score"))
            vol = int(safe_float(live.get("volume"), 0.0) or 0)

            all_rows.append(
                {
                    "ticker": ticker,
                    "name": str(row.get("company_name") or ticker),
                    "sector": sec,
                    "subsector": str(row.get("subsector_idx") or ""),
                    "accountingType": row.get("accounting_type", "general"),
                    "price": round(price, 2),
                    "changePercent": round(chg_pct, 2),
                    "marketCap": mcap if mcap > 0 else None,
                    "volume": vol,
                    "quantScore": int(round(q_score)) if q_score is not None else None,
                    "verdictStatus": live.get("verdict_status"),
                }
            )

        snap = {
            "totalUniverse": len(directory),
            "sectors": sorted(sectors_set),
            "rows": all_rows,
            "syncedAt": now_wib_display(),
        }
        db_manager.ticker_cache.set("screener_snapshot_v1", snap, ttl=45.0)
        return snap

    snap = await singleflight_group.do("screener_snapshot_v1", _build_snapshot)
    sec_filter = sector.strip().lower()
    if sec_filter in {"semua", "all", ""}:
        sec_filter = ""

    rows = (
        [r for r in snap["rows"] if sec_filter in r["sector"].lower()]
        if sec_filter
        else list(snap["rows"])
    )

    if sort == "score":
        rows.sort(
            key=lambda r: (
                r["quantScore"] is not None,
                r["quantScore"] or -1,
                r["marketCap"] or 0,
            ),
            reverse=True,
        )
    elif sort == "gainers":
        rows.sort(key=lambda r: (r["changePercent"], r["marketCap"] or 0), reverse=True)
    elif sort == "losers":
        rows.sort(key=lambda r: (r["changePercent"], -(r["marketCap"] or 0)))
    elif sort == "active":
        rows.sort(key=lambda r: (r["volume"], r["marketCap"] or 0), reverse=True)
    else:  # mcap
        rows.sort(
            key=lambda r: (r["marketCap"] or 0, r["quantScore"] or 0), reverse=True
        )

    return {
        "sort": sort,
        "sector": sector or "Semua",
        "totalUniverse": snap["totalUniverse"],
        "totalMatched": len(rows),
        "sectors": snap["sectors"],
        "items": rows[:limit],
        "syncedAt": snap["syncedAt"],
    }
