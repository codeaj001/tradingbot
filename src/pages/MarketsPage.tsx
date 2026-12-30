import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Star,
  ScanLine,
  Layers,
  Plus,
  X,
  Send,
  Sparkles,
  Newspaper,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from "lucide-react";
import {
  apiFetch,
  type Candle,
  type CopilotNewsItem,
  type CopilotProposedTrade,
  type CopilotResponse,
  type MarketQuote,
  type PaperTrade,
  type TradeIdea,
} from "../lib/api";
import { formatPrice, formatUsd, getDecimalsForSymbol } from "../lib/format";
import { LiveChart, type ChartTradeLevels } from "../components/LiveChart";
import { ChatMarkdown } from "../components/ChatMarkdown";

interface MarketsPageProps {
  quotes: MarketQuote[];
  watchlist: string[];
  onToggleWatchlist: (symbol: string) => void;
  openTrades: PaperTrade[];
  onRefreshTrades: () => void;
  onOpenTradeTicket: (quote: MarketQuote, idea?: TradeIdea | null) => void;
  executionMode?: "practice" | "live";
  refreshNonce?: number;
}

interface CopilotChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  proposedTrade?: CopilotProposedTrade | null;
  executionStatus?: "none" | "ready_to_adjust" | "executed" | "blocked";
  executionError?: string | null;
  executedPrice?: number | null;
  aiPowered?: boolean;
}

const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
type FilterTab = "all" | "watchlist" | "commodities" | "crypto" | "forex" | "indices";

const QUICK_PROMPTS: Array<{ label: string; prompt: string }> = [
  { label: "Chart read", prompt: "What's happening on this chart?" },
  { label: "News impact", prompt: "Check news impact for this market" },
  { label: "Build setup", prompt: "Propose a trade setup" },
  { label: "Execute", prompt: "Execute this trade" },
];

function computeDefaultLevels(
  quote: MarketQuote,
  direction: "BUY" | "SELL" = "BUY"
): ChartTradeLevels {
  const decimals = quote.decimals;
  const round = (n: number) => Number(n.toFixed(decimals));
  const entry = round(direction === "BUY" ? quote.ask : quote.bid);
  const stopDist = Math.max(entry * 0.004, 1 / Math.pow(10, decimals));
  const tpDist = Math.max(entry * 0.008, 2 / Math.pow(10, decimals));
  return {
    direction,
    entry,
    stopLoss: round(direction === "BUY" ? entry - stopDist : entry + stopDist),
    takeProfit: round(direction === "BUY" ? entry + tpDist : entry - tpDist),
  };
}

