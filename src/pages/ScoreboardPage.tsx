import { useCallback, useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { apiFetch, type PaperAccount, type PaperTrade, type TradeIdea } from "../lib/api";
import { formatPrice, formatRelativeTime, formatUsd, getDecimalsForSymbol } from "../lib/format";

interface ScoreboardData {
  account: PaperAccount;
  metrics: {
    totalTrades: number;
    tradeWinRate: number;
    ideaWinRate: number;
    wonIdeas: number;
    lostIdeas: number;
    activeIdeas: number;
  };
  breakdown?: {
    manual: { trades: number; wins: number; winRate: number; pnl: number };
    scalpingBot: { trades: number; wins: number; winRate: number; pnl: number };
  };
  equityCurve?: Array<{ label: string; equity: number }>;
  ideas: TradeIdea[];
  recentTrades: PaperTrade[];
}

interface ScoreboardPageProps {
  onAccountReset: () => void;
}

function EquitySparkline({ points }: { points: Array<{ label: string; equity: number }> }) {
  if (points.length < 2) {
    return (
      <div className="h-28 flex items-center justify-center text-xs text-[#5C6475]">
        Complete a practice trade to plot your equity curve.
      </div>
    );
  }
  const w = 600;
  const h = 120;
  const pad = 10;
  const vals = points.map((p) => p.equity);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(1, max - min);

  const coords = points.map((p, idx) => {
    const x = pad + (idx / (points.length - 1)) * (w - pad * 2);
    const y = h - pad - ((p.equity - min) / span) * (h - pad * 2);
    return { x, y };
  });

  const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPts = `${coords[0].x.toFixed(1)},${h} ${linePts} ${coords[coords.length - 1].x.toFixed(1)},${h}`;

  const isPositive = vals[vals.length - 1] >= vals[0];
  const stroke = isPositive ? "#6495ED" : "#DC2626";
  const fill = isPositive ? "rgba(100,149,237,0.12)" : "rgba(220,38,38,0.10)";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28" preserveAspectRatio="none" aria-label="Equity curve">
      <polygon fill={fill} points={areaPts} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={linePts}
      />
    </svg>
  );
}

