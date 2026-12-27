import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;

export function getBrowserSupabaseSafe(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    cachedClient = createBrowserClient(url, key);
    return cachedClient;
  } catch {
    return null;
  }
}

export function buildTraderAlias(user: User): string {
  const rawName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Trader";
  const prefix = rawName
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase()
    .padEnd(3, "X");
  const suffix = user.id.replace(/-/g, "").slice(0, 4).toUpperCase();
  return `${prefix}-${suffix}`;
}

export interface CommunityOrderRow {
  id: string;
  trader_alias: string;
  ticker: string;
  side: "BUY" | "SELL";
  lots: number;
  limit_price: number;
  status: string;
  created_at: string;
}

export interface CommunityTradeRow {
  id: string;
  trader_alias: string;
  ticker: string;
  side: "BUY" | "SELL";
  order_type: string;
  lots: number;
  price: number;
  executed_at: string;
}

export async function upsertUserProfile(user: User): Promise<{
  displayName: string;
  traderAlias: string;
  avatarUrl: string | null;
}> {
  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Trader EquiLens";
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined) ||
    null;
  const traderAlias = buildTraderAlias(user);

  const sb = getBrowserSupabaseSafe();
  if (!sb) return { displayName, traderAlias, avatarUrl };

  try {
    await sb.from("user_profiles").upsert(
      {
        user_id: user.id,
        display_name: displayName,
        trader_alias: traderAlias,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  } catch {
    // Graceful fallback if table not migrated yet or Supabase paused
  }

  return { displayName, traderAlias, avatarUrl };
}

export async function loadDemoAccountFromCloud(
  userId: string
): Promise<Record<string, unknown> | null> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from("demo_accounts")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function saveDemoAccountToCloud(
  userId: string,
  payload: {
    initialBalance: number;
    cashBalance: number;
    feeEnabled: boolean;
    studentName: string;
    positions: Record<string, unknown>;
    pendingOrders: unknown[];
    tradeHistory: unknown[];
    equityCurve: unknown[];
  }
): Promise<boolean> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return false;
  try {
    const { error } = await sb.from("demo_accounts").upsert(
      {
        user_id: userId,
        initial_balance: payload.initialBalance,
        cash_balance: payload.cashBalance,
        fee_enabled: payload.feeEnabled,
        student_name: payload.studentName,
        positions: payload.positions,
        pending_orders: payload.pendingOrders,
        trade_history: payload.tradeHistory,
        equity_curve: payload.equityCurve,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function publishCommunityOrder(
  userId: string,
  traderAlias: string,
  order: {
    id: string;
    ticker: string;
    side: "BUY" | "SELL";
    lots: number;
    limitPrice: number;
  }
): Promise<void> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return;
  try {
    await sb.from("community_orderbook").upsert(
      {
        id: order.id,
        user_id: userId,
        trader_alias: traderAlias,
        ticker: order.ticker,
        side: order.side,
        lots: order.lots,
        limit_price: order.limitPrice,
        status: "OPEN",
      },
      { onConflict: "id" }
    );
  } catch {
    // ignore offline/paused cloud
  }
}

export async function updateCommunityOrderStatus(
  orderId: string,
  status: "MATCHED" | "CANCELLED"
): Promise<void> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return;
  try {
    await sb
      .from("community_orderbook")
      .update({ status })
      .eq("id", orderId);
  } catch {
    // ignore offline/paused cloud
  }
}

export async function publishCommunityTrade(
  userId: string,
  traderAlias: string,
  trade: {
    id: string;
    ticker: string;
    side: "BUY" | "SELL";
    orderType: string;
    lots: number;
    price: number;
  }
): Promise<void> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return;
  try {
    await sb.from("community_trade_tape").upsert(
      {
        id: trade.id,
        user_id: userId,
        trader_alias: traderAlias,
        ticker: trade.ticker,
        side: trade.side,
        order_type: trade.orderType,
        lots: trade.lots,
        price: trade.price,
      },
      { onConflict: "id" }
    );
  } catch {
    // ignore offline/paused cloud
  }
}

export async function fetchCommunityOrderbookAndTape(ticker: string): Promise<{
  orders: CommunityOrderRow[];
  trades: CommunityTradeRow[];
  cloudAvailable: boolean;
}> {
  const sb = getBrowserSupabaseSafe();
  if (!sb) return { orders: [], trades: [], cloudAvailable: false };
  const code = ticker.trim().toUpperCase();
  try {
    const [obRes, tpRes] = await Promise.all([
      sb
        .from("community_orderbook")
        .select("id,trader_alias,ticker,side,lots,limit_price,status,created_at")
        .eq("ticker", code)
        .eq("status", "OPEN")
        .order("created_at", { ascending: false })
        .limit(40),
      sb
        .from("community_trade_tape")
        .select("id,trader_alias,ticker,side,order_type,lots,price,executed_at")
        .eq("ticker", code)
        .order("executed_at", { ascending: false })
        .limit(30),
    ]);

    if (obRes.error && tpRes.error) {
      return { orders: [], trades: [], cloudAvailable: false };
    }
    return {
      orders: (obRes.data as CommunityOrderRow[] | null) ?? [],
      trades: (tpRes.data as CommunityTradeRow[] | null) ?? [],
      cloudAvailable: true,
    };
  } catch {
    return { orders: [], trades: [], cloudAvailable: false };
  }
}
