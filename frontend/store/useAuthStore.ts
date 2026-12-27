import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import {
  getBrowserSupabaseSafe,
  upsertUserProfile,
} from "@/lib/supabase/userSync";

interface AuthState {
  user: User | null;
  displayName: string;
  traderAlias: string;
  avatarUrl: string | null;
  email: string | null;
  loading: boolean;
  hydrated: boolean;
  authNotice: string | null;
  loginModalOpen: boolean;

  hydrateAuth: () => Promise<void>;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleOAuthRedirect: () => Promise<void>;
  signInWithGoogleIdToken: (idToken: string, rawNonce: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  setAuthNotice: (notice: string | null) => void;
  clearAuthNotice: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  displayName: "",
  traderAlias: "GUEST",
  avatarUrl: null,
  email: null,
  loading: false,
  hydrated: false,
  authNotice: null,
  loginModalOpen: false,

  hydrateAuth: async () => {
    if (typeof window === "undefined" || get().hydrated) return;
    const sb = getBrowserSupabaseSafe();
    if (!sb) {
      set({ hydrated: true, loading: false });
      return;
    }

    set({ loading: true });
    try {
      const { data } = await sb.auth.getUser();
      const user = data?.user ?? null;
      if (user) {
        const profile = await upsertUserProfile(user);
        set({
          user,
          displayName: profile.displayName,
          traderAlias: profile.traderAlias,
          avatarUrl: profile.avatarUrl,
          email: user.email ?? null,
          loading: false,
          hydrated: true,
        });
      } else {
        set({ user: null, loading: false, hydrated: true });
      }

      sb.auth.onAuthStateChange((_event, session) => {
        const nextUser = session?.user ?? null;
        if (nextUser) {
          void upsertUserProfile(nextUser).then((profile) => {
            set({
              user: nextUser,
              displayName: profile.displayName,
              traderAlias: profile.traderAlias,
              avatarUrl: profile.avatarUrl,
              email: nextUser.email ?? null,
              authNotice: null,
              loginModalOpen: false,
              loading: false,
            });
          });
        } else {
          set({
            user: null,
            displayName: "",
            traderAlias: "GUEST",
            avatarUrl: null,
            email: null,
          });
        }
      });
    } catch {
      set({ user: null, loading: false, hydrated: true });
    }
  },

  openLoginModal: () => set({ loginModalOpen: true, authNotice: null }),
  closeLoginModal: () => set({ loginModalOpen: false }),

  /**
   * Default entry point: opens clean branded Google Sign-In modal (GIS signInWithIdToken,
   * zero supabase.co screen) when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set; otherwise runs OAuth redirect.
   */
  signInWithGoogle: async () => {
    const googleClientId = (
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""
    ).trim();
    if (googleClientId) {
      set({ loginModalOpen: true, authNotice: null });
      return;
    }
    await get().signInWithGoogleOAuthRedirect();
  },

  signInWithGoogleIdToken: async (idToken: string, rawNonce: string) => {
    const sb = getBrowserSupabaseSafe();
    if (!sb) {
      set({
        authNotice: "Supabase Auth is not configured in frontend/.env.local.",
      });
      return false;
    }

    set({ loading: true, authNotice: null });
    try {
      const { data, error } = await sb.auth.signInWithIdToken({
        provider: "google",
        token: idToken,
        nonce: rawNonce,
      });

      if (error) {
        set({
          loading: false,
          authNotice: `Google Sign-In error: ${error.message}`,
        });
        return false;
      }

      const signedUser = data?.user ?? null;
      if (signedUser) {
        const profile = await upsertUserProfile(signedUser);
        set({
          user: signedUser,
          displayName: profile.displayName,
          traderAlias: profile.traderAlias,
          avatarUrl: profile.avatarUrl,
          email: signedUser.email ?? null,
          loading: false,
          loginModalOpen: false,
          authNotice: null,
        });
        return true;
      }

      set({ loading: false });
      return false;
    } catch (err) {
      set({
        loading: false,
        authNotice:
          err instanceof Error
            ? `Google Sign-In failed: ${err.message}`
            : "Google Sign-In failed.",
      });
      return false;
    }
  },

  signInWithGoogleOAuthRedirect: async () => {
    const sb = getBrowserSupabaseSafe();
    const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
      .trim()
      .replace(/\/+$/, "");
    const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "").trim();

    if (!sb || !url || !key) {
      set({
        authNotice:
          "Supabase Auth is not configured in frontend/.env.local. Demo data stays safely persisted locally.",
      });
      return;
    }

    set({ loading: true, authNotice: null });

    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`${url}/auth/v1/settings`, {
        headers: { apikey: key },
        signal: ctrl.signal,
      });
      window.clearTimeout(timer);

      if (!res.ok) {
        set({
          loading: false,
          authNotice: `Supabase Auth returned HTTP ${res.status}. Ensure project is active.`,
        });
        return;
      }

      const settings = (await res.json()) as {
        external?: { google?: boolean };
      };
      if (!settings?.external?.google) {
        set({
          loading: false,
          authNotice:
            "Google OAuth Provider is disabled in Supabase Dashboard (Authentication → Providers → Google).",
        });
        return;
      }
    } catch {
      set({
        loading: false,
        authNotice:
          "Supabase project unreachable (likely Paused on Free Tier). Open supabase.com/dashboard and click Restore Project.",
      });
      return;
    }

    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        set({
          loading: false,
          authNotice: `OAuth failed: ${error.message}`,
        });
      }
    } catch (err) {
      set({
        loading: false,
        authNotice:
          err instanceof Error
            ? `Failed to connect to Supabase Auth (${err.message}).`
            : "Failed to open Google Sign-In.",
      });
    }
  },

  signOut: async () => {
    const sb = getBrowserSupabaseSafe();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch {
        // ignore network error on local signout
      }
    }
    set({
      user: null,
      displayName: "",
      traderAlias: "GUEST",
      avatarUrl: null,
      email: null,
    });
  },

  setAuthNotice: (notice) => set({ authNotice: notice }),
  clearAuthNotice: () => set({ authNotice: null }),
}));
