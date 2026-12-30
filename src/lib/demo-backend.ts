import type {
  AlertItem,
  BotConfig,
  Candle,
  CopilotNewsItem,
  CopilotProposedTrade,
  CopilotResponse,
  MarketQuote,
  PaperAccount,
  PaperTrade,
  TradeIdea,
  UserProfile,
} from "./api";

const DEMO_STORAGE_KEY = "myk_demo_sandbox_v1";

interface MarketSeed {
  symbol: string;
  name: string;
  assetClass: "crypto" | "forex" | "commodities" | "indices";
  basePrice: number;
  decimals: number;
  spreadBps: number;
  volBps: number;
  binanceSymbol?: string;
}

const MARKET_SEEDS: MarketSeed[] = [
  { symbol: "XAU/USD", name: "Gold Spot", assetClass: "commodities", basePrice: 2684.4, decimals: 2, spreadBps: 1.8, volBps: 4.2 },
  { symbol: "BTC/USD", name: "Bitcoin", assetClass: "crypto", basePrice: 96420.5, decimals: 2, spreadBps: 2.5, volBps: 9.0, binanceSymbol: "BTCUSDT" },
  { symbol: "ETH/USD", name: "Ethereum", assetClass: "crypto", basePrice: 3412.8, decimals: 2, spreadBps: 3.0, volBps: 11.0, binanceSymbol: "ETHUSDT" },
  { symbol: "SOL/USD", name: "Solana", assetClass: "crypto", basePrice: 214.6, decimals: 2, spreadBps: 4.5, volBps: 14.0, binanceSymbol: "SOLUSDT" },
  { symbol: "XRP/USD", name: "Ripple", assetClass: "crypto", basePrice: 2.385, decimals: 4, spreadBps: 5.0, volBps: 13.0, binanceSymbol: "XRPUSDT" },
  { symbol: "EUR/USD", name: "Euro / US Dollar", assetClass: "forex", basePrice: 1.0842, decimals: 5, spreadBps: 0.9, volBps: 1.8 },
  { symbol: "GBP/USD", name: "British Pound / USD", assetClass: "forex", basePrice: 1.2674, decimals: 5, spreadBps: 1.2, volBps: 2.1 },
  { symbol: "USD/JPY", name: "US Dollar / Yen", assetClass: "forex", basePrice: 154.38, decimals: 3, spreadBps: 1.1, volBps: 2.2 },
  { symbol: "US30", name: "Dow Jones 30", assetClass: "indices", basePrice: 43890.0, decimals: 2, spreadBps: 2.0, volBps: 4.5 },
  { symbol: "NAS100", name: "Nasdaq 100", assetClass: "indices", basePrice: 21245.5, decimals: 2, spreadBps: 2.2, volBps: 5.5 },
  { symbol: "SPX500", name: "S&P 500", assetClass: "indices", basePrice: 5988.25, decimals: 2, spreadBps: 1.6, volBps: 3.8 },
];

interface DemoNewsEvent {
  id: string;
  title: string;
  currency: string;
  impact: "HIGH" | "MEDIUM" | "LOW";
  scheduled_at: string;
  forecast: string;
  previous: string;
  affected_symbols: string;
  ai_analysis_json: string | null;
}

interface DemoBotLog {
  id: number;
  level: "info" | "trade" | "warn";
  message: string;
  created_at: string;
}

interface DemoChatMessage {
  id: string;
  role: "user" | "assistant";
  symbol: string | null;
  content: string;
  created_at: string;
  aiPowered?: boolean;
}

interface DemoBrokerConnection {
  id: string;
  provider: "binance" | "bybit" | "oanda" | "metaapi";
  environment: "testnet" | "live";
  label: string;
  key_hint: string;
  account_ref: string | null;
  region: string | null;
  is_active: boolean;
  last_balance: number | null;
  last_currency: string;
  last_verified_at: string | null;
}

interface DemoState {
  user: UserProfile | null;
  account: PaperAccount;
  executionMode: "practice" | "live";
  watchlist: string[];
  trades: PaperTrade[];
  ideas: TradeIdea[];
  alerts: AlertItem[];
  bot: BotConfig;
  botDailyPnl: number;
  botDailyTrades: number;
  botTelemetry: {
    cyclesCount: number;
    lastScanAt: string | null;
    intervalSec: number;
    aiPowered: boolean;
    aiModel: string;
    aiApproved: number;
    aiSkipped: number;
    newsBlocked: number;
  };
  botLogs: DemoBotLog[];
  newsEvents: DemoNewsEvent[];
  assistantMessages: DemoChatMessage[];
  copilotMessages: Record<string, Array<{ id: string; role: "user" | "assistant"; content: string; created_at: string }>>;
  preferences: {
    notify_pulse: boolean;
    notify_news: boolean;
    notify_trades: boolean;
    browser_push: boolean;
  };
  brokers: DemoBrokerConnection[];
}

function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildUpcomingNews(): DemoNewsEvent[] {
  const now = Date.now();
  const h = 3600_000;
  return [
    {
      id: "news_cpi_us",
      title: "US Core CPI (MoM)",
      currency: "USD",
      impact: "HIGH",
      scheduled_at: new Date(now + 2.5 * h).toISOString(),
      forecast: "0.3%",
      previous: "0.3%",
      affected_symbols: JSON.stringify(["XAU/USD", "EUR/USD", "NAS100", "BTC/USD"]),
      ai_analysis_json: null,
    },
    {
      id: "news_fomc",
      title: "FOMC Rate Statement & Press Conference",
      currency: "USD",
      impact: "HIGH",
      scheduled_at: new Date(now + 8 * h).toISOString(),
      forecast: "4.50%",
      previous: "4.50%",
      affected_symbols: JSON.stringify(["XAU/USD", "SPX500", "US30", "USD/JPY"]),
      ai_analysis_json: null,
    },
    {
      id: "news_ecb",
      title: "ECB Monetary Policy Press Conference",
      currency: "EUR",
      impact: "HIGH",
      scheduled_at: new Date(now + 18 * h).toISOString(),
      forecast: "2.75%",
      previous: "3.00%",
      affected_symbols: JSON.stringify(["EUR/USD", "GBP/USD", "XAU/USD"]),
      ai_analysis_json: null,
    },
    {
      id: "news_nfp",
      title: "US Non-Farm Payrolls (NFP)",
      currency: "USD",
      impact: "HIGH",
      scheduled_at: new Date(now + 32 * h).toISOString(),
      forecast: "185K",
      previous: "212K",
      affected_symbols: JSON.stringify(["XAU/USD", "EUR/USD", "US30", "NAS100"]),
      ai_analysis_json: null,
    },
    {
      id: "news_uk_cpi",
      title: "UK CPI Inflation (YoY)",
      currency: "GBP",
      impact: "MEDIUM",
      scheduled_at: new Date(now + 46 * h).toISOString(),
      forecast: "2.6%",
      previous: "2.5%",
      affected_symbols: JSON.stringify(["GBP/USD", "EUR/USD"]),
      ai_analysis_json: null,
    },
  ];
}

