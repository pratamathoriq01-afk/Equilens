"""
Production Security & NAT-Friendly Rate-Limiting Middleware for EquiLens FastAPI.

Designed specifically to protect public deployments AND classroom usage where 50-100
students may share a single university Wi-Fi public IP (NAT):
  - Standard cacheable GET endpoints: 300 req/min per IP (campus-NAT safe)
  - `force_refresh=true` requests: 25 req/min per IP
  - Concurrent SSE streams: max 60 per IP
  - OWASP HTTP Security Headers on every API response
"""

from __future__ import annotations

import collections
import os
import time
from typing import Deque

from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


def _extract_client_ip(request: Request) -> str:
    xff = request.headers.get("x-forwarded-for")
    if xff:
        first = xff.split(",")[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class RateLimitAndSecurityMiddleware(BaseHTTPMiddleware):
    def __init__(self, app) -> None:
        super().__init__(app)
        self.general_limit = int(os.getenv("RATE_LIMIT_PER_MIN", "300"))
        self.refresh_limit = int(os.getenv("REFRESH_LIMIT_PER_MIN", "25"))
        self.max_sse_per_ip = int(os.getenv("MAX_SSE_PER_IP", "60"))
        self._general_hits: dict[str, Deque[float]] = {}
        self._refresh_hits: dict[str, Deque[float]] = {}
        self._active_sse: dict[str, int] = {}

    def _check_bucket(
        self, store: dict[str, Deque[float]], ip: str, limit: int, window_sec: float = 60.0
    ) -> tuple[bool, int]:
        now = time.monotonic()
        dq = store.get(ip)
        if dq is None:
            dq = collections.deque()
            store[ip] = dq
        cutoff = now - window_sec
        while dq and dq[0] < cutoff:
            dq.popleft()
        if len(dq) >= limit:
            retry_after = max(1, int(window_sec - (now - dq[0])))
            return False, retry_after
        dq.append(now)

        # Occasional lightweight cleanup to cap memory
        if len(store) > 2000:
            stale_ips = [k for k, v in store.items() if not v or v[-1] < cutoff]
            for k in stale_ips[:500]:
                store.pop(k, None)
        return True, 0

    def _attach_security_headers(self, response: Response) -> Response:
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
        return response

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        ip = _extract_client_ip(request)

        # Allow lightweight health & CORS preflight without burning budget
        if request.method == "OPTIONS" or path in {"/", "/api/health"}:
            resp = await call_next(request)
            return self._attach_security_headers(resp)

        # Check concurrent SSE cap
        is_sse = path.startswith("/api/stream/")
        if is_sse:
            current = self._active_sse.get(ip, 0)
            if current >= self.max_sse_per_ip:
                return self._attach_security_headers(
                    JSONResponse(
                        status_code=429,
                        content={
                            "detail": "Terlalu banyak koneksi live stream aktif dari jaringan ini."
                        },
                        headers={"Retry-After": "10"},
                    )
                )
            self._active_sse[ip] = current + 1
            try:
                resp = await call_next(request)
                return self._attach_security_headers(resp)
            finally:
                rem = self._active_sse.get(ip, 1) - 1
                if rem <= 0:
                    self._active_sse.pop(ip, None)
                else:
                    self._active_sse[ip] = rem

        # Rate-limit force_refresh separately
        is_force_refresh = request.query_params.get("force_refresh", "").lower() in {
            "true",
            "1",
        }
        if is_force_refresh:
            ok_ref, retry_ref = self._check_bucket(
                self._refresh_hits, ip, self.refresh_limit
            )
            if not ok_ref:
                return self._attach_security_headers(
                    JSONResponse(
                        status_code=429,
                        content={
                            "detail": "Batas penyegaran paksa tercapai. Tunggu beberapa detik sebelum refresh ulang."
                        },
                        headers={"Retry-After": str(retry_ref)},
                    )
                )

        ok, retry = self._check_bucket(self._general_hits, ip, self.general_limit)
        if not ok:
            return self._attach_security_headers(
                JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Terlalu banyak permintaan dalam 1 menit. Silakan coba lagi sebentar."
                    },
                    headers={"Retry-After": str(retry)},
                )
            )

        resp = await call_next(request)
        return self._attach_security_headers(resp)
