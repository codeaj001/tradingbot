import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch, type MarketQuote, type TradeIdea } from "../lib/api";
import { TradeIdeaCard } from "../components/TradeIdeaCard";

interface PulseSignalsPageProps {
  quotes: MarketQuote[];
  latestPulse: TradeIdea | null;
  onOpenTradeTicket: (quote: MarketQuote, idea: TradeIdea) => void;
}

export function PulseSignalsPage({
  quotes,
  latestPulse,
  onOpenTradeTicket,
}: PulseSignalsPageProps) {
  const [signals, setSignals] = useState<TradeIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    apiFetch<{ signals: TradeIdea[] }>("/api/pulse")
      .then((res) => setSignals(res.signals))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (latestPulse) {
      setSignals((prev) =>
        prev.some((s) => s.id === latestPulse.id) ? prev : [latestPulse, ...prev]
      );
    }
  }, [latestPulse]);

  const handleManualScan = async () => {
    setScanning(true);
    try {
      const res = await apiFetch<{ signals: TradeIdea[] }>("/api/pulse/scan", {
        method: "POST",
      });
      setSignals(res.signals);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-[#E6E9F0] rounded-[24px] p-4 sm:p-5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0] flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/icon-3d-chart.png"
              alt="Pulse Signals"
              width={48}
              height={48}
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
                Pulse Signals
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                24/7 Live
              </span>
            </div>
            <p className="text-xs text-[#5C6475] mt-0.5">
              Real-time momentum setups spotted across Gold, Crypto, Forex &amp; Indices.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={scanning}
          onClick={handleManualScan}
          className="inline-flex items-center justify-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-xs font-semibold transition disabled:opacity-60 cursor-pointer shrink-0 shadow-[0_10px_24px_-12px_rgba(11,13,17,0.4)]"
        >
          <span className="w-7 h-7 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />
          </span>
          {scanning ? "Scanning..." : "Scan Now"}
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[#5C6475]">Loading signals...</div>
      ) : signals.length === 0 ? (
        <div className="py-14 text-center text-xs text-[#5C6475] bg-white border border-[#E6E9F0] rounded-[24px] shadow-[0_12px_36px_-22px_rgba(11,13,17,0.08)]">
          No active signals yet. Tap Scan Now to check all markets.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {signals.map((sig) => (
            <TradeIdeaCard
              key={sig.id}
              idea={sig}
              onTradeClick={(idea) => {
                const quote = quotes.find((q) => q.symbol === idea.symbol) || quotes[0];
                if (quote) onOpenTradeTicket(quote, idea);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
