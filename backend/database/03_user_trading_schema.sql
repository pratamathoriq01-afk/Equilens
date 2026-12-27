-- ============================================================================
-- EquiLens v5 — Per-User Cloud Persistence, Google Auth Profile & Classroom Orderbook
-- Strictly adheres to Supabase RLS & Security Best Practices:
--   - RLS enabled on EVERY table in `public`
--   - Uses `TO authenticated` (never deprecated `auth.role()`)
--   - Ownership predicate `(select auth.uid()) = user_id` on SELECT/INSERT/UPDATE/DELETE
--   - UPDATE policies include BOTH `USING` and `WITH CHECK`
--   - Zero PII exposure on public classroom orderbook / trade tape (column-level grants)
-- ============================================================================

-- 1. USER PROFILES (Synced from Google OAuth metadata on first sign-in)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'Trader EquiLens',
    trader_alias TEXT NOT NULL DEFAULT 'TRD-0000',
    avatar_url TEXT,
    preferred_locale TEXT NOT NULL DEFAULT 'id',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.user_profiles;
CREATE POLICY "profiles_select_own" ON public.user_profiles
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.user_profiles;
CREATE POLICY "profiles_insert_own" ON public.user_profiles
    FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.user_profiles;
CREATE POLICY "profiles_update_own" ON public.user_profiles
    FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- 2. DEMO PAPER TRADING ACCOUNTS (1 account per authenticated user)
CREATE TABLE IF NOT EXISTS public.demo_accounts (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    initial_balance NUMERIC NOT NULL DEFAULT 100000000,
    cash_balance NUMERIC NOT NULL DEFAULT 100000000,
    fee_enabled BOOLEAN NOT NULL DEFAULT true,
    student_name TEXT NOT NULL DEFAULT '',
    positions JSONB NOT NULL DEFAULT '{}'::jsonb,
    pending_orders JSONB NOT NULL DEFAULT '[]'::jsonb,
    trade_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    equity_curve JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.demo_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "demo_accounts_select_own" ON public.demo_accounts;
CREATE POLICY "demo_accounts_select_own" ON public.demo_accounts
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "demo_accounts_insert_own" ON public.demo_accounts;
CREATE POLICY "demo_accounts_insert_own" ON public.demo_accounts
    FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "demo_accounts_update_own" ON public.demo_accounts;
CREATE POLICY "demo_accounts_update_own" ON public.demo_accounts
    FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "demo_accounts_delete_own" ON public.demo_accounts;
CREATE POLICY "demo_accounts_delete_own" ON public.demo_accounts
    FOR DELETE TO authenticated
    USING ((select auth.uid()) = user_id);

-- 3. USER WORKSPACE STATE (Watchlist, Journal, Price Alerts, Indicator Templates, Drawings)
CREATE TABLE IF NOT EXISTS public.user_workspace_state (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    watchlist_tickers JSONB NOT NULL DEFAULT '["BBCA","BMRI","ADRO","ICBP","TLKM"]'::jsonb,
    journal_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
    price_alerts JSONB NOT NULL DEFAULT '[]'::jsonb,
    indicator_prefs JSONB NOT NULL DEFAULT '{}'::jsonb,
    chart_drawings JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_workspace_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workspace_select_own" ON public.user_workspace_state;
CREATE POLICY "workspace_select_own" ON public.user_workspace_state
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "workspace_insert_own" ON public.user_workspace_state;
CREATE POLICY "workspace_insert_own" ON public.user_workspace_state
    FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "workspace_update_own" ON public.user_workspace_state;
CREATE POLICY "workspace_update_own" ON public.user_workspace_state
    FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- 4. SANITIZED CLASSROOM & COMMUNITY ORDERBOOK (Zero PII — Only Masked Trader Alias)
CREATE TABLE IF NOT EXISTS public.community_orderbook (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    trader_alias TEXT NOT NULL,
    ticker TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('BUY', 'SELL')),
    lots INTEGER NOT NULL CHECK (lots > 0),
    limit_price NUMERIC NOT NULL CHECK (limit_price > 0),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'MATCHED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_orderbook_ticker_status
    ON public.community_orderbook (ticker, status, created_at DESC);

ALTER TABLE public.community_orderbook ENABLE ROW LEVEL SECURITY;

-- Public read only for OPEN queue entries; column-level GRANT hides `user_id` from anon/public queries
REVOKE ALL ON public.community_orderbook FROM anon, authenticated;
GRANT SELECT (id, trader_alias, ticker, side, lots, limit_price, status, created_at)
    ON public.community_orderbook TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.community_orderbook TO authenticated;

DROP POLICY IF EXISTS "community_ob_read_open" ON public.community_orderbook;
CREATE POLICY "community_ob_read_open" ON public.community_orderbook
    FOR SELECT TO anon, authenticated
    USING (status = 'OPEN' OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "community_ob_insert_own" ON public.community_orderbook;
CREATE POLICY "community_ob_insert_own" ON public.community_orderbook
    FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "community_ob_update_own" ON public.community_orderbook;
CREATE POLICY "community_ob_update_own" ON public.community_orderbook
    FOR UPDATE TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "community_ob_delete_own" ON public.community_orderbook;
CREATE POLICY "community_ob_delete_own" ON public.community_orderbook
    FOR DELETE TO authenticated
    USING ((select auth.uid()) = user_id);

-- 5. SANITIZED CLASSROOM & COMMUNITY RUNNING TRADE TAPE (Zero PII)
CREATE TABLE IF NOT EXISTS public.community_trade_tape (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    trader_alias TEXT NOT NULL,
    ticker TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('BUY', 'SELL')),
    order_type TEXT NOT NULL DEFAULT 'MARKET',
    lots INTEGER NOT NULL CHECK (lots > 0),
    price NUMERIC NOT NULL CHECK (price > 0),
    executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_trade_tape_ticker_time
    ON public.community_trade_tape (ticker, executed_at DESC);

ALTER TABLE public.community_trade_tape ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.community_trade_tape FROM anon, authenticated;
GRANT SELECT (id, trader_alias, ticker, side, order_type, lots, price, executed_at)
    ON public.community_trade_tape TO anon, authenticated;
GRANT INSERT, DELETE ON public.community_trade_tape TO authenticated;

DROP POLICY IF EXISTS "community_tape_read_all" ON public.community_trade_tape;
CREATE POLICY "community_tape_read_all" ON public.community_trade_tape
    FOR SELECT TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "community_tape_insert_own" ON public.community_trade_tape;
CREATE POLICY "community_tape_insert_own" ON public.community_trade_tape
    FOR INSERT TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "community_tape_delete_own" ON public.community_trade_tape;
CREATE POLICY "community_tape_delete_own" ON public.community_trade_tape
    FOR DELETE TO authenticated
    USING ((select auth.uid()) = user_id);

-- Explicit Data API grants for private tables
GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.demo_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_workspace_state TO authenticated;