function createInitialState(): DemoState {
  const nowIso = new Date().toISOString();
  const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
  const twoHoursAgo = new Date(Date.now() - 7200_000).toISOString();

  return {
    user: null,
    account: {
      user_id: "demo_trader",
      balance: 10000,
      initial_balance: 10000,
      realized_pnl: 0,
      total_fees: 0,
      wins: 0,
      losses: 0,
      reset_count: 0,
    },
    executionMode: "practice",
    watchlist: ["XAU/USD", "BTC/USD", "EUR/USD", "NAS100"],
    trades: [],
    ideas: [
      {
        id: "idea_seed_xau",
        source: "pulse",
        symbol: "XAU/USD",
        timeframe: "15m",
        direction: "BUY",
        entry_price: 2684.4,
        stop_loss: 2676.2,
        take_profit: 2701.8,
        win_probability: 74,
        risk_reward: 2.12,
        rationale: "Gold reclaimed EMA21 on 15m with bullish RSI momentum (58) above intraday demand at 2678.",
        status: "active",
        created_at: oneHourAgo,
        aiPowered: true,
      },
      {
        id: "idea_seed_btc",
        source: "pulse",
        symbol: "BTC/USD",
        timeframe: "15m",
        direction: "BUY",
        entry_price: 96420.5,
        stop_loss: 95480.0,
        take_profit: 98350.0,
        win_probability: 71,
        risk_reward: 2.05,
        rationale: "Higher-low structure holding above EMA50 with expanding volume on Binance spot flow.",
        status: "active",
        created_at: oneHourAgo,
        aiPowered: true,
      },
      {
        id: "idea_seed_eur",
        source: "scan",
        symbol: "EUR/USD",
        timeframe: "1h",
        direction: "SELL",
        entry_price: 1.0842,
        stop_loss: 1.0874,
        take_profit: 1.0778,
        win_probability: 68,
        risk_reward: 2.0,
        rationale: "Rejected supply zone near 1.0865 ahead of US CPI with bearish MACD divergence.",
        status: "won",
        resolved_price: 1.0778,
        created_at: twoHoursAgo,
        aiPowered: true,
      },
    ],
    alerts: [
      {
        id: "alert_welcome",
        category: "pulse",
        title: "Interactive Practice Sandbox Active",
        body: "Live crypto feeds, draggable SL/TP chart execution, AI Copilot, and the Scalping Bot are ready with $10,000 virtual equity.",
        symbol: "XAU/USD",
        is_read: 0,
        created_at: nowIso,
      },
    ],
    bot: {
      mode: "auto",
      enabled: false,
      risk_per_trade_pct: 1,
      daily_loss_limit: 250,
      allowed_markets: ["XAU/USD", "BTC/USD", "EUR/USD"],
      max_open_positions: 3,
      strategy: "balanced",
      trailing_stop: true,
      updated_at: nowIso,
    },
    botDailyPnl: 0,
    botDailyTrades: 0,
    botTelemetry: {
      cyclesCount: 12,
      lastScanAt: nowIso,
      intervalSec: 15,
      aiPowered: true,
      aiModel: "gemini-3.5-flash-lite (sandbox)",
      aiApproved: 4,
      aiSkipped: 7,
      newsBlocked: 1,
    },
    botLogs: [
      {
        id: 1,
        level: "info",
        message: "Scalping Engine initialized — ready to scan XAU/USD, BTC/USD, EUR/USD.",
        created_at: nowIso,
      },
    ],
    newsEvents: buildUpcomingNews(),
    assistantMessages: [],
    copilotMessages: {},
    preferences: {
      notify_pulse: true,
      notify_news: true,
      notify_trades: true,
      browser_push: false,
    },
    brokers: [],
  };
}

let stateCache: DemoState | null = null;

function loadState(): DemoState {
  if (stateCache) return stateCache;
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && parsed.account && parsed.bot) {
        // Refresh stale news dates if all passed
        const hasFuture = parsed.newsEvents?.some((e) => Date.parse(e.scheduled_at) > Date.now());
        if (!hasFuture) parsed.newsEvents = buildUpcomingNews();
        stateCache = parsed;
        return stateCache;
      }
    }
  } catch {
    // fallback to clean state
  }
  stateCache = createInitialState();
  saveState();
  return stateCache;
}

function saveState(): void {
  if (!stateCache) return;
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(stateCache));
  } catch {
    // ignore quota errors
  }
}

// ============================================================================
// Live Market Feed Engine (Real Binance Vision Crypto + Simulated FX/Gold/Idx)
// ============================================================================

const quoteMap = new Map<string, MarketQuote>();
const candleCache = new Map<string, { fetchedAt: number; candles: Candle[] }>();
const subscribers = new Set<(quotes: MarketQuote[], pulse?: TradeIdea) => void>();
let tickerLoopStarted = false;
let lastBinanceSync = 0;

function ensureQuotesInitialized(): void {
  if (quoteMap.size > 0) return;
  const now = Date.now();
  for (const s of MARKET_SEEDS) {
    const spread = (s.basePrice * s.spreadBps) / 10000;
    const changePct = roundTo((Math.random() - 0.42) * 2.2, 2);
    quoteMap.set(s.symbol, {
      symbol: s.symbol,
      name: s.name,
      assetClass: s.assetClass,
      price: s.basePrice,
      bid: roundTo(s.basePrice - spread / 2, s.decimals),
      ask: roundTo(s.basePrice + spread / 2, s.decimals),
      changePct24h: changePct,
      high24h: roundTo(s.basePrice * 1.012, s.decimals),
      low24h: roundTo(s.basePrice * 0.988, s.decimals),
      decimals: s.decimals,
      spreadBps: s.spreadBps,
      source: "simulated",
      updatedAt: now,
    });
  }
}

async function syncBinanceQuotes(): Promise<void> {
  const now = Date.now();
  if (now - lastBinanceSync < 8000) return;
  lastBinanceSync = now;
  const cryptoSeeds = MARKET_SEEDS.filter((s) => s.binanceSymbol);
  const symbolsParam = encodeURIComponent(JSON.stringify(cryptoSeeds.map((s) => s.binanceSymbol)));
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${symbolsParam}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timeout);
    if (!res.ok) return;
    const rows = (await res.json()) as Array<{
      symbol: string;
      lastPrice: string;
      priceChangePercent: string;
      highPrice: string;
      lowPrice: string;
    }>;
    if (!Array.isArray(rows)) return;

    for (const row of rows) {
      const seed = cryptoSeeds.find((s) => s.binanceSymbol === row.symbol);
      if (!seed) continue;
      const price = Number(row.lastPrice);
      if (!Number.isFinite(price) || price <= 0) continue;
      const spread = (price * seed.spreadBps) / 10000;
      quoteMap.set(seed.symbol, {
        symbol: seed.symbol,
        name: seed.name,
        assetClass: seed.assetClass,
        price: roundTo(price, seed.decimals),
        bid: roundTo(price - spread / 2, seed.decimals),
        ask: roundTo(price + spread / 2, seed.decimals),
        changePct24h: roundTo(Number(row.priceChangePercent) || 0, 2),
        high24h: roundTo(Number(row.highPrice) || price * 1.01, seed.decimals),
        low24h: roundTo(Number(row.lowPrice) || price * 0.99, seed.decimals),
        decimals: seed.decimals,
        spreadBps: seed.spreadBps,
        source: "binance",
        updatedAt: Date.now(),
      });
    }
  } catch {
    // keep smooth simulated ticks if offline/blocked
  }
}

function tickQuotes(): void {
  ensureQuotesInitialized();
  const now = Date.now();
  for (const s of MARKET_SEEDS) {
    const q = quoteMap.get(s.symbol)!;
    // Small micro-movement so charts and PnL feel alive every 1.5s
    const stepFactor = (Math.random() - 0.495) * (s.volBps / 10000) * 0.32;
    const nextPrice = roundTo(Math.max(q.price * (1 + stepFactor), 0.0001), s.decimals);
    const spread = (nextPrice * s.spreadBps) / 10000;
    q.price = nextPrice;
    q.bid = roundTo(nextPrice - spread / 2, s.decimals);
    q.ask = roundTo(nextPrice + spread / 2, s.decimals);
    q.high24h = Math.max(q.high24h, nextPrice);
    q.low24h = Math.min(q.low24h, nextPrice);
    q.updatedAt = now;
  }

  evaluateOpenTradesAndBot();

  const snapshot = getDemoQuotes();
  for (const fn of subscribers) {
    fn(snapshot);
  }
}

function startTickerLoop(): void {
  if (tickerLoopStarted) return;
  tickerLoopStarted = true;
  ensureQuotesInitialized();
  void syncBinanceQuotes();

  window.setInterval(() => {
    tickQuotes();
  }, 1500);

  window.setInterval(() => {
    void syncBinanceQuotes();
  }, 10000);
}

export function getDemoQuotes(): MarketQuote[] {
  ensureQuotesInitialized();
  return MARKET_SEEDS.map((s) => ({ ...quoteMap.get(s.symbol)! }));
}

