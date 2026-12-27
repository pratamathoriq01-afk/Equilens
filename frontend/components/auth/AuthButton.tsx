"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Cloud, Loader2, LogOut, ShieldCheck, Wallet, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useT } from "@/lib/i18n";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
            nonce?: string;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

async function generateNoncePair(): Promise<{
  rawNonce: string;
  hashedNonce: string;
}> {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    ""
  );
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  return { rawNonce, hashedNonce };
}

function loadGisScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      window.setTimeout(() => resolve(Boolean(window.google?.accounts?.id)), 2500);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function GoogleLoginModal() {
  const { ui } = useT();
  const loginModalOpen = useAuthStore((s) => s.loginModalOpen);
  const closeLoginModal = useAuthStore((s) => s.closeLoginModal);
  const loading = useAuthStore((s) => s.loading);
  const authNotice = useAuthStore((s) => s.authNotice);
  const signInWithGoogleIdToken = useAuthStore(
    (s) => s.signInWithGoogleIdToken
  );
  const signInWithGoogleOAuthRedirect = useAuthStore(
    (s) => s.signInWithGoogleOAuthRedirect
  );

  const btnContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [gisState, setGisState] = React.useState<"loading" | "ready" | "error">(
    "loading"
  );

  React.useEffect(() => {
    if (!loginModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoginModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loginModalOpen, closeLoginModal]);

  React.useEffect(() => {
    if (!loginModalOpen) return;
    const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
    let cancelled = false;

    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (!clientId) {
        setGisState("error");
        return;
      }
      setGisState("loading");
      const loaded = await loadGisScript();
      if (cancelled || !loaded || !window.google?.accounts?.id) {
        if (!cancelled) setGisState("error");
        return;
      }

      try {
        const { rawNonce, hashedNonce } = await generateNoncePair();
        if (cancelled) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce: hashedNonce,
          use_fedcm_for_prompt: false,
          callback: (resp) => {
            if (resp?.credential) {
              void signInWithGoogleIdToken(resp.credential, rawNonce);
            }
          },
        });

        const container = btnContainerRef.current;
        if (container) {
          container.innerHTML = "";
          const isDark = document.documentElement.classList.contains("dark");
          window.google.accounts.id.renderButton(container, {
            type: "standard",
            theme: isDark ? "filled_black" : "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            width: 300,
          });
          setGisState("ready");
        }
      } catch {
        if (!cancelled) setGisState("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loginModalOpen, signInWithGoogleIdToken]);

  if (!loginModalOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.auth.popupTitle}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        onClick={closeLoginModal}
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
      />
      <div className="luxury-panel relative z-10 w-full max-w-sm rounded-2xl p-6">
        <button
          type="button"
          onClick={closeLoginModal}
          aria-label={ui.common.close}
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <BrandLogo size="sm" />
        <h2 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
          {ui.auth.popupTitle}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          {ui.auth.popupSubtitle}
        </p>

        <div className="mt-5 flex min-h-[48px] flex-col items-center justify-center">
          {gisState === "loading" && (
            <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{ui.common.loading}</span>
            </div>
          )}
          <div
            ref={btnContainerRef}
            className="flex w-full justify-center"
          />
          {loading && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-positive">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{ui.common.loading}</span>
            </div>
          )}
        </div>

        {authNotice && (
          <div className="mt-4 rounded-xl border border-caution-border bg-caution-soft/60 px-3 py-2 text-[11px] leading-relaxed text-ink">
            {authNotice}
          </div>
        )}

        <div className="mt-5 border-t border-border-subtle pt-4 text-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => void signInWithGoogleOAuthRedirect()}
            className="text-[11px] font-medium text-ink-muted transition-colors hover:text-ink hover:underline disabled:opacity-50"
          >
            {ui.auth.fallbackOAuth}
          </button>
          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-ink-muted">
            <ShieldCheck className="h-3 w-3 text-positive" />
            <span>{ui.auth.encryptedBadge}</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function AuthButton() {
  const { ui } = useT();
  const user = useAuthStore((s) => s.user);
  const displayName = useAuthStore((s) => s.displayName);
  const traderAlias = useAuthStore((s) => s.traderAlias);
  const avatarUrl = useAuthStore((s) => s.avatarUrl);
  const email = useAuthStore((s) => s.email);
  const loading = useAuthStore((s) => s.loading);
  const authNotice = useAuthStore((s) => s.authNotice);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signOut = useAuthStore((s) => s.signOut);
  const clearAuthNotice = useAuthStore((s) => s.clearAuthNotice);

  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  if (!user) {
    return (
      <>
        <div className="relative">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={loading}
            title={ui.auth.signInGoogle}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-elevated/80 px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-elevated disabled:opacity-60"
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span className="hidden sm:inline">{ui.auth.signInShort}</span>
          </button>

          {authNotice && (
            <div className="luxury-panel absolute right-0 z-50 mt-2 w-72 rounded-xl border-caution-border p-3 text-[11px] text-ink">
              <p className="leading-relaxed text-ink-secondary">{authNotice}</p>
              <button
                type="button"
                onClick={clearAuthNotice}
                className="mt-2 font-semibold text-info hover:underline"
              >
                OK
              </button>
            </div>
          )}
        </div>
        <GoogleLoginModal />
      </>
    );
  }

  const initials = (displayName || "U").slice(0, 2).toUpperCase();

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label={displayName}
          className="inline-flex h-8 items-center gap-2 rounded-full border border-border-strong bg-elevated/80 pr-2.5 pl-1 text-xs font-semibold text-ink transition-colors hover:border-accent/60"
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-6 w-6 rounded-full object-cover"
            />
          ) : (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-cta font-mono text-[10px] font-bold text-cta-fg">
              {initials}
            </span>
          )}
          <span className="hidden max-w-[88px] truncate md:inline">
            {displayName}
          </span>
        </button>

        {menuOpen && (
          <div className="luxury-panel absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl p-2">
            <div className="border-b border-border-subtle px-2.5 py-2">
              <div className="truncate text-xs font-bold text-ink">
                {displayName}
              </div>
              {email && (
                <div className="truncate font-mono text-[10px] text-ink-muted">
                  {email}
                </div>
              )}
              <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-positive">
                <Cloud className="h-3 w-3" />
                <span>
                  {ui.auth.cloudSyncActive} • {traderAlias}
                </span>
              </div>
            </div>

            <div className="mt-1 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("demo");
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink hover:bg-elevated"
              >
                <Wallet className="h-3.5 w-3.5 text-positive" />
                <span>{ui.auth.demoCloudAccount}</span>
              </button>

              <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] text-ink-muted">
                <ShieldCheck className="h-3 w-3 text-positive" />
                <span>{ui.auth.encryptedBadge}</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void signOut();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-negative hover:bg-negative-soft/60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{ui.auth.signOut}</span>
              </button>
            </div>
          </div>
        )}
      </div>
      <GoogleLoginModal />
    </>
  );
}
