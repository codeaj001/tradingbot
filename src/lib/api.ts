import { useEffect, useRef, useState } from "react";
import { demoApiFetch, subscribeDemoQuotes } from "./demo-backend";

export interface MarketQuote {
  symbol: string;
  name: string;
  assetClass: "crypto" | "forex" | "commodities" | "indices";
  price: number;
  bid: number;
  ask: number;
  changePct24h: number;
  high24h: number;
  low24h: number;
  decimals: number;
  spreadBps: number;
  source: "binance" | "coinbase" | "yahoo" | "twelvedata" | "simulated";
  updatedAt: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TradeIdea {
  id: string;
  source: "scan" | "multi_timeframe" | "newsiq" | "pulse";
  symbol: string;
  timeframe: string;
  direction: "BUY" | "SELL";
  entry_price: number;
  stop_loss: number;
  take_profit: number;
  win_probability: number;
  risk_reward: number;
  rationale: string;
  status: "active" | "won" | "lost" | "expired";
  resolved_price?: number | null;
  created_at: string;
  aiPowered?: boolean;
  alignment?: string;
  breakdown?: Array<{
    timeframe: string;
    trend: string;
    rsi14: number;
    score: number;
    ema9: number;
    ema21: number;
  }>;
  indicators?: {
    ema9: number;
    ema21: number;
    ema50: number;
    rsi14: number;
    macdHistogram: number;
    atr14: number;
    support: number;
    resistance: number;
    trend: string;
  };
}

export interface PaperAccount {
  user_id?: string;
  balance: number;
  initial_balance: number;
  realized_pnl: number;
  total_fees: number;
  wins: number;
  losses: number;
  reset_count?: number;
}

export interface PaperTrade {
  id: string;
  idea_id: string | null;
  source: "manual" | "scalping_bot";
  mode: "practice" | "live";
  symbol: string;
  direction: "BUY" | "SELL";
  size_usd: number;
  quantity: number;
  entry_price: number;
  stop_loss: number;
  take_profit: number;
  exit_price: number | null;
  current_price?: number;
  spread_fee: number;
  realized_pnl: number | null;
  unrealized_pnl?: number | null;
  status: "open" | "closed";
  close_reason: string | null;
  opened_at: string;
  closed_at: string | null;
  broker_provider?: string;
  broker_env?: string;
  external_order_id?: string | null;
}

export interface CopilotNewsItem {
  id: string;
  title: string;
  currency: string;
  impact: string;
  scheduled_at: string;
  forecast: string;
  previous: string;
  countdown: string;
}

export interface CopilotProposedTrade {
  id: string;
  source: "scan";
  symbol: string;
  timeframe: string;
  direction: "BUY" | "SELL";
  entry_price: number;
  stop_loss: number;
  take_profit: number;
  win_probability: number;
  risk_reward: number;
  rationale: string;
  aiPowered?: boolean;
}

export interface CopilotResponse {
  aiPowered: boolean;
  reply: string;
  news: CopilotNewsItem[];
  proposedTrade: CopilotProposedTrade | null;
  executionStatus: "none" | "ready_to_adjust" | "executed" | "blocked";
  executionError: string | null;
  executedTrade: PaperTrade | null;
  executionMode: "practice" | "live";
}

export interface BotConfig {
  mode: "manual" | "auto";
  enabled: boolean;
  risk_per_trade_pct: number;
  daily_loss_limit: number;
  allowed_markets: string[];
  max_open_positions: number;
  strategy?: "conservative" | "balanced" | "aggressive";
  trailing_stop?: boolean;
  updated_at?: string;
}

export interface AlertItem {
  id: string;
  category: "pulse" | "news" | "trade" | "risk";
  title: string;
  body: string;
  symbol: string | null;
  is_read: number;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role?: "user" | "admin";
  status?: "active" | "suspended";
  email_verified?: boolean;
}

export interface LiveAccountSummary {
  totalBalance: number;
  activeBrokers: number;
  currency: string;
  lastVerifiedAt: string | null;
}

const TOKEN_KEY = "myk_trading_jwt";
const DEMO_MODE_KEY = "myk_sandbox_mode";

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) || "")
  .trim()
  .replace(/\/+$/, "");

let demoModeActive =
  !API_BASE &&
  typeof window !== "undefined" &&
  window.sessionStorage.getItem(DEMO_MODE_KEY) === "1";

const demoListeners = new Set<() => void>();

export function isDemoMode(): boolean {
  return demoModeActive;
}

function enableDemoMode(): void {
  if (demoModeActive) return;
  demoModeActive = true;
  try {
    window.sessionStorage.setItem(DEMO_MODE_KEY, "1");
  } catch {
    // ignore
  }
  for (const fn of demoListeners) fn();
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return API_BASE ? `${API_BASE}${path.startsWith("/") ? path : `/${path}`}` : path;
}

function wsUrl(path: string): string {
  if (API_BASE) {
    const parsed = new URL(API_BASE);
    const proto = parsed.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${parsed.host}${path}`;
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${path}`;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (demoModeActive) {
    return demoApiFetch<T>(path, options);
  }

  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(apiUrl(path), { ...options, headers });
  } catch (err) {
    // Network error when no remote API_BASE is configured (static preview)
    if (!API_BASE) {
      enableDemoMode();
      return demoApiFetch<T>(path, options);
    }
    throw err;
  }

  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  // On Vercel / static SPA hosts without a backend, /api/* rewrites to text/html (index.html)
  if (!API_BASE && !contentType.includes("application/json")) {
    enableDemoMode();
    return demoApiFetch<T>(path, options);
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401) {
      setStoredToken(null);
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function useMarketStream(enabled: boolean) {
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [connected, setConnected] = useState(false);
  const [latestPulse, setLatestPulse] = useState<TradeIdea | null>(null);
  const [inDemo, setInDemo] = useState(demoModeActive);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const sync = () => setInDemo(true);
    demoListeners.add(sync);
    if (demoModeActive) setInDemo(true);
    return () => {
      demoListeners.delete(sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    if (inDemo) {
      setConnected(true);
      return subscribeDemoQuotes((nextQuotes, pulse) => {
        setQuotes(nextQuotes);
        if (pulse) setLatestPulse(pulse);
      });
    }

    let cancelled = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (cancelled || demoModeActive) return;
      const ws = new WebSocket(wsUrl("/ws/markets"));
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type: string;
            data?: unknown;
          };
          if (msg.type === "quotes" && Array.isArray(msg.data)) {
            setQuotes(msg.data as MarketQuote[]);
          } else if (msg.type === "pulse_signal" && msg.data) {
            setLatestPulse(msg.data as TradeIdea);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (!cancelled && !demoModeActive) {
          setConnected(false);
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [enabled, inDemo]);

  return { quotes, connected, latestPulse };
}