export function ScoreboardPage({ onAccountReset }: ScoreboardPageProps) {
  const [data, setData] = useState<ScoreboardData | null>(null);
  const [tab, setTab] = useState<"ideas" | "trades">("ideas");
  const [resetting, setResetting] = useState(false);

  const loadScoreboard = useCallback(async () => {
    const res = await apiFetch<ScoreboardData>("/api/scoreboard");
    setData(res);
  }, []);

  useEffect(() => {
    loadScoreboard();
  }, [loadScoreboard]);

  const handleReset = async () => {
    if (!window.confirm("Reset practice balance to $10,000?")) return;
    setResetting(true);
    try {
      await apiFetch("/api/auth/reset-practice", {
        method: "POST",
        body: JSON.stringify({ balance: 10000 }),
      });
      await loadScoreboard();
      onAccountReset();
    } finally {
      setResetting(false);
    }
  };

  if (!data) {
    return <div className="py-12 text-center text-xs text-[#5C6475]">Loading scoreboard...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
            Scoreboard
          </h1>
          <p className="text-xs text-[#5C6475]">Every trade and AI idea tracked honestly.</p>
        </div>
        <button
          type="button"
          disabled={resetting}
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-xs font-semibold transition cursor-pointer shadow-2xs"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#4A7CE0]" />
          Reset $10k
        </button>
      </div>

      {/* Minimal 4-Stat Strip */}
      <div className="bg-white border border-[#E6E9F0] rounded-[24px] shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#F1F3F8]">
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Balance</div>
          <div className="font-mono-num text-lg sm:text-2xl font-extrabold text-[#0B0D11] mt-0.5">
            {formatUsd(data.account.balance)}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Realized PnL</div>
          <div
            className={`font-mono-num text-lg sm:text-2xl font-extrabold mt-0.5 ${
              data.account.realized_pnl >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {formatUsd(data.account.realized_pnl, true)}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Trade Win Rate</div>
          <div className="font-mono-num text-lg sm:text-2xl font-extrabold text-[#0B0D11] mt-0.5">
            {data.metrics.tradeWinRate}%
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Idea Accuracy</div>
          <div className="font-mono-num text-lg sm:text-2xl font-extrabold text-[#4A7CE0] mt-0.5">
            {data.metrics.ideaWinRate}%
          </div>
        </div>
      </div>

      {/* Equity Curve + Manual vs Bot Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.08)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-[#0B0D11]">Equity Curve</span>
            <span className="font-mono-num text-[11px] text-[#5C6475]">
              Fees: {formatUsd(data.account.total_fees)}
            </span>
          </div>
          <EquitySparkline points={data.equityCurve ?? []} />
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.08)] flex flex-col justify-between gap-3">
          <div className="text-xs font-extrabold text-[#0B0D11]">By Source</div>
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-2xl bg-[#F4F6FB] flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-[#0B0D11]">Manual</div>
                <div className="text-[11px] text-[#5C6475]">
                  {data.breakdown?.manual.trades ?? 0} trades • {data.breakdown?.manual.winRate ?? 0}% win
                </div>
              </div>
              <span
                className={`font-mono-num font-bold ${
                  (data.breakdown?.manual.pnl ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {formatUsd(data.breakdown?.manual.pnl ?? 0, true)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#EEF3FD]/70 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-[#0B0D11]">Scalping Bot</div>
                <div className="text-[11px] text-[#5C6475]">
                  {data.breakdown?.scalpingBot.trades ?? 0} trades • {data.breakdown?.scalpingBot.winRate ?? 0}% win
                </div>
              </div>
              <span
                className={`font-mono-num font-bold ${
                  (data.breakdown?.scalpingBot.pnl ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {formatUsd(data.breakdown?.scalpingBot.pnl ?? 0, true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed History */}
      <div className="bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 space-y-4 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.08)]">
        <div className="inline-flex gap-1 bg-[#F4F6FB] p-1 rounded-full border border-[#E6E9F0]">
          <button
            type="button"
            onClick={() => setTab("ideas")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              tab === "ideas" ? "bg-[#0B0D11] text-white" : "text-[#5C6475]"
            }`}
          >
            Ideas ({data.ideas.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("trades")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              tab === "trades" ? "bg-[#0B0D11] text-white" : "text-[#5C6475]"
            }`}
          >
            Trades ({data.recentTrades.length})
          </button>
        </div>

        {tab === "ideas" ? (
          data.ideas.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#5C6475]">No saved ideas yet.</div>
          ) : (
            <div className="divide-y divide-[#F1F3F8]">
              {data.ideas.map((idea) => {
                const dec = getDecimalsForSymbol(idea.symbol);
                return (
                  <div
                    key={idea.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          idea.direction === "BUY"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {idea.direction}
                      </span>
                      <div>
                        <div className="font-bold text-[#0B0D11]">
                          {idea.symbol}{" "}
                          <span className="font-normal text-[#5C6475]">• {idea.timeframe}</span>
                        </div>
                        <div className="font-mono-num text-[11px] text-[#5C6475]">
                          {formatPrice(idea.entry_price, dec)} → TP {formatPrice(idea.take_profit, dec)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`font-bold capitalize ${
                          idea.status === "won"
                            ? "text-emerald-600"
                            : idea.status === "lost"
                            ? "text-red-600"
                            : "text-[#4A7CE0]"
                        }`}
                      >
                        {idea.status}
                      </div>
                      <div className="text-[11px] text-[#5C6475]">
                        {idea.win_probability}% • {formatRelativeTime(idea.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : data.recentTrades.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#5C6475]">No closed trades yet.</div>
        ) : (
          <div className="divide-y divide-[#F1F3F8]">
            {data.recentTrades.map((t) => {
              const dec = getDecimalsForSymbol(t.symbol);
              const pnl = t.realized_pnl ?? 0;
              return (
                <div
                  key={t.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                        t.direction === "BUY"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {t.direction}
                    </span>
                    <div>
                      <div className="font-bold text-[#0B0D11]">
                        {t.symbol}{" "}
                        <span className="font-normal text-[#5C6475]">
                          • {t.source === "scalping_bot" ? "Bot" : "Manual"}
                        </span>
                      </div>
                      <div className="font-mono-num text-[11px] text-[#5C6475]">
                        {formatPrice(t.entry_price, dec)} → {formatPrice(t.exit_price, dec)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div
                      className={`font-mono-num font-bold ${
                        pnl >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {formatUsd(pnl, true)}
                    </div>
                    <div className="text-[11px] text-[#5C6475]">
                      Fee {formatUsd(t.spread_fee)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
