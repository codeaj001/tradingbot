import { useEffect, useState } from "react";
import { Clock, Sparkles } from "lucide-react";
import { apiFetch, type MarketQuote, type TradeIdea } from "../lib/api";
import { formatCountdown } from "../lib/format";
import { TradeIdeaCard } from "../components/TradeIdeaCard";

interface NewsEventRow {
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

interface NewsAnalysis {
  ideaId: string;
  eventTitle: string;
  headlineImpact: string;
  bullishScenario: string;
  bearishScenario: string;
  primarySymbol: string;
  tradeIdea: {
    direction: "BUY" | "SELL";
    entry_price: number;
    stop_loss: number;
    take_profit: number;
    win_probability: number;
    risk_reward: number;
    rationale: string;
    aiPowered: boolean;
  };
}

interface NewsIQPageProps {
  quotes: MarketQuote[];
  onOpenTradeTicket: (quote: MarketQuote, idea: TradeIdea) => void;
}

export function NewsIQPage({ quotes, onOpenTradeTicket }: NewsIQPageProps) {
  const [events, setEvents] = useState<NewsEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analyses, setAnalyses] = useState<Record<string, NewsAnalysis>>({});
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    apiFetch<{ events: NewsEventRow[] }>("/api/newsiq")
      .then((res) => {
        setEvents(res.events);
        const restored: Record<string, NewsAnalysis> = {};
        for (const ev of res.events) {
          if (ev.ai_analysis_json) {
            try {
              restored[ev.id] = JSON.parse(ev.ai_analysis_json) as NewsAnalysis;
            } catch {
              // ignore
            }
          }
        }
        setAnalyses(restored);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleAnalyze = async (ev: NewsEventRow) => {
    setAnalyzingId(ev.id);
    try {
      const res = await apiFetch<{ analysis: NewsAnalysis }>(`/api/newsiq/${ev.id}/analyze`, {
        method: "POST",
      });
      setAnalyses((prev) => ({ ...prev, [ev.id]: res.analysis }));
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0] flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/icon-3d-copilot.jpg"
              alt="NewsIQ"
              width={48}
              height={48}
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
                NewsIQ
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF3FD] text-[#4A7CE0]">
                Macro Calendar
              </span>
            </div>
            <p className="text-xs text-[#5C6475] mt-0.5">
              High-impact CPI, NFP &amp; rate decisions with live countdowns and 1-tap AI plans.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[#5C6475]">Loading calendar...</div>
      ) : (
        <div className="space-y-3.5">
          {events.map((ev) => {
            const analysis = analyses[ev.id];
            return (
              <div
                key={ev.id}
                className="bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 space-y-4 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.08)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          ev.impact === "HIGH"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            ev.impact === "HIGH" ? "bg-red-500" : "bg-amber-500"
                          }`}
                        />
                        {ev.impact}
                      </span>
                      <span className="font-mono-num text-xs font-extrabold text-[#0B0D11]">
                        {ev.currency}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-semibold text-[#4A7CE0] bg-[#EEF3FD] px-2.5 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" />
                        {formatCountdown(ev.scheduled_at, nowMs)}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-extrabold text-[#0B0D11]">{ev.title}</h2>
                    <div className="flex items-center gap-4 text-xs text-[#5C6475]">
                      <span>
                        Est <strong className="font-mono-num text-[#0B0D11]">{ev.forecast}</strong>
                      </span>
                      <span>
                        Prev <strong className="font-mono-num text-[#0B0D11]">{ev.previous}</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={analyzingId === ev.id}
                    onClick={() => handleAnalyze(ev)}
                    className="inline-flex items-center justify-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-xs font-semibold transition disabled:opacity-60 cursor-pointer shrink-0 shadow-[0_10px_24px_-12px_rgba(11,13,17,0.35)]"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    {analyzingId === ev.id ? "Analyzing..." : "Analyze"}
                  </button>
                </div>

                {analysis && (
                  <div className="pt-3.5 border-t border-[#F1F3F8] space-y-3">
                    <p className="text-xs sm:text-sm text-[#0B0D11] leading-relaxed">
                      {analysis.headlineImpact}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 px-3.5 py-2.5 text-[#0B0D11]">
                        <div className="text-[10px] font-bold text-emerald-700 uppercase mb-0.5">
                          Beat Forecast
                        </div>
                        <p className="text-[#5C6475] leading-relaxed">{analysis.bullishScenario}</p>
                      </div>
                      <div className="rounded-2xl bg-red-50/50 border border-red-100 px-3.5 py-2.5 text-[#0B0D11]">
                        <div className="text-[10px] font-bold text-red-700 uppercase mb-0.5">
                          Miss Forecast
                        </div>
                        <p className="text-[#5C6475] leading-relaxed">{analysis.bearishScenario}</p>
                      </div>
                    </div>
                    <TradeIdeaCard
                      idea={{
                        id: analysis.ideaId || ev.id,
                        source: "newsiq",
                        symbol: analysis.primarySymbol,
                        timeframe: "1H",
                        direction: analysis.tradeIdea.direction,
                        entry_price: analysis.tradeIdea.entry_price,
                        stop_loss: analysis.tradeIdea.stop_loss,
                        take_profit: analysis.tradeIdea.take_profit,
                        win_probability: analysis.tradeIdea.win_probability,
                        risk_reward: analysis.tradeIdea.risk_reward,
                        rationale: analysis.tradeIdea.rationale,
                        aiPowered: analysis.tradeIdea.aiPowered,
                        status: "active",
                        created_at: new Date().toISOString(),
                      }}
                      onTradeClick={(idea) => {
                        const quote = quotes.find((q) => q.symbol === idea.symbol) || quotes[0];
                        if (quote) onOpenTradeTicket(quote, idea);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
