"""
Classroom & Public-Scale Concurrency Layer:
  1. SingleflightGroup — Coalesces identical concurrent async requests so 100 students
     clicking BBCA at the same second trigger only 1 upstream scrape.
  2. SharedQuoteHub — Shared live TradingView quote cache (~3.5s TTL) so 500 concurrent
     SSE tabs share a single batch poll instead of hammering TradingView (zero HTTP 429).
  3. ForceRefreshGuard — Global per-key cooldown (15s) preventing refresh-spam DoS.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any, Awaitable, Callable, TypeVar

from scrapers.tradingview_scraper import fetch_batch_tv_quotes

T = TypeVar("T")


class SingleflightGroup:
    """Deduplicates concurrent in-flight coroutines sharing the same key."""

    def __init__(self) -> None:
        self._inflight: dict[str, asyncio.Future[Any]] = {}

    async def do(self, key: str, fn: Callable[[], Awaitable[T]]) -> T:
        existing = self._inflight.get(key)
        if existing is not None:
            return await asyncio.shield(existing)

        loop = asyncio.get_running_loop()
        fut: asyncio.Future[Any] = loop.create_future()
        self._inflight[key] = fut
        try:
            result = await fn()
            if not fut.done():
                fut.set_result(result)
            return result
        except Exception as exc:
            if not fut.done():
                fut.set_exception(exc)
            raise
        finally:
            self._inflight.pop(key, None)


class ForceRefreshGuard:
    """Prevents abuse of `force_refresh=true` with a global per-key cooldown."""

    def __init__(self, cooldown_sec: float = 15.0) -> None:
        self.cooldown_sec = cooldown_sec
        self._last_refresh: dict[str, float] = {}

    def allow_force_refresh(self, key: str) -> bool:
        now = time.monotonic()
        last = self._last_refresh.get(key, 0.0)
        if now - last < self.cooldown_sec:
            return False
        self._last_refresh[key] = now
        # Prevent unbounded memory growth
        if len(self._last_refresh) > 1000:
            cutoff = now - (self.cooldown_sec * 4)
            self._last_refresh = {
                k: v for k, v in self._last_refresh.items() if v >= cutoff
            }
        return True


class SharedQuoteHub:
    """
    Shared live quote cache + batch coalescer for all SSE streams.
    Even with 500 open classroom tabs, upstream TradingView calls stay <= 1 per ~3.5s
    for any overlapping ticker set.
    """

    def __init__(self, fresh_ttl_sec: float = 3.5) -> None:
        self.fresh_ttl_sec = fresh_ttl_sec
        self._cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._fetch_lock = asyncio.Lock()
        self.upstream_fetch_count = 0
        self.cache_hit_count = 0

    async def get_quotes(self, tickers: list[str]) -> dict[str, dict[str, Any]]:
        clean = [t.strip().upper() for t in tickers if t.strip()]
        if not clean:
            return {}

        now = time.monotonic()
        result: dict[str, dict[str, Any]] = {}
        missing: list[str] = []

        for code in clean:
            entry = self._cache.get(code)
            if entry is not None and (now - entry[0]) < self.fresh_ttl_sec:
                result[code] = entry[1]
            else:
                missing.append(code)

        if not missing:
            self.cache_hit_count += 1
            return result

        async with self._fetch_lock:
            now2 = time.monotonic()
            still_missing: list[str] = []
            for code in missing:
                entry = self._cache.get(code)
                if entry is not None and (now2 - entry[0]) < self.fresh_ttl_sec:
                    result[code] = entry[1]
                else:
                    still_missing.append(code)

            if still_missing:
                self.upstream_fetch_count += 1
                fetched = await fetch_batch_tv_quotes(still_missing)
                stamp = time.monotonic()
                for code in still_missing:
                    row = fetched.get(code)
                    if row:
                        self._cache[code] = (stamp, row)
                        result[code] = row
            else:
                self.cache_hit_count += 1

        return result


singleflight_group = SingleflightGroup()
force_refresh_guard = ForceRefreshGuard(cooldown_sec=15.0)
shared_quote_hub = SharedQuoteHub(fresh_ttl_sec=3.5)
