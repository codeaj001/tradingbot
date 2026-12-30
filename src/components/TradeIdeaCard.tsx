import { ArrowUpRight, ArrowDownRight, ArrowRight } from "lucide-react";
import type { TradeIdea } from "../lib/api";
import { formatPrice, formatRelativeTime, getDecimalsForSymbol } from "../lib/format";

interface TradeIdeaCardProps {
  idea: TradeIdea;
  onTradeClick?: (idea: TradeIdea) => void;
}

export function TradeIdeaCard({ idea, onTradeClick }: TradeIdeaCardProps) {
  const decimals = getDecimalsForSymbol(idea.symbol);
  const isBuy = idea.direction === "BUY";

  return (
    <div className="bg-white border border-[#E6E9F0] hover:border-[#6495ED]/60 rounded-[24px] p-4 sm:p-5 space-y-4 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)] transition duration-300">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
              isBuy ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
            }`}
          >
            {isBuy ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {idea.direction}
          </span>
          <span className="text-sm sm:text-base font-extrabold text-[#0B0D11] truncate">
            {idea.symbol}
          </span>
          <span className="font-mono-num text-[11px] font-semibold text-[#5C6475] px-2 py-0.5 rounded-full bg-[#F4F6FB] shrink-0">
            {idea.timeframe}
          </span>
        </div>

        <span className="text-[11px] text-[#7D869A] shrink-0">
          {formatRelativeTime(idea.created_at)}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-2xl bg-[#F4F6FB] px-3 py-2.5">
          <div className="text-[10px] font-semibold text-[#5C6475]">Entry</div>
          <div className="font-mono-num text-sm font-extrabold text-[#0B0D11] mt-0.5">
            {formatPrice(idea.entry_price, decimals)}
          </div>
        </div>
        <div className="rounded-2xl bg-red-50/50 border border-red-100 px-3 py-2.5">
          <div className="text-[10px] font-semibold text-red-600">Stop Loss</div>
          <div className="font-mono-num text-sm font-extrabold text-[#0B0D11] mt-0.5">
            {formatPrice(idea.stop_loss, decimals)}
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 px-3 py-2.5">
          <div className="text-[10px] font-semibold text-emerald-700">Take Profit</div>
          <div className="font-mono-num text-sm font-extrabold text-[#0B0D11] mt-0.5">
            {formatPrice(idea.take_profit, decimals)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#EEF3FD]/80 px-3 py-2.5">
          <div className="text-[10px] font-semibold text-[#4A7CE0]">Win Est.</div>
          <div className="font-mono-num text-sm font-extrabold text-[#0B0D11] mt-0.5">
            {idea.win_probability}%{" "}
            <span className="text-[11px] font-semibold text-[#5C6475]">({idea.risk_reward}R)</span>
          </div>
        </div>
      </div>

      {idea.breakdown && idea.breakdown.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {idea.breakdown.map((tf) => (
            <div
              key={tf.timeframe}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#F4F6FB] text-xs"
            >
              <span className="font-bold uppercase text-[#0B0D11]">{tf.timeframe}</span>
              <span
                className={`font-semibold capitalize ${
                  tf.trend === "bullish"
                    ? "text-emerald-600"
                    : tf.trend === "bearish"
                    ? "text-red-600"
                    : "text-[#5C6475]"
                }`}
              >
                {tf.trend.slice(0, 4)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[#5C6475] leading-relaxed line-clamp-2 flex-1">
          {idea.rationale}
        </p>
        {onTradeClick && (
          <button
            type="button"
            onClick={() => onTradeClick(idea)}
            className="inline-flex items-center justify-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-xs font-semibold transition shrink-0 cursor-pointer"
          >
            <span className="w-5 h-5 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
              <ArrowRight className="w-3 h-3" />
            </span>
            Trade
          </button>
        )}
      </div>
    </div>
  );
}