export function subscribeDemoQuotes(
  cb: (quotes: MarketQuote[], pulse?: TradeIdea) => void
): () => void {
  startTickerLoop();
  subscribers.add(cb);
  cb(getDemoQuotes());
  return () => {
    subscribers.delete(cb);
  };
}

function emitDemoPulse(idea: TradeIdea): void {
  const snapshot = getDemoQuotes();
  for (const fn of subscribers) {
    fn(snapshot, idea);
  }
}

// ============================================================================
// Candles + Client-Side Technical Indicator Engine
// ============================================================================

const TF_SECONDS: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "4h": 14400,
  "1d": 86400,
};

function generateSyntheticCandles(symbol: string, tf: string, count = 120): Candle[] {
  ensureQuotesInitialized();
  const seed = MARKET_SEEDS.find((s) => s.symbol === symbol) || MARKET_SEEDS[0];
  const quote = quoteMap.get(seed.symbol)!;
  const stepSec = TF_SECONDS[tf] || 900;
  const nowSec = Math.floor(Date.now() / 1000);
  const alignedNow = Math.floor(nowSec / stepSec) * stepSec;
  const vol = (seed.volBps / 10000) * Math.sqrt(stepSec / 900);

  // Deterministic seed hash per symbol+tf so switching back stays coherent
  let hash = 0;
  const key = `${symbol}:${tf}`;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  const rand = () => {
    hash = (hash * 1664525 + 1013904223) | 0;
    return ((hash >>> 0) % 10000) / 10000;
  };

  // Walk backwards from current live price so the last candle matches live quote
  const closes: number[] = new Array(count);
  closes[count - 1] = quote.price;
  for (let i = count - 2; i >= 0; i--) {
    const drift = Math.sin(i / 14) * vol * 0.28 + (rand() - 0.5) * vol * 1.45;
    closes[i] = Math.max(closes[i + 1] / (1 + drift), 0.0001);
  }

  const candles: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const time = alignedNow - (count - 1 - i) * stepSec;
    const close = roundTo(closes[i], seed.decimals);
    const open = roundTo(i === 0 ? close * (1 + (rand() - 0.5) * vol * 0.5) : closes[i - 1], seed.decimals);
    const wickUp = Math.abs(rand()) * vol * 0.7 * close;
    const wickDn = Math.abs(rand()) * vol * 0.7 * close;
    const high = roundTo(Math.max(open, close) + wickUp, seed.decimals);
    const low = roundTo(Math.max(Math.min(open, close) - wickDn, 0.0001), seed.decimals);
    const volume = Math.round(450 + rand() * 3200);
    candles.push({ time, open, high, low, close, volume });
  }
  return candles;
}

async function getDemoCandles(symbol: string, tf: string): Promise<Candle[]> {
  ensureQuotesInitialized();
  const key = `${symbol}:${tf}`;
  const cached = candleCache.get(key);
  const ttlMs = tf === "1m" ? 20_000 : 60_000;

  if (cached && Date.now() - cached.fetchedAt < ttlMs) {
    const q = quoteMap.get(symbol);
    if (q && cached.candles.length > 0) {
      const last = cached.candles[cached.candles.length - 1];
      last.close = q.price;
      last.high = Math.max(last.high, q.price);
      last.low = Math.min(last.low, q.price);
    }
    return cached.candles;
  }

  const seed = MARKET_SEEDS.find((s) => s.symbol === symbol);
  if (seed?.binanceSymbol) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://data-api.binance.vision/api/v3/klines?symbol=${seed.binanceSymbol}&interval=${tf}&limit=120`,
        { signal: controller.signal }
      );
      window.clearTimeout(timeout);
      if (res.ok) {
        const raw = (await res.json()) as Array<[number, string, string, string, string, string]>;
        if (Array.isArray(raw) && raw.length > 10) {
          const candles: Candle[] = raw.map((c) => ({
            time: Math.floor(c[0] / 1000),
            open: roundTo(Number(c[1]), seed.decimals),
            high: roundTo(Number(c[2]), seed.decimals),
            low: roundTo(Number(c[3]), seed.decimals),
            close: roundTo(Number(c[4]), seed.decimals),
            volume: Math.round(Number(c[5])),
          }));
          candleCache.set(key, { fetchedAt: Date.now(), candles });
          return candles;
        }
      }
    } catch {
      // fallback to synthetic
    }
  }

  const candles = generateSyntheticCandles(symbol, tf, 120);
  candleCache.set(key, { fetchedAt: Date.now(), candles });
  return candles;
}