export function MarketsPage({
  quotes,
  watchlist,
  onToggleWatchlist,
  openTrades,
  onRefreshTrades,
  onOpenTradeTicket,
  executionMode = "practice",
  refreshNonce = 0,
}: MarketsPageProps) {
  const [selectedSymbol, setSelectedSymbol] = useState("XAU/USD");
  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]>("15m");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [activeIdea, setActiveIdea] = useState<TradeIdea | null>(null);
  const [tradeLevels, setTradeLevels] = useState<ChartTradeLevels | null>(null);
  const [orderSizeUsd, setOrderSizeUsd] = useState("500");

  const [scanning, setScanning] = useState<"scan" | "mtf" | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  // Side-by-side AI Copilot state
  const [mobilePane, setMobilePane] = useState<"chart" | "copilot">("chart");
  const [copilotExecMode, setCopilotExecMode] = useState<"adjust" | "auto">("adjust");
  const [copilotNews, setCopilotNews] = useState<CopilotNewsItem[]>([]);
  const [copilotMessages, setCopilotMessages] = useState<CopilotChatEntry[]>([]);
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotSending, setCopilotSending] = useState(false);
  const [hasNewCopilotPlan, setHasNewCopilotPlan] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const initializedSymbolRef = useRef<string | null>(null);

  const selectedQuote = quotes.find((q) => q.symbol === selectedSymbol) || quotes[0] || null;
  const decimals = selectedQuote?.decimals ?? getDecimalsForSymbol(selectedSymbol);

  const loadCandles = useCallback(async (sym: string, tf: string) => {
    try {
      const res = await apiFetch<{ candles: Candle[] }>(
        `/api/markets/candles?symbol=${encodeURIComponent(sym)}&tf=${tf}`
      );
      setCandles(res.candles);
    } catch {
      // keep existing candles
    }
  }, []);

  const loadCopilotContext = useCallback(async (sym: string) => {
    try {
      const res = await apiFetch<{
        news: CopilotNewsItem[];
        messages: Array<{
          id: string;
          role: "user" | "assistant";
          content: string;
          created_at: string;
        }>;
      }>(`/api/analysis/copilot/context?symbol=${encodeURIComponent(sym)}`);
      setCopilotNews(res.news ?? []);
      setCopilotMessages(res.messages ?? []);
    } catch {
      // keep empty state cleanly
    }
  }, []);

  useEffect(() => {
    loadCandles(selectedSymbol, timeframe);
  }, [selectedSymbol, timeframe, refreshNonce, loadCandles]);

  useEffect(() => {
    loadCopilotContext(selectedSymbol);
  }, [selectedSymbol, refreshNonce, loadCopilotContext]);

  useEffect(() => {
    if (!selectedQuote) return;
    if (initializedSymbolRef.current !== selectedQuote.symbol) {
      initializedSymbolRef.current = selectedQuote.symbol;
      setTradeLevels(computeDefaultLevels(selectedQuote, "BUY"));
      setOrderNotice(null);
    }
  }, [selectedQuote]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [copilotMessages.length, mobilePane]);

  const handleSelectSymbol = (sym: string) => {
    if (sym === selectedSymbol) return;
    initializedSymbolRef.current = null;
    setSelectedSymbol(sym);
    setActiveIdea(null);
    setTradeLevels(null);
    setOrderNotice(null);
    setHasNewCopilotPlan(false);
  };

  const handleScanChart = async () => {
    setScanning("scan");
    setOrderNotice(null);
    try {
      const res = await apiFetch<{ idea: TradeIdea }>("/api/analysis/scan", {
        method: "POST",
        body: JSON.stringify({ symbol: selectedSymbol, timeframe }),
      });
      setActiveIdea(res.idea);
      setTradeLevels({
        direction: res.idea.direction,
        entry: res.idea.entry_price,
        stopLoss: res.idea.stop_loss,
        takeProfit: res.idea.take_profit,
      });
    } finally {
      setScanning(null);
    }
  };

  const handleMultiTimeframe = async () => {
    setScanning("mtf");
    setOrderNotice(null);
    try {
      const res = await apiFetch<{ idea: TradeIdea }>("/api/analysis/multi-timeframe", {
        method: "POST",
        body: JSON.stringify({ symbol: selectedSymbol }),
      });
      setActiveIdea(res.idea);
      setTradeLevels({
        direction: res.idea.direction,
        entry: res.idea.entry_price,
        stopLoss: res.idea.stop_loss,
        takeProfit: res.idea.take_profit,
      });
    } finally {
      setScanning(null);
    }
  };

  const roundPrice = (n: number) => Number(n.toFixed(decimals));

  const switchDirection = (dir: "BUY" | "SELL") => {
    if (!tradeLevels) {
      if (selectedQuote) setTradeLevels(computeDefaultLevels(selectedQuote, dir));
      return;
    }
    if (tradeLevels.direction === dir) return;

    const entry = selectedQuote
      ? roundPrice(dir === "BUY" ? selectedQuote.ask : selectedQuote.bid)
      : tradeLevels.entry;
    const stopDist = Math.max(
      1 / Math.pow(10, decimals),
      Math.abs(tradeLevels.entry - tradeLevels.stopLoss)
    );
    const tpDist = Math.max(
      2 / Math.pow(10, decimals),
      Math.abs(tradeLevels.takeProfit - tradeLevels.entry)
    );

    setTradeLevels({
      direction: dir,
      entry,
      stopLoss: roundPrice(dir === "BUY" ? entry - stopDist : entry + stopDist),
      takeProfit: roundPrice(dir === "BUY" ? entry + tpDist : entry - tpDist),
    });
    setOrderNotice(null);
  };

  const nudgeLevel = (field: "entry" | "stopLoss" | "takeProfit", dir: -1 | 1) => {
    if (!tradeLevels) return;
    const base = tradeLevels[field] || selectedQuote?.price || 1;
    const step = Math.max(1 / Math.pow(10, decimals), base * 0.0005);
    const updated = roundPrice(base + dir * step);
    setTradeLevels({ ...tradeLevels, [field]: updated });
    setOrderNotice(null);
  };

  const updateLevelValue = (field: "entry" | "stopLoss" | "takeProfit", raw: string) => {
    if (!tradeLevels) return;
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    setTradeLevels({ ...tradeLevels, [field]: num });
    setOrderNotice(null);
  };

  const handleExecuteFromChart = async (overrideLevels?: {
    direction: "BUY" | "SELL";
    stopLoss: number;
    takeProfit: number;
    ideaId?: string;
  }) => {
    const levels = overrideLevels || tradeLevels;
    if (!levels) return;
    setPlacingOrder(true);
    setOrderNotice(null);
    try {
      const res = await apiFetch<{ trade: PaperTrade }>("/api/trades/open", {
        method: "POST",
        body: JSON.stringify({
          symbol: selectedSymbol,
          direction: levels.direction,
          sizeUsd: Math.max(25, Number(orderSizeUsd) || 500),
          stopLoss: levels.stopLoss,
          takeProfit: levels.takeProfit,
          ideaId: overrideLevels?.ideaId ?? activeIdea?.id,
        }),
      });
      onRefreshTrades();
      setOrderNotice({
        type: "ok",
        text: `${executionMode === "live" ? "Live" : "Practice"} ${res.trade.direction} @ ${formatPrice(
          res.trade.entry_price,
          decimals
        )}`,
      });
    } catch (err) {
      setOrderNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Could not execute trade",
      });
    } finally {
      setPlacingOrder(false);
    }
  };

  const sendCopilotPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || copilotSending) return;
    setCopilotSending(true);
    setCopilotInput("");

    setCopilotMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: "user",
        content: clean,
        created_at: new Date().toISOString(),
      },
    ]);

    try {
      const res = await apiFetch<CopilotResponse>("/api/analysis/copilot", {
        method: "POST",
        body: JSON.stringify({
          symbol: selectedSymbol,
          timeframe,
          message: clean,
          executionPreference: copilotExecMode,
          sizeUsd: Math.max(25, Number(orderSizeUsd) || 500),
          currentLevels: tradeLevels ?? undefined,
        }),
      });

      if (res.news?.length) {
        setCopilotNews(res.news);
      }

      if (res.proposedTrade) {
        setTradeLevels({
          direction: res.proposedTrade.direction,
          entry: res.proposedTrade.entry_price,
          stopLoss: res.proposedTrade.stop_loss,
          takeProfit: res.proposedTrade.take_profit,
        });
        setHasNewCopilotPlan(true);
      }

      if (res.executedTrade) {
        onRefreshTrades();
        setOrderNotice({
          type: "ok",
          text: `AI ${res.executionMode === "live" ? "Live" : "Practice"} ${res.executedTrade.direction} @ ${formatPrice(
            res.executedTrade.entry_price,
            decimals
          )}`,
        });
      } else if (res.executionStatus === "blocked" && res.executionError) {
        setOrderNotice({ type: "err", text: res.executionError });
      }

      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          created_at: new Date().toISOString(),
          proposedTrade: res.proposedTrade,
          executionStatus: res.executionStatus,
          executionError: res.executionError,
          executedPrice: res.executedTrade?.entry_price ?? null,
          aiPowered: res.aiPowered,
        },
      ]);
    } catch (err) {
      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: err instanceof Error ? err.message : "Could not reach AI Copilot.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setCopilotSending(false);
    }
  };

  const handleCopilotSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendCopilotPrompt(copilotInput);
  };

  const handleClearCopilot = async () => {
    if (copilotMessages.length === 0 || copilotSending) return;
    await apiFetch(`/api/analysis/copilot/messages?symbol=${encodeURIComponent(selectedSymbol)}`, {
      method: "DELETE",
    }).catch(() => {});
    setCopilotMessages([]);
  };

  const handleCloseTrade = async (id: string) => {
    setClosingId(id);
    try {
      await apiFetch(`/api/trades/${id}/close`, { method: "POST" });
      onRefreshTrades();
    } finally {
      setClosingId(null);
    }
  };

  const filteredQuotes = quotes.filter((q) => {
    if (filter === "watchlist") return watchlist.includes(q.symbol);
    if (filter === "all") return true;
    return q.assetClass === filter;
  });

  const sizeNum = Math.max(25, Number(orderSizeUsd) || 500);
  const riskUsd =
    tradeLevels && tradeLevels.entry > 0
      ? (Math.abs(tradeLevels.entry - tradeLevels.stopLoss) / tradeLevels.entry) * sizeNum
      : 0;
  const rewardUsd =
    tradeLevels && tradeLevels.entry > 0
      ? (Math.abs(tradeLevels.takeProfit - tradeLevels.entry) / tradeLevels.entry) * sizeNum
      : 0;
  const rrRatio = riskUsd > 0 ? (rewardUsd / riskUsd).toFixed(2) : "—";

  const isBuy = tradeLevels?.direction !== "SELL";
  const levelsValid = tradeLevels
    ? isBuy
      ? tradeLevels.stopLoss < tradeLevels.entry && tradeLevels.takeProfit > tradeLevels.entry
      : tradeLevels.stopLoss > tradeLevels.entry && tradeLevels.takeProfit < tradeLevels.entry
    : false;

  const totalOpenPnl = openTrades.reduce((acc, t) => acc + (t.unrealized_pnl ?? 0), 0);

  const ticketPrefill: TradeIdea | null =
    activeIdea ||
    (tradeLevels
      ? {
          id: "",
          source: "scan",
          symbol: selectedSymbol,
          timeframe,
          direction: tradeLevels.direction,
          entry_price: tradeLevels.entry,
          stop_loss: tradeLevels.stopLoss,
          take_profit: tradeLevels.takeProfit,
          win_probability: 60,
          risk_reward: Number(rrRatio) || 1.8,
          rationale: "Custom adjusted chart levels",
          status: "active",
          created_at: new Date().toISOString(),
        }
      : null);

  return (
    <div className="flex flex-col gap-2.5 min-w-0 lg:flex-1 lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* Row 1: Ultra-Compact Single-Line Market Bar */}
      <div className="shrink-0 flex flex-col lg:flex-row lg:items-center gap-2 min-w-0">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                ["all", "All"],
                ["watchlist", "Saved"],
                ["commodities", "Gold"],
                ["crypto", "Crypto"],
                ["forex", "Forex"],
                ["indices", "Indices"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition cursor-pointer ${
                  filter === key
                    ? "bg-[#0B0D11] text-white"
                    : "bg-white text-[#5C6475] border border-[#E6E9F0] hover:text-[#0B0D11]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Mobile Chart vs AI Switch */}
          <div className="lg:hidden inline-flex bg-white p-0.5 rounded-full border border-[#E6E9F0] shrink-0">
            <button
              type="button"
              onClick={() => setMobilePane("chart")}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                mobilePane === "chart" ? "bg-[#0B0D11] text-white" : "text-[#5C6475]"
              }`}
            >
              Chart
            </button>
            <button
              type="button"
              onClick={() => {
                setMobilePane("copilot");
                setHasNewCopilotPlan(false);
              }}
              className={`relative px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                mobilePane === "copilot" ? "bg-[#6495ED] text-white" : "text-[#5C6475]"
              }`}
            >
              AI Copilot
              {hasNewCopilotPlan && mobilePane !== "copilot" && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#6495ED]" />
              )}
            </button>
          </div>
        </div>

        {/* Single-Line Scrollable Ticker Chips */}
        <div className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar">
          {filteredQuotes.map((q) => {
            const selected = q.symbol === selectedSymbol;
            const watched = watchlist.includes(q.symbol);
            const up = q.changePct24h >= 0;
            return (
              <div
                key={q.symbol}
                onClick={() => handleSelectSymbol(q.symbol)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectSymbol(q.symbol);
                  }
                }}
                className={`px-3 py-1.5 rounded-full border shrink-0 flex items-center gap-2 transition cursor-pointer ${
                  selected
                    ? "bg-[#0B0D11] text-white border-[#0B0D11]"
                    : "bg-white text-[#0B0D11] border-[#E6E9F0] hover:border-[#6495ED]"
                }`}
              >
                <button
                  type="button"
                  aria-label={`Watch ${q.symbol}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWatchlist(q.symbol);
                  }}
                  className="cursor-pointer shrink-0"
                >
                  <Star
                    className={`w-3 h-3 ${
                      watched
                        ? "fill-[#6495ED] text-[#6495ED]"
                        : selected
                        ? "text-white/40"
                        : "text-[#AEB7C9]"
                    }`}
                  />
                </button>
                <span className="text-[11px] font-bold whitespace-nowrap">{q.symbol}</span>
                <span className="font-mono-num text-[11px] font-semibold whitespace-nowrap opacity-90">
                  {formatPrice(q.price, q.decimals)}
                </span>
                <span
                  className={`font-mono-num text-[10px] font-bold whitespace-nowrap ${
                    up
                      ? selected
                        ? "text-emerald-400"
                        : "text-emerald-600"
                      : selected
                      ? "text-red-400"
                      : "text-red-600"
                  }`}
                >
                  {up ? "+" : ""}
                  {q.changePct24h.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Full-Height 12-Column Side-by-Side Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* LEFT PANE: Chart Card + Open Positions Dock */}
        <div
          className={`lg:col-span-8 min-w-0 lg:h-full lg:min-h-0 flex flex-col gap-2.5 ${
            mobilePane === "chart" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Main Chart + Inline Level Controls Card */}
          <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-3 sm:p-3.5 flex flex-col gap-2 lg:flex-1 lg:min-h-0 shadow-[0_12px_36px_-24px_rgba(11,13,17,0.09)]">
            {/* Compact Single-Row Toolbar */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-[#0B0D11] whitespace-nowrap">
                  {selectedQuote?.symbol || selectedSymbol}
                </h1>
                {selectedQuote && (
                  <>
                    <span className="font-mono-num text-base sm:text-lg font-extrabold text-[#0B0D11]">
                      {formatPrice(selectedQuote.price, decimals)}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] font-bold ${
                        selectedQuote.changePct24h >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {selectedQuote.changePct24h >= 0 ? "+" : ""}
                      {selectedQuote.changePct24h.toFixed(2)}%
                    </span>
                    <span
                      title={`Price feed: ${selectedQuote.source}`}
                      className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedQuote.source !== "simulated"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#F4F6FB] text-[#5C6475]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          selectedQuote.source !== "simulated"
                            ? "bg-emerald-500 animate-pulse"
                            : "bg-[#AEB7C9]"
                        }`}
                      />
                      {selectedQuote.source !== "simulated" ? "Live" : "Sim"}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 py-1 rounded-full text-[11px] font-bold uppercase transition cursor-pointer ${
                      timeframe === tf
                        ? "bg-[#0B0D11] text-white"
                        : "text-[#5C6475] hover:bg-[#F4F6FB] hover:text-[#0B0D11]"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {selectedQuote && tradeLevels && (
                  <button
                    type="button"
                    aria-label="Sync price"
                    title="Reset levels to live market price"
                    onClick={() => {
                      setTradeLevels(computeDefaultLevels(selectedQuote, tradeLevels.direction));
                      setOrderNotice(null);
                    }}
                    className="p-1.5 rounded-full text-[#5C6475] hover:text-[#0B0D11] hover:bg-[#F4F6FB] border border-[#E6E9F0] transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={scanning !== null}
                  onClick={handleScanChart}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EEF3FD] hover:bg-[#DFE9FB] text-[#4A7CE0] text-[11px] font-bold transition disabled:opacity-60 cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  {scanning === "scan" ? "..." : "Scan"}
                </button>
                <button
                  type="button"
                  disabled={scanning !== null}
                  onClick={handleMultiTimeframe}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#6495ED] hover:bg-[#4A7CE0] text-white text-[11px] font-bold transition disabled:opacity-60 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {scanning === "mtf" ? "..." : "Multi-TF"}
                </button>
                {selectedQuote && (
                  <button
                    type="button"
                    onClick={() => onOpenTradeTicket(selectedQuote, ticketPrefill)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ticket
                  </button>
                )}
              </div>
            </div>

            {/* Flexible Draggable Chart */}
            <div className="lg:flex-1 lg:min-h-[220px]">
              <LiveChart
                candles={candles}
                decimals={decimals}
                livePrice={selectedQuote?.price}
                levels={tradeLevels}
                onLevelsChange={setTradeLevels}
              />
            </div>

            {/* Slim Single-Line Scan / Order Notice (zero tall card overflow) */}
            {(activeIdea || orderNotice || !levelsValid) && (
              <div className="shrink-0 space-y-1">
                {activeIdea && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#EEF3FD]/70 border border-[#6495ED]/25 text-[11px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-bold shrink-0 ${
                          activeIdea.direction === "BUY" ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {activeIdea.direction} · {activeIdea.win_probability}% ({activeIdea.risk_reward}R)
                      </span>
                      <span className="text-[#5C6475] truncate">{activeIdea.rationale}</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss scan summary"
                      onClick={() => setActiveIdea(null)}
                      className="text-[#5C6475] hover:text-[#0B0D11] shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {!levelsValid && tradeLevels && (
                  <p className="text-[11px] font-semibold text-red-600 px-1">
                    {isBuy
                      ? "BUY requires Stop Loss below Entry and Take Profit above Entry."
                      : "SELL requires Stop Loss above Entry and Take Profit below Entry."}
                  </p>
                )}

                {orderNotice && (
                  <div
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-[11px] font-semibold ${
                      orderNotice.type === "ok"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {orderNotice.type === "ok" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {orderNotice.text}
                    </span>
                    <button
                      type="button"
                      aria-label="Dismiss notice"
                      onClick={() => setOrderNotice(null)}
                      className="shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Ultra-Clean Compact Levels & Execute Controls */}
            {tradeLevels && (
              <div className="shrink-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex bg-[#F4F6FB] p-0.5 rounded-full border border-[#E6E9F0]">
                      <button
                        type="button"
                        onClick={() => switchDirection("BUY")}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                          isBuy ? "bg-emerald-600 text-white" : "text-[#5C6475]"
                        }`}
                      >
                        BUY
                      </button>
                      <button
                        type="button"
                        onClick={() => switchDirection("SELL")}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                          !isBuy ? "bg-red-600 text-white" : "text-[#5C6475]"
                        }`}
                      >
                        SELL
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-[#F4F6FB] border border-[#E6E9F0] rounded-full px-2.5 py-1">
                      <label htmlFor="chart-order-size" className="text-[11px] font-semibold text-[#5C6475]">
                        $
                      </label>
                      <input
                        id="chart-order-size"
                        aria-label="Order size USD"
                        type="number"
                        min={25}
                        max={100000}
                        step={25}
                        value={orderSizeUsd}
                        onChange={(e) => setOrderSizeUsd(e.target.value)}
                        className="w-14 font-mono-num text-[11px] font-bold text-[#0B0D11] bg-transparent focus:outline-none"
                      />
                    </div>

                    <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EEF3FD] text-[#4A7CE0] whitespace-nowrap shrink-0">
                      R:R 1:{rrRatio}
                    </span>

                    <span className="hidden sm:inline font-mono-num text-[11px] text-[#5C6475] whitespace-nowrap">
                      <span className="text-red-600">-{formatUsd(riskUsd)}</span>
                      {" / "}
                      <span className="text-emerald-700">+{formatUsd(rewardUsd)}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={placingOrder || !levelsValid}
                    onClick={() => handleExecuteFromChart()}
                    className={`w-full sm:w-auto px-4 py-1.5 rounded-full text-xs font-bold text-white transition disabled:opacity-50 cursor-pointer ${
                      executionMode === "live"
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-[#0B0D11] hover:bg-[#1E2433]"
                    }`}
                  >
                    {placingOrder
                      ? "Placing..."
                      : `Execute ${executionMode === "live" ? "LIVE " : ""}${tradeLevels.direction}`}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#EEF3FD]/55 border border-[#6495ED]/40 px-2 py-1.5">
                    <span className="text-[11px] font-bold text-[#4A7CE0] shrink-0">Entry</span>
                    <button
                      type="button"
                      aria-label="Decrease entry price"
                      onClick={() => nudgeLevel("entry", -1)}
                      className="w-6 h-6 rounded-md bg-white border border-[#DCE6FA] text-xs font-bold text-[#0B0D11] hover:bg-[#EEF3FD] cursor-pointer shrink-0"
                    >
                      -
                    </button>
                    <input
                      aria-label="Entry price"
                      type="number"
                      step="any"
                      value={tradeLevels.entry}
                      onChange={(e) => updateLevelValue("entry", e.target.value)}
                      className="w-full min-w-0 text-center font-mono-num text-xs font-bold text-[#0B0D11] bg-white border border-[#DCE6FA] rounded-md py-0.5 focus:outline-none focus:border-[#6495ED]"
                    />
                    <button
                      type="button"
                      aria-label="Increase entry price"
                      onClick={() => nudgeLevel("entry", 1)}
                      className="w-6 h-6 rounded-md bg-white border border-[#DCE6FA] text-xs font-bold text-[#0B0D11] hover:bg-[#EEF3FD] cursor-pointer shrink-0"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl bg-red-50/45 border border-red-200 px-2 py-1.5">
                    <span className="text-[11px] font-bold text-red-700 whitespace-nowrap shrink-0">
                      Stop Loss
                    </span>
                    <button
                      type="button"
                      aria-label="Decrease stop loss"
                      onClick={() => nudgeLevel("stopLoss", -1)}
                      className="w-6 h-6 rounded-md bg-white border border-red-200 text-xs font-bold text-[#0B0D11] hover:bg-red-50 cursor-pointer shrink-0"
                    >
                      -
                    </button>
                    <input
                      aria-label="Stop loss price"
                      type="number"
                      step="any"
                      value={tradeLevels.stopLoss}
                      onChange={(e) => updateLevelValue("stopLoss", e.target.value)}
                      className="w-full min-w-0 text-center font-mono-num text-xs font-bold text-[#0B0D11] bg-white border border-red-200 rounded-md py-0.5 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      aria-label="Increase stop loss"
                      onClick={() => nudgeLevel("stopLoss", 1)}
                      className="w-6 h-6 rounded-md bg-white border border-red-200 text-xs font-bold text-[#0B0D11] hover:bg-red-50 cursor-pointer shrink-0"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50/45 border border-emerald-200 px-2 py-1.5">
                    <span className="text-[11px] font-bold text-emerald-700 whitespace-nowrap shrink-0">
                      Take Profit
                    </span>
                    <button
                      type="button"
                      aria-label="Decrease take profit"
                      onClick={() => nudgeLevel("takeProfit", -1)}
                      className="w-6 h-6 rounded-md bg-white border border-emerald-200 text-xs font-bold text-[#0B0D11] hover:bg-emerald-50 cursor-pointer shrink-0"
                    >
                      -
                    </button>
                    <input
                      aria-label="Take profit price"
                      type="number"
                      step="any"
                      value={tradeLevels.takeProfit}
                      onChange={(e) => updateLevelValue("takeProfit", e.target.value)}
                      className="w-full min-w-0 text-center font-mono-num text-xs font-bold text-[#0B0D11] bg-white border border-emerald-200 rounded-md py-0.5 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      aria-label="Increase take profit"
                      onClick={() => nudgeLevel("takeProfit", 1)}
                      className="w-6 h-6 rounded-md bg-white border border-emerald-200 text-xs font-bold text-[#0B0D11] hover:bg-emerald-50 cursor-pointer shrink-0"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Compact Open Positions Dock (always visible without scrolling) */}
          <div className="shrink-0 bg-white border border-[#E6E9F0]/90 rounded-[22px] px-3.5 py-2.5 flex flex-col lg:max-h-[112px] shadow-[0_12px_36px_-24px_rgba(11,13,17,0.09)]">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <h2 className="text-xs font-extrabold text-[#0B0D11]">
                Open Positions ({openTrades.length})
              </h2>
              {openTrades.length > 0 ? (
                <span
                  className={`font-mono-num text-xs font-bold ${
                    totalOpenPnl >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {formatUsd(totalOpenPnl, true)}
                </span>
              ) : (
                <span className="text-[11px] text-[#7D869A]">No open trades</span>
              )}
            </div>

            {openTrades.length > 0 && (
              <div className="mt-1.5 divide-y divide-[#F1F3F8] overflow-y-auto pr-1">
                {openTrades.map((t) => {
                  const dec = getDecimalsForSymbol(t.symbol);
                  const pnl = t.unrealized_pnl ?? 0;
                  return (
                    <div
                      key={t.id}
                      className="py-1.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                            t.direction === "BUY"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {t.direction}
                        </span>
                        <span className="font-bold text-[#0B0D11] shrink-0">{t.symbol}</span>
                        {t.mode === "live" && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase shrink-0">
                            {t.broker_provider || "Live"}
                          </span>
                        )}
                        <span className="font-mono-num text-[11px] text-[#5C6475] truncate">
                          {formatUsd(t.size_usd)} @ {formatPrice(t.entry_price, dec)} · SL{" "}
                          {formatPrice(t.stop_loss, dec)} / TP {formatPrice(t.take_profit, dec)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono-num font-bold ${
                            pnl >= 0 ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {formatUsd(pnl, true)}
                        </span>
                        <button
                          type="button"
                          disabled={closingId === t.id}
                          onClick={() => handleCloseTrade(t.id)}
                          aria-label={`Close ${t.symbol} trade`}
                          className="p-1 rounded-md bg-[#F8F9FB] hover:bg-red-50 text-[#5C6475] hover:text-red-600 border border-[#E6E9F0] transition cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Full-Height Side-by-Side AI Copilot */}
        <div
          className={`lg:col-span-4 min-w-0 lg:h-full lg:min-h-0 flex flex-col ${
            mobilePane === "copilot" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-3.5 flex flex-col gap-2.5 lg:h-full lg:min-h-0 shadow-[0_12px_36px_-24px_rgba(11,13,17,0.09)]">
            {/* Copilot Header + Adjust/Auto Toggle */}
            <div className="shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#F4F6FB] border border-[#E6E9F0] overflow-hidden flex items-center justify-center shrink-0">
                  <img
                    src="/icon-3d-copilot.jpg"
                    alt=""
                    className="w-8 h-8 object-cover scale-110"
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#0B0D11] leading-tight">
                    AI Copilot
                  </div>
                  <div className="text-[11px] text-[#5C6475] truncate">
                    {copilotExecMode === "adjust"
                      ? `${selectedSymbol} · Adjust on chart`
                      : `${selectedSymbol} · Auto execute`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {copilotMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCopilot}
                    aria-label="Clear copilot chat"
                    title="Clear thread"
                    className="p-1.5 rounded-full text-[#7D869A] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <div
                  className="inline-flex bg-[#F4F6FB] p-0.5 rounded-full border border-[#E6E9F0] shrink-0"
                  role="group"
                  aria-label="AI trade execution mode"
                >
                  <button
                    type="button"
                    onClick={() => setCopilotExecMode("adjust")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      copilotExecMode === "adjust" ? "bg-[#0B0D11] text-white" : "text-[#5C6475]"
                    }`}
                  >
                    Adjust
                  </button>
                  <button
                    type="button"
                    onClick={() => setCopilotExecMode("auto")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      copilotExecMode === "auto" ? "bg-[#6495ED] text-white" : "text-[#5C6475]"
                    }`}
                  >
                    Auto
                  </button>
                </div>
              </div>
            </div>

            {/* Slim NewsIQ Strip */}
            {copilotNews.length > 0 && (
              <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {copilotNews.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      sendCopilotPrompt(
                        `How could ${ev.title} (${ev.countdown}) affect ${selectedSymbol} right now?`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] border border-[#E6E9F0] text-[11px] shrink-0 transition cursor-pointer"
                  >
                    <Newspaper className="w-3 h-3 text-[#6495ED] shrink-0" />
                    <span className="font-semibold text-[#0B0D11] max-w-[120px] truncate">
                      {ev.title}
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-[#4A7CE0]">
                      {ev.countdown}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Internal Scrollable Chat Feed */}
            <div className="h-[340px] lg:h-auto lg:flex-1 lg:min-h-0 overflow-y-auto space-y-2.5 pr-1">
              {copilotMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-2">
                  <div className="w-8 h-8 rounded-xl bg-[#EEF3FD] text-[#4A7CE0] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-bold text-[#0B0D11]">
                    Ask AI about {selectedSymbol} or news
                  </p>
                  <p className="text-[11px] text-[#5C6475]">
                    {copilotExecMode === "adjust"
                      ? "Loads Entry, SL & TP onto the chart to review."
                      : "Executes automatically when you tell AI to trade."}
                  </p>
                </div>
              ) : (
                copilotMessages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[94%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                          isUser
                            ? "bg-[#0B0D11] text-white"
                            : "bg-[#F4F6FB] border border-[#E6E9F0] text-[#0B0D11]"
                        }`}
                      >
                        <ChatMarkdown content={msg.content} compact inverted={isUser} />

                        {msg.proposedTrade && (
                          <div className="mt-2 pt-2 border-t border-[#E6E9F0] space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span
                                className={
                                  msg.proposedTrade.direction === "BUY"
                                    ? "text-emerald-700"
                                    : "text-red-700"
                                }
                              >
                                {msg.proposedTrade.direction} {msg.proposedTrade.symbol}
                              </span>
                              <span className="font-mono-num text-[#4A7CE0]">
                                {msg.proposedTrade.win_probability}% • {msg.proposedTrade.risk_reward}R
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-1 font-mono-num text-[10px] text-[#5C6475]">
                              <div className="bg-white rounded-md px-1.5 py-1 border border-[#E6E9F0] truncate">
                                In {formatPrice(msg.proposedTrade.entry_price, decimals)}
                              </div>
                              <div className="bg-white rounded-md px-1.5 py-1 border border-red-200 text-red-700 truncate">
                                SL {formatPrice(msg.proposedTrade.stop_loss, decimals)}
                              </div>
                              <div className="bg-white rounded-md px-1.5 py-1 border border-emerald-200 text-emerald-700 truncate">
                                TP {formatPrice(msg.proposedTrade.take_profit, decimals)}
                              </div>
                            </div>

                            {msg.executionStatus === "executed" ? (
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Executed @{" "}
                                {formatPrice(
                                  msg.executedPrice ?? msg.proposedTrade.entry_price,
                                  decimals
                                )}
                              </div>
                            ) : msg.executionStatus === "blocked" && msg.executionError ? (
                              <div className="text-[11px] font-semibold text-red-600">
                                {msg.executionError}
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTradeLevels({
                                      direction: msg.proposedTrade!.direction,
                                      entry: msg.proposedTrade!.entry_price,
                                      stopLoss: msg.proposedTrade!.stop_loss,
                                      takeProfit: msg.proposedTrade!.take_profit,
                                    });
                                    setMobilePane("chart");
                                  }}
                                  className="flex-1 py-1 px-2 rounded-lg bg-white hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-[11px] font-bold cursor-pointer"
                                >
                                  Adjust on Chart
                                </button>
                                <button
                                  type="button"
                                  disabled={placingOrder}
                                  onClick={() =>
                                    handleExecuteFromChart({
                                      direction: msg.proposedTrade!.direction,
                                      stopLoss: msg.proposedTrade!.stop_loss,
                                      takeProfit: msg.proposedTrade!.take_profit,
                                      ideaId: msg.proposedTrade!.id,
                                    })
                                  }
                                  className="flex-1 py-1 px-2 rounded-lg bg-[#0B0D11] hover:bg-[#1E2433] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Execute
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {copilotSending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0] px-3 py-2 text-[11px] font-semibold text-[#5C6475]">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce [animation-delay:-0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce [animation-delay:-0.1s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce" />
                    </span>
                    Reading {selectedSymbol} chart &amp; news...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="shrink-0 flex gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={copilotSending}
                  onClick={() => sendCopilotPrompt(item.prompt)}
                  className="px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#5C6475] hover:text-[#4A7CE0] border border-[#E6E9F0] text-[11px] font-semibold shrink-0 transition cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Message Composer */}
            <form onSubmit={handleCopilotSubmit} className="shrink-0 flex items-center gap-2">
              <input
                aria-label="Ask AI Copilot about chart or news"
                type="text"
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                placeholder={`Ask about ${selectedSymbol}, news, or trade...`}
                className="flex-1 h-9 px-3.5 text-xs bg-[#F4F6FB] border border-[#E6E9F0] rounded-full text-[#0B0D11] placeholder:text-[#8E96A8] focus:outline-none focus:border-[#6495ED] focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={copilotSending || !copilotInput.trim()}
                aria-label="Send copilot message"
                className="h-9 px-3.5 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5 text-[#6495ED]" />
                {copilotSending ? "..." : "Ask"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
