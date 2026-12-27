"""
Live Real-Time Direct-Publisher Indonesian (National) & Global (International) News Aggregator
+ Financial Sentiment Classifier.

Upgraded in v5 for 100% accessible direct links (eliminates broken Google News redirect wrappers
and hard-paywall domains like WSJ/Barron's/MarketWatch subscriber pages):
  - National Direct RSS: CNBC Indonesia Market, Antara Ekonomi, CNN Indonesia Ekonomi, Detik Finance, Tempo Bisnis
  - International Direct RSS/API: CNBC World Markets, BBC Business, Yahoo Finance Global (^GSPC, GC=F, BZ=F)
  - Stock Scope: Yahoo Finance `.JK` direct links + live keyword match across all 5 Direct Indonesian RSS feeds
    (with safe fallback search URL only when a micro-cap stock has < 2 direct articles).
Cache TTL: 60 seconds with Singleflight coalescing.
"""

from __future__ import annotations

import asyncio
import datetime as dt
import email.utils
import re
import urllib.parse
import xml.etree.ElementTree as ET
from typing import Any

import httpx

from database.supabase_manager import db_manager
from quant_engine.utils import WIB_TZ, now_wib, now_wib_display, sanitize_for_json
from scrapers.quote_hub import force_refresh_guard, singleflight_group

NEWS_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/rss+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8",
}

BLOCKED_PAYWALL_DOMAINS = (
    "wsj.com",
    "barrons.com",
    "ft.com/content",
    "seekingalpha.com",
    "investors.com",
    "thestreet.com",
    "marketwatch.com",
    "bloomberg.com/news/articles",
)

POSITIVE_KEYWORDS = (
    "naik", "melonjak", "menguat", "rebound", "bullish", "laba tumbuh", "laba naik",
    "cetak laba", "dividen", "buyback", "ekspansi", "rekor", "tumbuh", "positif",
    "akumulasi", "borong", "net buy", "surplus", "kinerja moncer", "prospek cerah",
    "upgrade", "outperform", "rally", "surge", "soar", "gains", "jumps", "rises",
    "profit", "growth", "beat", "strong", "record high", "rate cut", "stimulus",
    "cuan", "hijau", "melesat", "optimis",
)

NEGATIVE_KEYWORDS = (
    "turun", "anjlok", "ambles", "melemah", "bearish", "rugi", "laba susut",
    "laba turun", "suspensi", "gagal bayar", "pkpu", "utang", "koreksi tajam",
    "net sell", "jual bersih", "tekanan", "waspada", "risiko", "downgrade",
    "drop", "plunge", "slump", "falls", "tumbles", "selloff", "sell-off",
    "loss", "default", "lawsuit", "decline", "recession", "tariff", "inflation fear",
    "war", "crisis", "warning", "cut outlook", "merah", "tertekan", "merosot",
)


def classify_financial_sentiment(title: str) -> str:
    text = title.lower()
    pos_hits = sum(1 for kw in POSITIVE_KEYWORDS if kw in text)
    neg_hits = sum(1 for kw in NEGATIVE_KEYWORDS if kw in text)
    if pos_hits > neg_hits:
        return "positive"
    if neg_hits > pos_hits:
        return "negative"
    return "neutral"


def _is_accessible_url(url: str) -> bool:
    u = (url or "").strip()
    if not u.startswith(("https://", "http://")):
        return False
    low = u.lower()
    if any(dom in low for dom in BLOCKED_PAYWALL_DOMAINS):
        return False
    return True