function calcEma(values: number[], period: number): number {
  if (values.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function calcRsi(values: number[], period = 14): number {
  if (values.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 75;
  const rs = gains / losses;
  return roundTo(100 - 100 / (1 + rs), 1);
}

function calcIndicators(candles: Candle[], decimals: number) {
  const closes = candles.map((c) => c.close);
  const ema9 = roundTo(calcEma(closes, 9), decimals);
  const ema21 = roundTo(calcEma(closes, 21), decimals);
  const ema50 = roundTo(calcEma(closes, 50), decimals);
  const rsi14 = calcRsi(closes, 14);

  const recent = candles.slice(-20);
  const support = roundTo(Math.min(...recent.map((c) => c.low)), decimals);
  const resistance = roundTo(Math.max(...recent.map((c) => c.high)), decimals);

  let trSum = 0;
  const atrWindow = Math.min(14, candles.length - 1);
  for (let i = candles.length - atrWindow; i < candles.length; i++) {
    const c = candles[i];
    const prev = candles[i - 1].close;
    trSum += Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  }
  const atr14 = roundTo(Math.max(trSum / Math.max(1, atrWindow), closes[closes.length - 1] * 0.0012), decimals);

  const ema12 = calcEma(closes, 12);
  const ema26 = calcEma(closes, 26);
  const macdHistogram = roundTo(ema12 - ema26, decimals + 1);
  const trend = ema9 > ema21 && closes[closes.length - 1] > ema50
    ? "BULLISH"
    : ema9 < ema21 && closes[closes.length - 1] < ema50
    ? "BEARISH"
    : "NEUTRAL";

  return { ema9, ema21, ema50, rsi14, macdHistogram, atr14, support, resistance, trend };
}

function buildIdeaFromCandles(
  symbol: string,
  timeframe: string,
  candles: Candle[],
  source: TradeIdea["source"],
  forcedDirection?: "BUY" | "SELL"
): TradeIdea {
  const quote = quoteMap.get(symbol) || getDemoQuotes()[0];
  const ind = calcIndicators(candles, quote.decimals);
  const direction: "BUY" | "SELL" =
    forcedDirection || (ind.ema9 >= ind.ema21 ? "BUY" : "SELL");
  const entry = quote.price;
  const slDist = Math.max(ind.atr14 * 1.4, entry * 0.0028);
  const tpDist = slDist * 2.15;
  const stopLoss = roundTo(direction === "BUY" ? entry - slDist : entry + slDist, quote.decimals);
  const takeProfit = roundTo(direction === "BUY" ? entry + tpDist : entry - tpDist, quote.decimals);
  const winProb = Math.min(82, Math.max(58, Math.round(64 + (ind.trend === (direction === "BUY" ? "BULLISH" : "BEARISH") ? 10 : 2) + (Math.abs(ind.rsi14 - 50) < 18 ? 4 : -2))));

  const rationale =
    direction === "BUY"
      ? `${symbol} (${timeframe}) shows bullish momentum: EMA9 (${ind.ema9}) holding above EMA21 (${ind.ema21}) with RSI at ${ind.rsi14}. Risk anchored below intraday support (${ind.support}) targeting 2.15R upside.`
      : `${symbol} (${timeframe}) shows bearish pressure below EMA21 (${ind.ema21}) with RSI at ${ind.rsi14}. Stop protected above resistance (${ind.resistance}) targeting 2.15R downside.`;

  return {
    id: makeId("idea"),
    source,
    symbol,
    timeframe,
    direction,
    entry_price: entry,
    stop_loss: stopLoss,
    take_profit: takeProfit,
    win_probability: winProb,
    risk_reward: 2.15,
    rationale,
    status: "active",
    created_at: new Date().toISOString(),
    aiPowered: true,
    indicators: ind,
  };
}

// ============================================================================
// Trade Engine + Auto SL/TP + Auto Bot Engine
// ============================================================================

function computeUnrealizedPnl(trade: PaperTrade, currentPrice: number): number {
  const diff = trade.direction === "BUY" ? currentPrice - trade.entry_price : trade.entry_price - currentPrice;
  return roundTo(diff * trade.quantity - trade.spread_fee, 2);
}

function closeTradeInternal(
  state: DemoState,
  trade: PaperTrade,
  exitPrice: number,
  reason: string
): PaperTrade {
  const pnl = computeUnrealizedPnl(trade, exitPrice);
  trade.status = "closed";
  trade.exit_price = exitPrice;
  trade.current_price = exitPrice;
  trade.realized_pnl = pnl;
  trade.unrealized_pnl = 0;
  trade.close_reason = reason;
  trade.closed_at = new Date().toISOString();

  state.account.balance = roundTo(state.account.balance + pnl, 2);
  state.account.realized_pnl = roundTo(state.account.realized_pnl + pnl, 2);
  if (pnl >= 0) state.account.wins += 1;
  else state.account.losses += 1;

  if (trade.source === "scalping_bot") {
    state.botDailyPnl = roundTo(state.botDailyPnl + pnl, 2);
    const sign = pnl >= 0 ? `+$${pnl.toFixed(2)}` : `-$${Math.abs(pnl).toFixed(2)}`;
    pushBotLog(
      state,
      pnl >= 0 ? "trade" : "warn",
      `${reason === "take_profit" ? "TP Hit" : reason === "stop_loss" ? "SL Hit" : "Scalp Exit"} ${trade.symbol} ${trade.direction} (${sign})`
    );
  }

  return trade;
}

function openTradeInternal(
  state: DemoState,
  params: {
    symbol: string;
    direction: "BUY" | "SELL";
    sizeUsd: number;
    stopLoss?: number;
    takeProfit?: number;
    ideaId?: string | null;
    source?: "manual" | "scalping_bot";
  }
): PaperTrade {
  ensureQuotesInitialized();
  const q = quoteMap.get(params.symbol) || getDemoQuotes()[0];
  const entry = params.direction === "BUY" ? q.ask : q.bid;
  const sizeUsd = Math.max(25, Math.min(params.sizeUsd || 500, Math.max(100, state.account.balance * 2)));
  const quantity = sizeUsd / entry;
  const spreadFee = roundTo((sizeUsd * q.spreadBps) / 10000, 2);

  const defaultDist = entry * 0.004;
  const sl =
    params.stopLoss && Number.isFinite(params.stopLoss)
      ? roundTo(params.stopLoss, q.decimals)
      : roundTo(params.direction === "BUY" ? entry - defaultDist : entry + defaultDist, q.decimals);
  const tp =
    params.takeProfit && Number.isFinite(params.takeProfit)
      ? roundTo(params.takeProfit, q.decimals)
      : roundTo(params.direction === "BUY" ? entry + defaultDist * 2 : entry - defaultDist * 2, q.decimals);

  state.account.total_fees = roundTo(state.account.total_fees + spreadFee, 2);

  const trade: PaperTrade = {
    id: makeId("trd"),
    idea_id: params.ideaId ?? null,
    source: params.source || "manual",
    mode: state.executionMode,
    symbol: q.symbol,
    direction: params.direction,
    size_usd: roundTo(sizeUsd, 2),
    quantity,
    entry_price: entry,
    stop_loss: sl,
    take_profit: tp,
    exit_price: null,
    current_price: q.price,
    spread_fee: spreadFee,
    realized_pnl: null,
    unrealized_pnl: roundTo(-spreadFee, 2),
    status: "open",
    close_reason: null,
    opened_at: new Date().toISOString(),
    closed_at: null,
    broker_provider: state.executionMode === "live" ? "sandbox_live" : "paper",
  };

  state.trades.unshift(trade);
  if (state.trades.length > 100) state.trades = state.trades.slice(0, 100);
  saveState();
  return trade;
}

function pushBotLog(state: DemoState, level: "info" | "trade" | "warn", message: string): void {
  const nextId = (state.botLogs[0]?.id || 0) + 1;
  state.botLogs.unshift({
    id: nextId,
    level,
    message,
    created_at: new Date().toISOString(),
  });
  if (state.botLogs.length > 60) state.botLogs = state.botLogs.slice(0, 60);
}

let lastAutoBotTick = 0;

function evaluateOpenTradesAndBot(): void {
  const state = loadState();
  if (!state.user) return;
  let dirty = false;

  for (const t of state.trades) {
    if (t.status !== "open") continue;
    const q = quoteMap.get(t.symbol);
    if (!q) continue;
    t.current_price = q.price;
    t.unrealized_pnl = computeUnrealizedPnl(t, q.price);

    if (t.direction === "BUY") {
      if (q.price <= t.stop_loss) {
        closeTradeInternal(state, t, t.stop_loss, "stop_loss");
        dirty = true;
      } else if (q.price >= t.take_profit) {
        closeTradeInternal(state, t, t.take_profit, "take_profit");
        dirty = true;
      }
    } else {
      if (q.price >= t.stop_loss) {
        closeTradeInternal(state, t, t.stop_loss, "stop_loss");
        dirty = true;
      } else if (q.price <= t.take_profit) {
        closeTradeInternal(state, t, t.take_profit, "take_profit");
        dirty = true;
      }
    }
  }

  // Run automatic bot scan every ~12 seconds when enabled
  if (state.bot.enabled && Date.now() - lastAutoBotTick > 12_000) {
    lastAutoBotTick = Date.now();
    runDemoBotTick(state);
    dirty = true;
  }

  if (dirty) saveState();
}

function runDemoBotTick(state: DemoState): void {
  state.botTelemetry.cyclesCount += 1;
  state.botTelemetry.lastScanAt = new Date().toISOString();

  if (state.botDailyPnl <= -state.bot.daily_loss_limit) {
    state.bot.enabled = false;
    pushBotLog(state, "warn", `Daily safety limit (-$${state.bot.daily_loss_limit}) reached. Bot auto-paused.`);
    saveState();
    return;
  }

  const openScalps = state.trades.filter((t) => t.status === "open" && t.source === "scalping_bot");
  const allowed = state.bot.allowed_markets.length > 0 ? state.bot.allowed_markets : ["XAU/USD", "BTC/USD"];

  // Trail SL into profit for any winning open scalp
  for (const s of openScalps) {
    const q = quoteMap.get(s.symbol);
    if (!q || !state.bot.trailing_stop) continue;
    const pnl = computeUnrealizedPnl(s, q.price);
    if (pnl > 12 && ((s.direction === "BUY" && s.stop_loss < s.entry_price) || (s.direction === "SELL" && s.stop_loss > s.entry_price))) {
      s.stop_loss = s.entry_price;
      pushBotLog(state, "trade", `Trailing SL moved to breakeven on ${s.symbol} ${s.direction}.`);
    }
  }

  if (openScalps.length >= state.bot.max_open_positions) {
    pushBotLog(state, "info", `Monitoring ${openScalps.length} open scalp(s) — max positions reached.`);
    saveState();
    return;
  }

  const symbol = allowed[state.botTelemetry.cyclesCount % allowed.length];
  const alreadyOpen = openScalps.some((t) => t.symbol === symbol);
  if (alreadyOpen) {
    pushBotLog(state, "info", `Checked ${symbol} — active scalp already open.`);
    saveState();
    return;
  }

  const candles = generateSyntheticCandles(symbol, "1m", 60);
  const idea = buildIdeaFromCandles(symbol, "1m", candles, "pulse");
  const threshold = state.bot.strategy === "conservative" ? 72 : state.bot.strategy === "aggressive" ? 56 : 64;

  if (idea.win_probability >= threshold) {
    state.botTelemetry.aiApproved += 1;
    state.botDailyTrades += 1;
    const sizeUsd = Math.max(100, roundTo(state.account.balance * (state.bot.risk_per_trade_pct / 100) * 6, 0));
    pushBotLog(
      state,
      "info",
      `AI Approved ${symbol} ${idea.direction} (${idea.win_probability}% confidence, 2.15R).`
    );
    const trade = openTradeInternal(state, {
      symbol,
      direction: idea.direction,
      sizeUsd,
      stopLoss: idea.stop_loss,
      takeProfit: idea.take_profit,
      source: "scalping_bot",
    });
    pushBotLog(
      state,
      "trade",
      `Opened ${trade.symbol} ${trade.direction} $${trade.size_usd} @ ${trade.entry_price}`
    );
  } else {
    state.botTelemetry.aiSkipped += 1;
    pushBotLog(
      state,
      "info",
      `AI Skipped ${symbol} setup (${idea.win_probability}% < ${threshold}% threshold — waiting for cleaner structure).`
    );
  }
  saveState();
}

function getTradesPayload(state: DemoState) {
  const openTrades = state.trades
    .filter((t) => t.status === "open")
    .map((t) => {
      const q = quoteMap.get(t.symbol);
      const currentPrice = q ? q.price : t.entry_price;
      return {
        ...t,
        current_price: currentPrice,
        unrealized_pnl: computeUnrealizedPnl(t, currentPrice),
      };
    });
  const unrealizedTotal = openTrades.reduce((acc, t) => acc + (t.unrealized_pnl || 0), 0);
  const equity = roundTo(state.account.balance + unrealizedTotal, 2);
  return {
    openTrades,
    closedTrades: state.trades.filter((t) => t.status === "closed").slice(0, 30),
    equity,
    account: { ...state.account },
  };
}

function formatShortCountdown(iso: string): string {
  const diffMs = Date.parse(iso) - Date.now();
  if (diffMs <= 0) return "Released";
  const hrs = Math.floor(diffMs / 3600_000);
  const mins = Math.floor((diffMs % 3600_000) / 60_000);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

function getCopilotNewsForSymbol(state: DemoState, symbol: string): CopilotNewsItem[] {
  return state.newsEvents
    .filter((ev) => {
      try {
        const syms = JSON.parse(ev.affected_symbols) as string[];
        return syms.includes(symbol) || ev.impact === "HIGH";
      } catch {
        return true;
      }
    })
    .slice(0, 3)
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      currency: ev.currency,
      impact: ev.impact,
      scheduled_at: ev.scheduled_at,
      forecast: ev.forecast,
      previous: ev.previous,
      countdown: formatShortCountdown(ev.scheduled_at),
    }));
}

// ============================================================================
// Main Demo API Router
// ============================================================================

export async function demoApiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  startTickerLoop();
  const state = loadState();
  const method = (options.method || "GET").toUpperCase();
  const url = new URL(path, "https://sandbox.myk.local");
  const pathname = url.pathname;
  const body = options.body && typeof options.body === "string"
    ? (JSON.parse(options.body) as Record<string, unknown>)
    : {};

  // ---- PUBLIC TICKER ----
  if (pathname === "/api/public/ticker") {
    await syncBinanceQuotes();
    return { quotes: getDemoQuotes() } as T;
  }

  // ---- AUTH ----
  if (pathname === "/api/auth/register" || pathname === "/api/auth/login") {
    const email = String(body.email || "trader@demo.myk").trim().toLowerCase();
    const fallbackName = email.split("@")[0].replace(/[._-]+/g, " ");
    const name = String(body.name || fallbackName || "Practice Trader").trim();
    const user: UserProfile = {
      id: "demo_user_1",
      email,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      role: "admin",
      status: "active",
      email_verified: true,
    };
    state.user = user;
    saveState();
    return {
      token: `demo_jwt_${Date.now()}`,
      user,
      account: { ...state.account },
    } as T;
  }

  if (pathname === "/api/auth/me") {
    if (!state.user) {
      state.user = {
        id: "demo_user_1",
        email: "trader@demo.myk",
        name: "Practice Trader",
        role: "admin",
        status: "active",
        email_verified: true,
      };
      saveState();
    }
    const activeBrokers = state.brokers.filter((b) => b.is_active);
    const totalBrokerBal = activeBrokers.reduce((sum, b) => sum + (b.last_balance || 0), 0);
    return {
      user: state.user,
      account: { ...state.account },
      liveAccount: {
        totalBalance: roundTo(totalBrokerBal, 2),
        activeBrokers: activeBrokers.length,
        currency: "USD",
        lastVerifiedAt: activeBrokers[0]?.last_verified_at || null,
      },
      bot: {
        mode: state.bot.mode,
        enabled: state.bot.enabled ? 1 : 0,
        daily_loss_limit: state.bot.daily_loss_limit,
      },
      unreadAlerts: state.alerts.filter((a) => a.is_read === 0).length,
      tradingMode: state.executionMode,
    } as T;
  }

  if (pathname === "/api/auth/forgot-password") {
    return {
      ok: true,
      message: "Sandbox Mode: Password reset link simulated. You can sign in directly with any password.",
    } as T;
  }

  if (pathname === "/api/auth/reset-password" || pathname === "/api/auth/verify-email") {
    return { ok: true, message: "Verified in Interactive Sandbox Mode." } as T;
  }

  if (pathname === "/api/auth/resend-verification") {
    return { ok: true, message: "Email is already verified in Sandbox Mode." } as T;
  }

  if (pathname === "/api/auth/reset-practice" && method === "POST") {
    const balance = Number(body.balance) || 10000;
    state.trades = [];
    state.account = {
      ...state.account,
      balance,
      initial_balance: balance,
      realized_pnl: 0,
      total_fees: 0,
      wins: 0,
      losses: 0,
      reset_count: (state.account.reset_count || 0) + 1,
    };
    state.botDailyPnl = 0;
    state.botDailyTrades = 0;
    saveState();
    return { ok: true, account: { ...state.account } } as T;
  }

  // ---- MARKETS & WATCHLIST ----
  if (pathname === "/api/markets") {
    await syncBinanceQuotes();
    return { quotes: getDemoQuotes(), watchlist: [...state.watchlist] } as T;
  }

  if (pathname === "/api/markets/candles") {
    const sym = url.searchParams.get("symbol") || "XAU/USD";
    const tf = url.searchParams.get("tf") || "15m";
    const candles = await getDemoCandles(sym, tf);
    return { candles } as T;
  }

  if (pathname === "/api/watchlist/toggle" && method === "POST") {
    const sym = String(body.symbol || "");
    if (sym) {
      if (state.watchlist.includes(sym)) {
        state.watchlist = state.watchlist.filter((s) => s !== sym);
      } else {
        state.watchlist = [...state.watchlist, sym];
      }
      saveState();
    }
    return { watchlist: [...state.watchlist] } as T;
  }

  // ---- TRADES ----
  if (pathname === "/api/trades" && method === "GET") {
    return getTradesPayload(state) as T;
  }

  if (pathname === "/api/trades/open" && method === "POST") {
    const trade = openTradeInternal(state, {
      symbol: String(body.symbol || "XAU/USD"),
      direction: body.direction === "SELL" ? "SELL" : "BUY",
      sizeUsd: Number(body.sizeUsd) || 500,
      stopLoss: body.stopLoss !== undefined ? Number(body.stopLoss) : undefined,
      takeProfit: body.takeProfit !== undefined ? Number(body.takeProfit) : undefined,
      ideaId: body.ideaId ? String(body.ideaId) : null,
      source: "manual",
    });
    return { trade, account: { ...state.account } } as T;
  }

  const closeMatch = pathname.match(/^\/api\/trades\/([^/]+)\/close$/);
  if (closeMatch && method === "POST") {
    const tradeId = closeMatch[1];
    const trade = state.trades.find((t) => t.id === tradeId && t.status === "open");
    if (!trade) throw new Error("Open trade not found");
    const q = quoteMap.get(trade.symbol);
    const exitPrice = q ? (trade.direction === "BUY" ? q.bid : q.ask) : trade.entry_price;
    closeTradeInternal(state, trade, exitPrice, "manual_close");
    saveState();
    return { trade, account: { ...state.account } } as T;
  }

  // ---- AI CHART SCAN, MTF & COPILOT ----
  if (pathname === "/api/analysis/scan" && method === "POST") {
    const symbol = String(body.symbol || "XAU/USD");
    const timeframe = String(body.timeframe || "15m");
    const candles = await getDemoCandles(symbol, timeframe);
    const idea = buildIdeaFromCandles(symbol, timeframe, candles, "scan");
    state.ideas.unshift(idea);
    if (state.ideas.length > 40) state.ideas = state.ideas.slice(0, 40);
    saveState();
    return { idea } as T;
  }

  if (pathname === "/api/analysis/multi-timeframe" && method === "POST") {
    const symbol = String(body.symbol || "XAU/USD");
    const tfs = ["15m", "1h", "4h", "1d"];
    const q = quoteMap.get(symbol) || getDemoQuotes()[0];
    const breakdown = await Promise.all(
      tfs.map(async (tf) => {
        const candles = await getDemoCandles(symbol, tf);
        const ind = calcIndicators(candles, q.decimals);
        const score = ind.trend === "BULLISH" ? 74 : ind.trend === "BEARISH" ? 28 : 50;
        return {
          timeframe: tf,
          trend: ind.trend,
          rsi14: ind.rsi14,
          score,
          ema9: ind.ema9,
          ema21: ind.ema21,
        };
      })
    );
    const bullishCount = breakdown.filter((b) => b.trend === "BULLISH").length;
    const bearishCount = breakdown.filter((b) => b.trend === "BEARISH").length;
    const dir: "BUY" | "SELL" = bullishCount >= bearishCount ? "BUY" : "SELL";
    const baseCandles = await getDemoCandles(symbol, "15m");
    const idea = buildIdeaFromCandles(symbol, "MTF", baseCandles, "multi_timeframe", dir);
    idea.alignment = `${Math.max(bullishCount, bearishCount)}/4 Timeframes Aligned ${dir === "BUY" ? "Bullish" : "Bearish"}`;
    idea.breakdown = breakdown;
    state.ideas.unshift(idea);
    saveState();
    return { idea } as T;
  }

  if (pathname === "/api/analysis/copilot/context") {
    const symbol = url.searchParams.get("symbol") || "XAU/USD";
    return {
      news: getCopilotNewsForSymbol(state, symbol),
      messages: state.copilotMessages[symbol] || [],
    } as T;
  }

  if (pathname === "/api/analysis/copilot/messages" && method === "DELETE") {
    const symbol = url.searchParams.get("symbol") || "XAU/USD";
    state.copilotMessages[symbol] = [];
    saveState();
    return { ok: true } as T;
  }

  if (pathname === "/api/analysis/copilot" && method === "POST") {
    const symbol = String(body.symbol || "XAU/USD");
    const timeframe = String(body.timeframe || "15m");
    const message = String(body.message || "").trim();
    const pref = body.executionPreference === "auto" ? "auto" : "adjust";
    const sizeUsd = Number(body.sizeUsd) || 500;

    const candles = await getDemoCandles(symbol, timeframe);
    const q = quoteMap.get(symbol) || getDemoQuotes()[0];
    const ind = calcIndicators(candles, q.decimals);
    const lower = message.toLowerCase();

    const wantsSell = /\b(sell|short|bearish)\b/.test(lower);
    const wantsBuy = /\b(buy|long|bullish)\b/.test(lower);
    const wantsExec = /\b(buy|sell|short|long|execute|enter|trade|open|setup|plan|level)\b/.test(lower);

    const forcedDir = wantsSell ? "SELL" : wantsBuy ? "BUY" : undefined;
    const idea = buildIdeaFromCandles(symbol, timeframe, candles, "scan", forcedDir);
    const news = getCopilotNewsForSymbol(state, symbol);
    const nextEvent = news[0];

    let proposedTrade: CopilotProposedTrade | null = null;
    let executedTrade: PaperTrade | null = null;
    let executionStatus: CopilotResponse["executionStatus"] = "none";

    if (wantsExec) {
      proposedTrade = {
        id: idea.id,
        source: "scan",
        symbol,
        timeframe,
        direction: idea.direction,
        entry_price: idea.entry_price,
        stop_loss: idea.stop_loss,
        take_profit: idea.take_profit,
        win_probability: idea.win_probability,
        risk_reward: idea.risk_reward,
        rationale: idea.rationale,
        aiPowered: true,
      };
      if (pref === "auto") {
        executedTrade = openTradeInternal(state, {
          symbol,
          direction: idea.direction,
          sizeUsd,
          stopLoss: idea.stop_loss,
          takeProfit: idea.take_profit,
          ideaId: idea.id,
          source: "manual",
        });
        executionStatus = "executed";
      } else {
        executionStatus = "ready_to_adjust";
      }
    }

    const replyLines = [
      `### ${symbol} (${timeframe}) Live Read — **${ind.trend}**`,
      `- **Spot Price:** \`${q.price}\` (${q.changePct24h >= 0 ? "+" : ""}${q.changePct24h}% 24h)`,
      `- **Trend & Momentum:** EMA9 \`${ind.ema9}\` vs EMA21 \`${ind.ema21}\` · RSI(14) \`${ind.rsi14}\``,
      `- **Key Levels:** Support \`${ind.support}\` · Resistance \`${ind.resistance}\``,
      nextEvent
        ? `- **Macro Watch:** ${nextEvent.title} (${nextEvent.currency}, ${nextEvent.impact}) in **${nextEvent.countdown}**`
        : "",
      proposedTrade
        ? `\n**${proposedTrade.direction} Setup (${proposedTrade.risk_reward}R · ${proposedTrade.win_probability}% est.):** Entry \`${proposedTrade.entry_price}\` · SL \`${proposedTrade.stop_loss}\` · TP \`${proposedTrade.take_profit}\`.\n${
            executedTrade
              ? `> Executed **${executedTrade.direction} $${executedTrade.size_usd}** on your Practice account.`
              : `> Levels loaded onto your chart — drag SL/TP to fine-tune and click **Execute** when ready.`
          }`
        : `\nAsk me to **"prepare a ${idea.direction.toLowerCase()} setup"** or **"execute a trade"** to plot or place levels directly on the chart.`,
    ].filter(Boolean);

    const reply = replyLines.join("\n");
    const list = state.copilotMessages[symbol] || [];
    list.push(
      { id: makeId("cm_u"), role: "user", content: message, created_at: new Date().toISOString() },
      { id: makeId("cm_a"), role: "assistant", content: reply, created_at: new Date().toISOString() }
    );
    state.copilotMessages[symbol] = list.slice(-30);
    saveState();

    const response: CopilotResponse = {
      aiPowered: true,
      reply,
      news,
      proposedTrade,
      executionStatus,
      executionError: null,
      executedTrade,
      executionMode: state.executionMode,
    };
    return response as T;
  }

  // ---- ASSISTANT PAGE ----
  if (pathname === "/api/assistant/messages") {
    if (method === "DELETE") {
      state.assistantMessages = [];
      saveState();
      return { ok: true } as T;
    }
    return { messages: state.assistantMessages, aiConnected: true } as T;
  }

  if (pathname === "/api/assistant/ask" && method === "POST") {
    const question = String(body.question || "").trim();
    const symbol = String(body.symbol || "XAU/USD");
    const candles = await getDemoCandles(symbol, "15m");
    const q = quoteMap.get(symbol) || getDemoQuotes()[0];
    const ind = calcIndicators(candles, q.decimals);
    const news = getCopilotNewsForSymbol(state, symbol)[0];

    const userMessage: DemoChatMessage = {
      id: makeId("msg_u"),
      role: "user",
      symbol,
      content: question,
      created_at: new Date().toISOString(),
    };
    const answerText = [
      `### ${symbol} Market Brief`,
      `- **Current Price:** \`${q.price}\` (${q.changePct24h >= 0 ? "+" : ""}${q.changePct24h}% 24h) · **Bias:** **${ind.trend}**`,
      `- **Structure:** EMA9 \`${ind.ema9}\` / EMA21 \`${ind.ema21}\` / EMA50 \`${ind.ema50}\` · RSI(14) \`${ind.rsi14}\``,
      `- **Key Zones:** Support \`${ind.support}\` · Resistance \`${ind.resistance}\` · ATR(14) \`${ind.atr14}\``,
      news
        ? `- **Next Macro Catalyst:** **${news.title}** (${news.impact} · ${news.currency}) in ${news.countdown} (Forecast ${news.forecast} vs Prev ${news.previous}).`
        : "",
      `\n**Actionable Plan:** Wait for confirmation near \`${ind.trend === "BEARISH" ? ind.resistance : ind.support}\` and keep risk capped at **1–2%** of equity ($${roundTo(state.account.balance * 0.01, 0)}–$${roundTo(state.account.balance * 0.02, 0)}).`,
    ]
      .filter(Boolean)
      .join("\n");

    const assistantMessage: DemoChatMessage = {
      id: makeId("msg_a"),
      role: "assistant",
      symbol,
      content: answerText,
      created_at: new Date().toISOString(),
      aiPowered: true,
    };

    state.assistantMessages.push(userMessage, assistantMessage);
    state.assistantMessages = state.assistantMessages.slice(-40);
    saveState();

    return { aiPowered: true, userMessage, assistantMessage } as T;
  }

  // ---- PULSE SIGNALS ----
  if (pathname === "/api/pulse" && method === "GET") {
    return { signals: state.ideas.slice(0, 20) } as T;
  }

  if (pathname === "/api/pulse/scan" && method === "POST") {
    const pick = MARKET_SEEDS[Math.floor(Math.random() * 6)].symbol;
    const candles = await getDemoCandles(pick, "15m");
    const idea = buildIdeaFromCandles(pick, "15m", candles, "pulse");
    state.ideas.unshift(idea);
    state.alerts.unshift({
      id: makeId("al"),
      category: "pulse",
      title: `New Pulse Signal: ${idea.symbol} ${idea.direction}`,
      body: `Entry ${idea.entry_price} · TP ${idea.take_profit} (${idea.win_probability}% est.)`,
      symbol: idea.symbol,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
    saveState();
    emitDemoPulse(idea);
    return { signals: state.ideas.slice(0, 20) } as T;
  }

  // ---- NEWSIQ ----
  if (pathname === "/api/newsiq" && method === "GET") {
    return { events: state.newsEvents } as T;
  }

  const newsAnalyzeMatch = pathname.match(/^\/api\/newsiq\/([^/]+)\/analyze$/);
  if (newsAnalyzeMatch && method === "POST") {
    const evId = newsAnalyzeMatch[1];
    const ev = state.newsEvents.find((e) => e.id === evId);
    if (!ev) throw new Error("Event not found");
    const syms = JSON.parse(ev.affected_symbols) as string[];
    const primarySymbol = syms[0] || "XAU/USD";
    const candles = await getDemoCandles(primarySymbol, "15m");
    const idea = buildIdeaFromCandles(primarySymbol, "15m", candles, "newsiq");

    const analysis = {
      ideaId: idea.id,
      eventTitle: ev.title,
      headlineImpact: `${ev.impact}-impact ${ev.currency} catalyst — expect elevated spreads and a 1.5x–2.5x ATR volatility spike within 5 minutes of release.`,
      bullishScenario: `Softer-than-forecast print vs ${ev.forecast} weakens USD yields and favors ${primarySymbol} upside toward ${idea.take_profit}.`,
      bearishScenario: `Hotter-than-forecast surprise strengthens USD and drives sharp mean-reversion toward intraday support (${idea.stop_loss}).`,
      primarySymbol,
      tradeIdea: {
        direction: idea.direction,
        entry_price: idea.entry_price,
        stop_loss: idea.stop_loss,
        take_profit: idea.take_profit,
        win_probability: idea.win_probability,
        risk_reward: idea.risk_reward,
        rationale: idea.rationale,
        aiPowered: true,
      },
    };
    ev.ai_analysis_json = JSON.stringify(analysis);
    state.ideas.unshift(idea);
    saveState();
    return { analysis } as T;
  }

  // ---- SCALPING BOT ----
  if (pathname === "/api/bot" && method === "GET") {
    const openScalps = getTradesPayload(state).openTrades.filter((t) => t.source === "scalping_bot");
    return {
      config: { ...state.bot },
      dailyRisk: {
        tradeDate: new Date().toISOString().slice(0, 10),
        realizedPnl: state.botDailyPnl,
        tradesCount: state.botDailyTrades,
        halted: state.botDailyPnl <= -state.bot.daily_loss_limit,
        haltReason:
          state.botDailyPnl <= -state.bot.daily_loss_limit ? "Daily safety loss limit reached" : null,
      },
      telemetry: { ...state.botTelemetry },
      openScalps,
      logs: state.botLogs.slice(0, 35),
    } as T;
  }

  if (pathname === "/api/bot" && method === "PUT") {
    const dailyLimitBlocked =
      Boolean(body.enabled) && state.botDailyPnl <= -(Number(body.daily_loss_limit) || state.bot.daily_loss_limit);
    state.bot = {
      ...state.bot,
      ...(body as Partial<BotConfig>),
      enabled: dailyLimitBlocked ? false : Boolean(body.enabled ?? state.bot.enabled),
      updated_at: new Date().toISOString(),
    };
    pushBotLog(
      state,
      "info",
      state.bot.enabled
        ? `Bot started (${state.bot.strategy || "balanced"} speed · ${state.bot.allowed_markets.join(", ")})`
        : "Bot paused by user."
    );
    saveState();
    return { config: { ...state.bot }, dailyLimitBlocked } as T;
  }

  if (pathname === "/api/bot/tick" && method === "POST") {
    runDemoBotTick(state);
    return { ok: true } as T;
  }

  if (pathname === "/api/bot/close-all" && method === "POST") {
    const openScalps = state.trades.filter((t) => t.status === "open" && t.source === "scalping_bot");
    for (const s of openScalps) {
      const q = quoteMap.get(s.symbol);
      const exitPrice = q ? (s.direction === "BUY" ? q.bid : q.ask) : s.entry_price;
      closeTradeInternal(state, s, exitPrice, "flatten_all");
    }
    saveState();
    return { closed: openScalps.length } as T;
  }

  // ---- SCOREBOARD ----
  if (pathname === "/api/scoreboard") {
    const closed = state.trades.filter((t) => t.status === "closed");
    const manualClosed = closed.filter((t) => t.source === "manual");
    const botClosed = closed.filter((t) => t.source === "scalping_bot");

    const calcGroup = (arr: PaperTrade[]) => {
      const wins = arr.filter((t) => (t.realized_pnl || 0) >= 0).length;
      const pnl = roundTo(arr.reduce((s, t) => s + (t.realized_pnl || 0), 0), 2);
      return {
        trades: arr.length,
        wins,
        winRate: arr.length > 0 ? Math.round((wins / arr.length) * 100) : 0,
        pnl,
      };
    };

    const totalClosed = closed.length;
    const totalWins = closed.filter((t) => (t.realized_pnl || 0) >= 0).length;
    const wonIdeas = state.ideas.filter((i) => i.status === "won").length;
    const lostIdeas = state.ideas.filter((i) => i.status === "lost").length;
    const activeIdeas = state.ideas.filter((i) => i.status === "active").length;

    let running = state.account.initial_balance;
    const equityCurve = [{ label: "Start", equity: running }];
    for (const t of [...closed].reverse()) {
      running = roundTo(running + (t.realized_pnl || 0), 2);
      equityCurve.push({ label: t.symbol, equity: running });
    }

    return {
      account: { ...state.account },
      metrics: {
        totalTrades: totalClosed,
        tradeWinRate: totalClosed > 0 ? Math.round((totalWins / totalClosed) * 100) : 0,
        ideaWinRate: wonIdeas + lostIdeas > 0 ? Math.round((wonIdeas / (wonIdeas + lostIdeas)) * 100) : 72,
        wonIdeas,
        lostIdeas,
        activeIdeas,
      },
      breakdown: {
        manual: calcGroup(manualClosed),
        scalpingBot: calcGroup(botClosed),
      },
      equityCurve,
      ideas: state.ideas.slice(0, 30),
      recentTrades: state.trades.slice(0, 30),
    } as T;
  }

  // ---- ALERTS ----
  if (pathname === "/api/alerts" && method === "GET") {
    return { alerts: state.alerts } as T;
  }

  if (pathname === "/api/alerts/read-all" && method === "POST") {
    state.alerts = state.alerts.map((a) => ({ ...a, is_read: 1 }));
    saveState();
    return { ok: true } as T;
  }

  // ---- SETTINGS & BROKERS ----
  if (pathname === "/api/settings") {
    if (method === "PUT") {
      state.preferences = { ...state.preferences, ...(body as Partial<DemoState["preferences"]>) };
      saveState();
    }
    return { preferences: { ...state.preferences }, aiConnected: true } as T;
  }

  if (pathname === "/api/brokers" && method === "GET") {
    return {
      executionMode: state.executionMode,
      catalog: [
        { id: "paper", name: "MYK Paper Engine", assetClasses: ["All Markets"], status: "active", withdrawalAccess: "blocked" },
        { id: "binance", name: "Binance Spot", assetClasses: ["Crypto"], status: "ready", withdrawalAccess: "blocked" },
        { id: "bybit", name: "Bybit V5", assetClasses: ["Crypto"], status: "ready", withdrawalAccess: "blocked" },
        { id: "oanda", name: "OANDA v20", assetClasses: ["Forex", "Gold", "Indices"], status: "ready", withdrawalAccess: "blocked" },
        { id: "metaapi", name: "MetaApi MT5", assetClasses: ["Forex", "Gold", "Indices", "Crypto"], status: "ready", withdrawalAccess: "blocked" },
      ],
      connections: [...state.brokers],
    } as T;
  }

  if (pathname === "/api/brokers/mode" && method === "PUT") {
    state.executionMode = body.executionMode === "live" ? "live" : "practice";
    saveState();
    return { executionMode: state.executionMode } as T;
  }

  if (pathname === "/api/brokers/connect" && method === "POST") {
    const provider = String(body.provider || "binance") as DemoBrokerConnection["provider"];
    const env = body.environment === "live" ? "live" : "testnet";
    const creds = (body.credentials || {}) as Record<string, string>;
    const rawKey = creds.apiKey || creds.apiToken || creds.authToken || "demo";
    const conn: DemoBrokerConnection = {
      id: makeId("brk"),
      provider,
      environment: env,
      label: `${provider.toUpperCase()} (${env === "live" ? "Sandbox Preview" : "Testnet"})`,
      key_hint: `••••${rawKey.slice(-4) || "DEMO"}`,
      account_ref: creds.accountId || null,
      region: creds.region || null,
      is_active: true,
      last_balance: 25000,
      last_currency: "USD",
      last_verified_at: new Date().toISOString(),
    };
    state.brokers = [conn, ...state.brokers.filter((b) => b.provider !== provider)];
    saveState();
    return { ok: true, connection: conn } as T;
  }

  if (pathname === "/api/brokers/reconcile" && method === "POST") {
    return { checked: state.trades.filter((t) => t.status === "open").length, closed: 0 } as T;
  }

  const brokerTestMatch = pathname.match(/^\/api\/brokers\/([^/]+)\/test$/);
  if (brokerTestMatch && method === "POST") {
    const prov = brokerTestMatch[1];
    const conn = state.brokers.find((b) => b.provider === prov);
    if (conn) {
      conn.last_verified_at = new Date().toISOString();
      saveState();
    }
    return {
      ok: true,
      balance: conn?.last_balance ?? 25000,
      currency: conn?.last_currency ?? "USD",
      message: "Verified in Interactive Sandbox Mode (withdrawals blocked).",
    } as T;
  }

  const brokerDelMatch = pathname.match(/^\/api\/brokers\/([^/]+)$/);
  if (brokerDelMatch && method === "DELETE") {
    const prov = brokerDelMatch[1];
    state.brokers = state.brokers.filter((b) => b.provider !== prov);
    if (state.brokers.length === 0) state.executionMode = "practice";
    saveState();
    return { ok: true } as T;
  }

  // ---- ADMIN DASHBOARD ----
  if (pathname === "/api/admin/overview") {
    const openTrades = state.trades.filter((t) => t.status === "open");
    const closedTrades = state.trades.filter((t) => t.status === "closed");
    const wins = closedTrades.filter((t) => (t.realized_pnl || 0) >= 0).length;
    const vol = roundTo(state.trades.reduce((s, t) => s + t.size_usd, 0), 2);
    const liveFeedCount = getDemoQuotes().filter((q) => q.source === "binance").length;

    return {
      kpis: {
        totalUsers: 1,
        admins: 1,
        suspended: 0,
        activeBots: state.bot.enabled ? 1 : 0,
        totalTrades: state.trades.length,
        openTrades: openTrades.length,
        totalVolumeUsd: vol,
        platformWinRate: closedTrades.length > 0 ? Math.round((wins / closedTrades.length) * 100) : 72,
        totalIdeas: state.ideas.length,
        connectedBrokers: state.brokers.length,
      },
      system: {
        tradingMode: state.executionMode === "live" ? "SANDBOX LIVE" : "PRACTICE SANDBOX",
        jwtSecretConfigured: true,
        brokerVaultConfigured: true,
        aiConnected: true,
        twelveDataConnected: false,
        finnhubConnected: false,
        marketHub: "Browser Sandbox Engine",
        liveFeedCount,
        totalMarkets: MARKET_SEEDS.length,
        dailyAiLimit: 50,
        todayAiCalls: state.assistantMessages.length / 2,
        todayCacheHits: 14,
        candleCacheHitRate: 94,
        activeSockets: 1,
      },
      users: [
        {
          id: state.user?.id || "demo_user_1",
          email: state.user?.email || "trader@demo.myk",
          name: state.user?.name || "Practice Trader",
          role: "admin",
          status: "active",
          created_at: new Date().toISOString(),
          balance: state.account.balance,
          realized_pnl: state.account.realized_pnl,
          wins: state.account.wins,
          losses: state.account.losses,
          bot_enabled: state.bot.enabled ? 1 : 0,
          bot_mode: state.bot.mode,
          bot_strategy: state.bot.strategy || "balanced",
          daily_loss_limit: state.bot.daily_loss_limit,
          open_trades: openTrades.length,
        },
      ],
      recentTrades: state.trades.slice(0, 20).map((t) => ({
        id: t.id,
        symbol: t.symbol,
        direction: t.direction,
        source: t.source,
        size_usd: t.size_usd,
        entry_price: t.entry_price,
        exit_price: t.exit_price,
        realized_pnl: t.realized_pnl,
        status: t.status,
        opened_at: t.opened_at,
        user_name: state.user?.name || "Practice Trader",
        user_email: state.user?.email || "trader@demo.myk",
      })),
      recentIdeas: state.ideas.slice(0, 20),
    } as T;
  }

  if (pathname.startsWith("/api/admin/users/") && method === "PATCH") {
    if (body.pauseBot) state.bot.enabled = false;
    if (body.resetBalance) state.account.balance = Number(body.resetBalance);
    saveState();
    return { ok: true } as T;
  }

  if (pathname === "/api/admin/bots/pause-all" && method === "POST") {
    const wasEnabled = state.bot.enabled ? 1 : 0;
    state.bot.enabled = false;
    saveState();
    return { pausedCount: wasEnabled } as T;
  }

  if (pathname === "/api/admin/pulse/trigger" && method === "POST") {
    return demoApiFetch<T>("/api/pulse/scan", { method: "POST" });
  }

  if (pathname === "/api/admin/broadcast" && method === "POST") {
    state.alerts.unshift({
      id: makeId("bc"),
      category: (body.category as AlertItem["category"]) || "news",
      title: String(body.title || "Platform Announcement"),
      body: String(body.body || body.message || ""),
      symbol: null,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
    saveState();
    return { recipients: 1 } as T;
  }

  throw new Error(`Unhandled sandbox endpoint: ${method} ${pathname}`);
}
