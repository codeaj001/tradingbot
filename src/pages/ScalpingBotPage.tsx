import { useCallback, useEffect, useState } from "react";
import {
  Power,
  Play,
  Check,
  XCircle,
  Zap,
  ShieldAlert,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { apiFetch, type BotConfig, type MarketQuote, type PaperTrade } from "../lib/api";
import { formatPrice, formatRelativeTime, formatUsd, getDecimalsForSymbol } from "../lib/format";

interface DailyRisk {
  tradeDate: string;
  realizedPnl: number;
  tradesCount: number;
  halted: boolean;
  haltReason: string | null;
}

interface BotTelemetry {
  cyclesCount: number;
  lastScanAt: string | null;
  intervalSec: number;
  aiPowered?: boolean;
  aiModel?: string;
  aiApproved?: number;
  aiSkipped?: number;
  newsBlocked?: number;
}

interface BotLog {
  id: number;
  level: "info" | "trade" | "warn" | string;
  message: string;
  created_at: string;
}

interface ScalpingBotPageProps {
  quotes: MarketQuote[];
  onBotUpdated: () => void;
  executionMode?: "practice" | "live";
}

const SPEEDS = [
  { key: "conservative", label: "Steady", sub: "Strict filters" },
  { key: "balanced", label: "Balanced", sub: "Recommended" },
  { key: "aggressive", label: "Fast", sub: "More setups" },
] as const;

const LOSS_PRESETS = [100, 250, 500, 1000] as const;

function parseSimpleLogBadge(entry: BotLog): {
  tag: string;
  tone: "blue" | "green" | "amber" | "slate";
} {
  const msg = entry.message;
  if (msg.startsWith("TP Hit") || msg.includes("+$")) return { tag: "Profit", tone: "green" };
  if (msg.startsWith("AI Approved")) return { tag: "AI Approved", tone: "blue" };
  if (msg.startsWith("AI Skipped")) return { tag: "AI Skipped", tone: "slate" };
  if (msg.startsWith("NewsIQ Shield")) return { tag: "News Shield", tone: "amber" };
  if (msg.startsWith("Opened")) return { tag: "Opened", tone: "blue" };
  if (msg.startsWith("Scalp Exit")) return { tag: "Closed", tone: "blue" };
  if (msg.startsWith("Trailing SL")) return { tag: "Protected", tone: "green" };
  if (msg.startsWith("SL Hit") || msg.includes("Limit") || entry.level === "warn") {
    return { tag: "Paused", tone: "amber" };
  }
  return { tag: "Update", tone: "slate" };
}

export function ScalpingBotPage({
  quotes,
  onBotUpdated,
  executionMode = "practice",
}: ScalpingBotPageProps) {
  const [config, setConfig] = useState<BotConfig | null>(null);
  const [dailyRisk, setDailyRisk] = useState<DailyRisk | null>(null);
  const [telemetry, setTelemetry] = useState<BotTelemetry | null>(null);
  const [openScalps, setOpenScalps] = useState<PaperTrade[]>([]);
  const [logs, setLogs] = useState<BotLog[]>([]);
  const [tradesOnly, setTradesOnly] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [runningTick, setRunningTick] = useState(false);
  const [flattening, setFlattening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBot = useCallback(async () => {
    const res = await apiFetch<{
      config: BotConfig;
      dailyRisk: DailyRisk;
      telemetry: BotTelemetry;
      openScalps: PaperTrade[];
      logs: BotLog[];
    }>("/api/bot");
    setConfig(res.config);
    setDailyRisk(res.dailyRisk);
    setTelemetry(res.telemetry);
    setOpenScalps(res.openScalps);
    setLogs(res.logs);
  }, []);

  useEffect(() => {
    loadBot();
  }, [loadBot]);

  useEffect(() => {
    const interval = config?.enabled ? 2500 : 8000;
    const timer = window.setInterval(loadBot, interval);
    return () => window.clearInterval(timer);
  }, [loadBot, config?.enabled]);

  const saveConfig = async (patch: Partial<BotConfig>, customMsg?: string) => {
    if (!config) return;
    setSaving(true);
    setNotice(null);
    const next = { ...config, ...patch };
    try {
      const res = await apiFetch<{
        config: BotConfig;
        dailyLimitBlocked?: boolean;
      }>("/api/bot", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      setConfig(res.config);
      setNotice(
        res.dailyLimitBlocked
          ? "Daily safety limit reached. Raise the limit to turn the bot back on."
          : customMsg || (res.config.enabled ? "Bot is now running." : "Rules saved.")
      );
      await loadBot();
      onBotUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleScanOnce = async () => {
    setRunningTick(true);
    try {
      await apiFetch("/api/bot/tick", { method: "POST" });
      await loadBot();
      onBotUpdated();
    } finally {
      setRunningTick(false);
    }
  };

  const handleCloseAll = async () => {
    setFlattening(true);
    try {
      await apiFetch("/api/bot/close-all", { method: "POST" });
      await loadBot();
      onBotUpdated();
    } finally {
      setFlattening(false);
    }
  };

  const toggleMarket = (sym: string) => {
    if (!config) return;
    const exists = config.allowed_markets.includes(sym);
    const nextMarkets = exists
      ? config.allowed_markets.filter((m) => m !== sym)
      : [...config.allowed_markets, sym];
    if (nextMarkets.length === 0) return;
    setConfig({ ...config, allowed_markets: nextMarkets });
  };

  if (!config || !dailyRisk) {
    return <div className="py-16 text-center text-xs text-[#5C6475]">Loading bot...</div>;
  }

  const dailyLossUsed = Math.max(0, -dailyRisk.realizedPnl);
  const dailySafetyLeft = Math.max(0, config.daily_loss_limit - dailyLossUsed);
  const lossPct = Math.min(100, (dailyLossUsed / Math.max(1, config.daily_loss_limit)) * 100);
  const openBotPnl = openScalps.reduce((sum, s) => sum + (s.unrealized_pnl ?? 0), 0);

  const visibleLogs = tradesOnly ? logs.filter((l) => l.level === "trade") : logs;

  return (
    <div className="space-y-5">
      {/* Hero Bot Switch Card */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0]/90 overflow-hidden flex items-center justify-center shrink-0 shadow-[0_8px_20px_-14px_rgba(11,13,17,0.2)]">
              <img
                src="/icon-3d-bot.png"
                alt=""
                className="w-11 h-11 object-contain"
              />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
                  {config.enabled ? "Bot is Running" : "Bot is OFF"}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    config.enabled
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#F4F6FB] text-[#5C6475] border border-[#E6E9F0]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      config.enabled ? "bg-emerald-500 animate-pulse" : "bg-[#AEB7C9]"
                    }`}
                  />
                  {config.enabled ? `Scanning every ${telemetry?.intervalSec ?? 5}s` : "Paused"}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    executionMode === "live"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#EEF3FD] text-[#4A7CE0]"
                  }`}
                >
                  {executionMode === "live" ? "Live Brokers" : "Practice Mode"}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F4F6FB] text-[#0B0D11] border border-[#E6E9F0]">
                  {telemetry?.aiPowered ? "AI Gatekeeper: Gemini" : "AI Gatekeeper: Quant MTF"}
                  {(telemetry?.aiApproved ?? 0) + (telemetry?.aiSkipped ?? 0) > 0
                    ? ` · ${telemetry?.aiApproved ?? 0}✓ / ${telemetry?.aiSkipped ?? 0}✕`
                    : ""}
                </span>
              </div>
              <p className="text-xs text-[#5C6475]">
                Pick your speed, daily safety limit, and markets below — then flip the bot on.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {config.enabled && (
              <button
                type="button"
                disabled={runningTick}
                onClick={handleScanOnce}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-xs font-bold transition disabled:opacity-50 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#4A7CE0]" />
                {runningTick ? "Scanning..." : "Scan Once"}
              </button>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                saveConfig(
                  {
                    mode: config.enabled ? "manual" : "auto",
                    enabled: !config.enabled,
                  },
                  config.enabled ? "Bot turned OFF." : "Bot turned ON."
                )
              }
              className={`group inline-flex items-center justify-center gap-2.5 pl-2 pr-5 py-2 rounded-full text-xs sm:text-sm font-bold text-white transition cursor-pointer shadow-[0_12px_28px_-14px_rgba(11,13,17,0.45)] ${
                config.enabled
                  ? "bg-[#0B0D11] hover:bg-red-600"
                  : "bg-[#0B0D11] hover:bg-[#1A202E]"
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  config.enabled
                    ? "bg-red-500/90 text-white"
                    : "bg-[#6495ED] group-hover:bg-[#4A7CE0] text-white"
                }`}
              >
                <Power className="w-3.5 h-3.5" />
              </span>
              {config.enabled ? "Turn Bot OFF" : "Turn Bot ON"}
            </button>
          </div>
        </div>

        {/* Crisp 3-Stat Overview Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
          <div className="rounded-2xl bg-[#F4F6FB] px-4 py-3">
            <div className="text-[11px] font-medium text-[#5C6475]">Today&apos;s P&amp;L</div>
            <div
              className={`font-mono-num text-sm sm:text-base font-extrabold mt-0.5 ${
                dailyRisk.realizedPnl >= 0 ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {formatUsd(dailyRisk.realizedPnl, true)}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F6FB] px-4 py-3">
            <div className="text-[11px] font-medium text-[#5C6475]">Open Trades</div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#0B0D11] mt-0.5">
              {openScalps.length}
            </div>
          </div>

          <div className="rounded-2xl bg-[#EEF3FD]/75 px-4 py-3">
            <div className="text-[11px] font-medium text-[#4A7CE0]">Daily Safety Left</div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#0B0D11] mt-0.5">
              {formatUsd(dailySafetyLeft)}
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#EEF3FD] border border-[#6495ED]/30 text-xs font-semibold text-[#0B0D11]">
          {notice}
        </div>
      )}

      {/* Simple 2-Column Workspace: 3 Easy Steps (Left) + Open Trades & Activity (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: 3 Easy Rules */}
        <div className="lg:col-span-5 bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
          {/* Step 1: Speed */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-[#0B0D11]">1. Speed</div>
            <div className="grid grid-cols-3 gap-2">
              {SPEEDS.map((st) => {
                const selected = (config.strategy || "balanced") === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setConfig({ ...config, strategy: st.key })}
                    className={`px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      selected
                        ? "bg-[#EEF3FD]/90 border-[#6495ED]"
                        : "bg-[#F4F6FB] border-[#E6E9F0] hover:border-[#CFD6E4]"
                    }`}
                  >
                    <div className="text-xs font-bold text-[#0B0D11]">{st.label}</div>
                    <div className="text-[10px] text-[#5C6475] mt-0.5">{st.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Daily Safety Limit */}
          <div className="space-y-2.5 pt-1 border-t border-[#F1F3F8]">
            <label htmlFor="bot-daily-loss" className="block text-xs font-extrabold text-[#0B0D11]">
              2. Stop bot if daily loss hits ($)
            </label>

            <div className="flex items-center gap-2">
              <input
                id="bot-daily-loss"
                type="number"
                min={10}
                max={100000}
                step={10}
                value={config.daily_loss_limit}
                onChange={(e) =>
                  setConfig({ ...config, daily_loss_limit: Number(e.target.value) })
                }
                className="w-28 px-3.5 py-2 font-mono-num text-sm font-bold bg-[#F4F6FB] border border-[#E6E9F0] rounded-2xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
              />
              <div className="flex flex-wrap gap-1.5">
                {LOSS_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setConfig({ ...config, daily_loss_limit: amt })}
                    className={`px-3 py-1.5 rounded-full font-mono-num text-[11px] font-bold border transition cursor-pointer ${
                      config.daily_loss_limit === amt
                        ? "bg-[#0B0D11] text-white border-[#0B0D11]"
                        : "bg-[#F4F6FB] text-[#5C6475] border-[#E6E9F0]"
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#5C6475]">
                <span>Used today</span>
                <span className="font-mono-num font-bold text-[#0B0D11]">
                  {formatUsd(dailyLossUsed)} / {formatUsd(config.daily_loss_limit)}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#E3E7F0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    lossPct >= 85 ? "bg-red-600" : "bg-[#6495ED]"
                  }`}
                  style={{ width: `${Math.max(lossPct, 2)}%` }}
                />
              </div>
            </div>

            {/* Simple Profit Protection Toggle */}
            <button
              type="button"
              onClick={() => setConfig({ ...config, trailing_stop: !(config.trailing_stop !== false) })}
              className="w-full flex items-center justify-between pt-2 cursor-pointer"
            >
              <div className="text-left">
                <div className="text-xs font-bold text-[#0B0D11]">Protect profits automatically</div>
                <div className="text-[11px] text-[#5C6475]">
                  Moves Stop Loss into profit once halfway to target
                </div>
              </div>
              <span
                className={`w-10 h-5.5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                  config.trailing_stop !== false ? "bg-[#6495ED] justify-end" : "bg-[#DCE1EC] justify-start"
                }`}
              >
                <span className="w-4.5 h-4.5 rounded-full bg-white shadow-xs block" />
              </span>
            </button>

            {/* Optional Advanced Sizing Controls */}
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4A7CE0] hover:underline pt-1 cursor-pointer"
            >
              <span>Advanced limits</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
              />
            </button>

            {showAdvanced && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label htmlFor="bot-risk-pct" className="block text-[11px] font-semibold text-[#5C6475] mb-1">
                    Risk per trade (%)
                  </label>
                  <input
                    id="bot-risk-pct"
                    type="number"
                    min={0.25}
                    max={5}
                    step={0.25}
                    value={config.risk_per_trade_pct}
                    onChange={(e) =>
                      setConfig({ ...config, risk_per_trade_pct: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono-num text-xs font-bold bg-[#F4F6FB] border border-[#E6E9F0] rounded-2xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="bot-max-open" className="block text-[11px] font-semibold text-[#5C6475] mb-1">
                    Max open trades
                  </label>
                  <input
                    id="bot-max-open"
                    type="number"
                    min={1}
                    max={6}
                    step={1}
                    value={config.max_open_positions}
                    onChange={(e) =>
                      setConfig({ ...config, max_open_positions: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono-num text-xs font-bold bg-[#F4F6FB] border border-[#E6E9F0] rounded-2xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Markets to Trade */}
          <div className="space-y-2.5 pt-1 border-t border-[#F1F3F8]">
            <div className="text-xs font-extrabold text-[#0B0D11]">
              3. Markets to Trade ({config.allowed_markets.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quotes.map((q) => {
                const selected = config.allowed_markets.includes(q.symbol);
                return (
                  <button
                    key={q.symbol}
                    type="button"
                    onClick={() => toggleMarket(q.symbol)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      selected
                        ? "bg-[#EEF3FD] text-[#4A7CE0] border-[#6495ED]"
                        : "bg-white text-[#5C6475] border-[#E6E9F0] hover:border-[#CFD6E4]"
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    {q.symbol}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => saveConfig(config, "Bot rules saved.")}
            className="w-full py-2.5 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-xs font-bold transition disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Rules"}
          </button>
        </div>

        {/* Right Column: Open Trades + Live Activity */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[#0B0D11]">
                  Open Bot Trades ({openScalps.length})
                </span>
                {openScalps.length > 0 && (
                  <span
                    className={`font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      openBotPnl >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                    }`}
                  >
                    {formatUsd(openBotPnl, true)}
                  </span>
                )}
              </div>

              {openScalps.length > 0 && (
                <button
                  type="button"
                  disabled={flattening}
                  onClick={handleCloseAll}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-red-50 text-[#5C6475] hover:text-red-700 border border-[#E6E9F0] text-[11px] font-bold transition cursor-pointer"
                >
                  <XCircle className="w-3 h-3" />
                  Close All
                </button>
              )}
            </div>

            {openScalps.length === 0 ? (
              <div className="py-5 text-center text-xs text-[#5C6475] bg-[#F4F6FB] rounded-2xl">
                {config.enabled
                  ? "Watching selected markets for the next setup..."
                  : "No open bot trades right now."}
              </div>
            ) : (
              <div className="divide-y divide-[#F1F3F8]">
                {openScalps.map((s) => {
                  const dec = getDecimalsForSymbol(s.symbol);
                  const pnl = s.unrealized_pnl ?? 0;
                  const isBuy = s.direction === "BUY";
                  return (
                    <div
                      key={s.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isBuy ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                          }`}
                        >
                          {isBuy ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-[#0B0D11]">{s.symbol}</span>
                            <span className="font-mono-num text-[11px] text-[#5C6475]">
                              {formatUsd(s.size_usd)}
                            </span>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#5C6475] truncate">
                            In {formatPrice(s.entry_price, dec)} • SL {formatPrice(s.stop_loss, dec)} • TP{" "}
                            {formatPrice(s.take_profit, dec)}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono-num text-xs font-extrabold ${
                            pnl >= 0 ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {formatUsd(pnl, true)}
                        </div>
                        <div className="font-mono-num text-[10px] text-[#5C6475]">
                          {formatPrice(s.current_price, dec)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-4 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[#0B0D11]">Recent Activity</span>
                {config.enabled && (
                  <span className="w-2 h-2 rounded-full bg-[#6495ED] animate-pulse" />
                )}
              </div>

              <button
                type="button"
                onClick={() => setTradesOnly((v) => !v)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  tradesOnly
                    ? "bg-[#0B0D11] text-white border-[#0B0D11]"
                    : "bg-[#F4F6FB] text-[#5C6475] border-[#E6E9F0]"
                }`}
              >
                Trades only
              </button>
            </div>

            {visibleLogs.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0] flex items-center justify-center mx-auto text-[#6495ED]">
                  <Zap className="w-4 h-4" />
                </div>
                <p className="text-xs text-[#5C6475]">
                  {config.enabled
                    ? "Waiting for the first trade signal..."
                    : "Turn the bot on to see live activity."}
                </p>
              </div>
            ) : (
              <div className="relative pl-5 max-h-[380px] overflow-y-auto space-y-3 pr-1">
                <div
                  aria-hidden="true"
                  className="absolute left-[7px] top-2 bottom-2 w-px bg-[#ECEFF6]"
                />

                {visibleLogs.slice(0, 20).map((entry) => {
                  const badge = parseSimpleLogBadge(entry);
                  const dotColor =
                    badge.tone === "green"
                      ? "bg-emerald-500 ring-emerald-100"
                      : badge.tone === "blue"
                      ? "bg-[#6495ED] ring-[#EEF3FD]"
                      : badge.tone === "amber"
                      ? "bg-amber-500 ring-amber-100"
                      : "bg-[#0B0D11] ring-[#ECEFF6]";
                  const pillStyle =
                    badge.tone === "green"
                      ? "bg-emerald-50 text-emerald-700"
                      : badge.tone === "blue"
                      ? "bg-[#EEF3FD] text-[#4A7CE0]"
                      : badge.tone === "amber"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-[#F4F6FB] text-[#5C6475]";

                  return (
                    <div key={entry.id} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full ring-4 ${dotColor} flex items-center justify-center`}
                      >
                        {badge.tone === "amber" ? (
                          <ShieldAlert className="w-2 h-2 text-white" />
                        ) : null}
                      </span>

                      <div className="rounded-2xl bg-[#F4F6FB] border border-[#EAEEF6] px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${pillStyle}`}>
                            {badge.tag}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#7D869A]">
                            {formatRelativeTime(entry.created_at)}
                          </span>
                        </div>
                        <p className="text-xs text-[#0B0D11] leading-relaxed font-medium">
                          {entry.message}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