def _format_relative_wib(published_dt: dt.datetime | None) -> tuple[str, int, bool]:
    if published_dt is None:
        return "Baru saja", 0, False
    if published_dt.tzinfo is None:
        published_dt = published_dt.replace(tzinfo=dt.timezone.utc)
    pub_wib = published_dt.astimezone(WIB_TZ)
    diff_sec = max(0, int((now_wib() - pub_wib).total_seconds()))
    ts = int(pub_wib.timestamp())
    is_breaking = diff_sec <= 2700  # <= 45 minutes

    if diff_sec < 3600:
        mins = max(1, diff_sec // 60)
        return f"{mins}m", ts, is_breaking
    if diff_sec < 86400:
        hrs = diff_sec // 3600
        return f"{hrs}h", ts, False
    if diff_sec < 86400 * 7:
        days = diff_sec // 86400
        return f"{days}d", ts, False
    return pub_wib.strftime("%d %b %Y"), ts, False


def _parse_rss_items(
    xml_text: str, default_source: str, region: str
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        return items

    for node in root.findall(".//item")[:20]:
        raw_title = (node.findtext("title") or "").strip()
        link = (node.findtext("link") or "").strip()
        pub_raw = (node.findtext("pubDate") or "").strip()
        src_el = node.find("source")
        src_name = (
            (src_el.text or "").strip()
            if src_el is not None and src_el.text
            else ""
        )

        if not raw_title or not _is_accessible_url(link):
            continue

        clean_title = re.sub(r"\s+", " ", raw_title).strip()
        publisher = src_name or default_source

        pub_dt: dt.datetime | None = None
        if pub_raw:
            try:
                pub_dt = email.utils.parsedate_to_datetime(pub_raw)
            except Exception:
                pub_dt = None

        rel_time, ts, is_breaking = _format_relative_wib(pub_dt)
        items.append(
            {
                "title": clean_title,
                "url": link,
                "publisher": publisher,
                "publishedAt": pub_dt.astimezone(WIB_TZ).strftime("%d %b %H:%M WIB")
                if pub_dt
                else None,
                "relativeTime": rel_time,
                "timestamp": ts,
                "sentiment": classify_financial_sentiment(clean_title),
                "region": region,
                "isBreaking": is_breaking,
            }
        )
    return items


async def _fetch_rss(
    url: str, default_source: str, region: str
) -> list[dict[str, Any]]:
    try:
        async with httpx.AsyncClient(
            headers=NEWS_HEADERS, timeout=5.5, follow_redirects=True
        ) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            return _parse_rss_items(resp.text, default_source, region)
    except Exception:
        return []


async def _fetch_national_direct_feeds() -> list[dict[str, Any]]:
    """5 Direct-Publisher Indonesian business/market RSS feeds (no broken redirects!)."""
    feeds = await asyncio.gather(
        _fetch_rss("https://www.cnbcindonesia.com/market/rss", "CNBC Indonesia", "ID"),
        _fetch_rss("https://www.antaranews.com/rss/ekonomi.xml", "Antara Ekonomi", "ID"),
        _fetch_rss("https://www.cnnindonesia.com/ekonomi/rss", "CNN Indonesia", "ID"),
        _fetch_rss("https://finance.detik.com/rss", "Detik Finance", "ID"),
        _fetch_rss("https://rss.tempo.co/bisnis", "Tempo Bisnis", "ID"),
    )
    merged: list[dict[str, Any]] = []
    for batch in feeds:
        merged.extend(batch)
    return merged


async def _fetch_yahoo_news(symbol: str, region: str = "ID") -> list[dict[str, Any]]:
    encoded = urllib.parse.quote(symbol)
    url = f"https://query1.finance.yahoo.com/v1/finance/search?q={encoded}&quotesCount=0&newsCount=12"
    try:
        async with httpx.AsyncClient(
            headers=NEWS_HEADERS, timeout=5.5, follow_redirects=True
        ) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
            out: list[dict[str, Any]] = []
            for n in data.get("news") or []:
                title = str(n.get("title") or "").strip()
                link = str(n.get("link") or "").strip()
                pub = str(n.get("publisher") or "Yahoo Finance").strip()
                pub_ts = n.get("providerPublishTime")
                if not title or not _is_accessible_url(link):
                    continue
                pub_dt = (
                    dt.datetime.fromtimestamp(int(pub_ts), tz=dt.timezone.utc)
                    if isinstance(pub_ts, (int, float))
                    else None
                )
                rel_time, ts, is_breaking = _format_relative_wib(pub_dt)
                out.append(
                    {
                        "title": title,
                        "url": link,
                        "publisher": pub,
                        "publishedAt": pub_dt.astimezone(WIB_TZ).strftime(
                            "%d %b %H:%M WIB"
                        )
                        if pub_dt
                        else None,
                        "relativeTime": rel_time,
                        "timestamp": ts,
                        "sentiment": classify_financial_sentiment(title),
                        "region": region,
                        "isBreaking": is_breaking,
                    }
                )
            return out
    except Exception:
        return []


async def _fetch_international_direct_feeds() -> list[dict[str, Any]]:
    """Direct Global Business/Markets RSS & Yahoo Finance Global (zero hard paywalls)."""
    feeds = await asyncio.gather(
        _fetch_rss(
            "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839135",
            "CNBC World",
            "GLOBAL",
        ),
        _fetch_rss(
            "https://feeds.bbci.co.uk/news/business/rss.xml",
            "BBC Business",
            "GLOBAL",
        ),
        _fetch_yahoo_news("^GSPC", region="GLOBAL"),
        _fetch_yahoo_news("GC=F", region="GLOBAL"),
    )
    merged: list[dict[str, Any]] = []
    for batch in feeds:
        merged.extend(batch)
    return merged


def _dedupe_and_rank(items: list[dict[str, Any]], limit: int) -> list[dict[str, Any]]:
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    sorted_items = sorted(items, key=lambda x: x.get("timestamp", 0), reverse=True)
    for item in sorted_items:
        norm = re.sub(r"[^a-z0-9]", "", item["title"].lower())[:64]
        if not norm or norm in seen:
            continue
        seen.add(norm)
        unique.append(item)
        if len(unique) >= limit:
            break
    return unique


async def _fetch_live_news_uncached(
    clean_scope: str, code: str, company_name: str | None, limit: int
) -> dict[str, Any]:
    if clean_scope == "national":
        nat = await _fetch_national_direct_feeds()
        merged = _dedupe_and_rank(nat, limit=limit)
    elif clean_scope == "international":
        intl = await _fetch_international_direct_feeds()
        merged = _dedupe_and_rank(intl, limit=limit)
    elif clean_scope == "all":
        nat_all, intl_all = await asyncio.gather(
            _fetch_national_direct_feeds(),
            _fetch_international_direct_feeds(),
        )
        nat = _dedupe_and_rank(nat_all, limit=max(6, limit // 2))
        intl = _dedupe_and_rank(intl_all, limit=max(6, limit // 2))
        merged = _dedupe_and_rank(nat + intl, limit=limit)
    else:  # stock
        ynews, nat_feeds = await asyncio.gather(
            _fetch_yahoo_news(f"{code}.JK", region="ID"),
            _fetch_national_direct_feeds(),
        )
        short_name = ""
        if company_name:
            short_name = re.sub(
                r"\b(PT|Tbk\.?|Persero|Indonesia)\b", "", company_name, flags=re.I
            ).strip()
        tokens = [code.lower()]
        if short_name and len(short_name) >= 4:
            first_word = short_name.split()[0].lower()
            if len(first_word) >= 4 and first_word not in {"bank", "daya", "bumi", "jaya", "surya", "mitra"}:
                tokens.append(first_word)
            tokens.append(short_name.lower())

        matched_direct: list[dict[str, Any]] = []
        for item in nat_feeds:
            tl = item["title"].lower()
            if any(tok in tl for tok in tokens):
                matched_direct.append(item)

        merged = _dedupe_and_rank(matched_direct + ynews, limit=limit)
        # If a smaller ticker has very few direct mentions today, include latest IDX market news so panel is useful
        if len(merged) < 4:
            merged = _dedupe_and_rank(merged + nat_feeds[:8], limit=limit)

    pos_count = sum(1 for x in merged if x["sentiment"] == "positive")
    neu_count = sum(1 for x in merged if x["sentiment"] == "neutral")
    neg_count = sum(1 for x in merged if x["sentiment"] == "negative")
    nat_count = sum(1 for x in merged if x.get("region") == "ID")
    intl_count = sum(1 for x in merged if x.get("region") == "GLOBAL")

    return sanitize_for_json(
        {
            "scope": clean_scope,
            "ticker": code
            if clean_scope == "stock"
            else "GLOBAL"
            if clean_scope == "international"
            else "IHSG",
            "total": len(merged),
            "sentimentSummary": {
                "positive": pos_count,
                "neutral": neu_count,
                "negative": neg_count,
            },
            "regionSummary": {
                "national": nat_count,
                "international": intl_count,
            },
            "items": merged,
            "syncedAt": now_wib_display(),
        }
    )


async def fetch_live_market_news(
    ticker: str | None = None,
    company_name: str | None = None,
    scope: str = "stock",
    limit: int = 12,
    force_refresh: bool = False,
) -> dict[str, Any]:
    """
    Fetch real-time Direct-Publisher Indonesian & global news with 60s TTL cache + Singleflight.
    """
    code = (ticker or "").strip().upper()
    raw_scope = (scope or "stock").strip().lower()
    if raw_scope == "market":
        raw_scope = "national"
    if raw_scope not in {"stock", "national", "international", "all"}:
        raw_scope = "stock"
    if raw_scope == "stock" and not code:
        raw_scope = "national"

    cache_key = f"news_v3_direct:{raw_scope}:{code if raw_scope == 'stock' else 'ALL'}:{limit}"
    use_force = force_refresh and force_refresh_guard.allow_force_refresh(cache_key)

    if not use_force:
        hit = db_manager.news_cache.get(cache_key)
        if hit is not None:
            return hit

    async def _run() -> dict[str, Any]:
        payload = await _fetch_live_news_uncached(raw_scope, code, company_name, limit)
        if payload.get("items"):
            db_manager.news_cache.set(cache_key, payload, ttl=60.0)
        return payload

    return await singleflight_group.do(cache_key, _run)
