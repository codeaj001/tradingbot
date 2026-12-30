import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { apiFetch, type MarketQuote, type TradeIdea } from "../lib/api";
import { formatPrice, formatUsd, getDecimalsForSymbol } from "../lib/format";

interface TradeTicketModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  quote: MarketQuote | null;
  prefillIdea?: TradeIdea | null;
  availableBalance: number;
  executionMode?: "practice" | "live";
}

export function TradeTicketModal({
  open,
  onClose,
  onSuccess,
  quote,
  prefillIdea,
  availableBalance,
  executionMode = "practice",
}: TradeTicketModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const symbol = prefillIdea?.symbol || quote?.symbol || "BTC/USD";
  const decimals = quote?.decimals ?? getDecimalsForSymbol(symbol);

  const [direction, setDirection] = useState<"BUY" | "SELL">("BUY");
  const [sizeUsd, setSizeUsd] = useState("500");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (prefillIdea) {
      setDirection(prefillIdea.direction);
      setStopLoss(String(prefillIdea.stop_loss));
      setTakeProfit(String(prefillIdea.take_profit));
    } else if (quote) {
      const ref = quote.ask;
      setDirection("BUY");
      setStopLoss((ref * 0.992).toFixed(decimals));
      setTakeProfit((ref * 1.016).toFixed(decimals));
    }
  }, [open, prefillIdea, quote, decimals]);

  const handleDirectionChange = (dir: "BUY" | "SELL") => {
    setDirection(dir);
    if (quote && !prefillIdea) {
      const ref = dir === "BUY" ? quote.ask : quote.bid;
      setStopLoss((dir === "BUY" ? ref * 0.992 : ref * 1.008).toFixed(decimals));
      setTakeProfit((dir === "BUY" ? ref * 1.016 : ref * 0.984).toFixed(decimals));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/api/trades/open", {
        method: "POST",
        body: JSON.stringify({
          symbol,
          direction,
          sizeUsd: Number(sizeUsd),
          stopLoss: Number(stopLoss),
          takeProfit: Number(takeProfit),
          ideaId: prefillIdea?.id,
        }),
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place trade");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[92vw] max-w-md rounded-[28px] border border-[#E6E9F0] bg-white p-0 shadow-2xl"
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-extrabold text-[#0B0D11]">{symbol}</h3>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                executionMode === "live"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-[#EEF3FD] text-[#4A7CE0]"
              }`}
            >
              {executionMode === "live" ? "Live Broker" : "Practice"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trade ticket"
            className="w-8 h-8 rounded-lg hover:bg-[#F8F9FB] flex items-center justify-center text-[#5C6475] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {quote && (
          <div className="mt-4 flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F8F9FB] border border-[#E4E7EE] text-xs">
            <span className="text-[#555D70]">
              Bid <strong className="font-mono-num text-[#0B0D11]">{formatPrice(quote.bid, decimals)}</strong>
            </span>
            <span className="text-[#555D70]">
              Ask <strong className="font-mono-num text-[#0B0D11]">{formatPrice(quote.ask, decimals)}</strong>
            </span>
            <span className="text-[#555D70]">
              Available <strong className="font-mono-num text-[#0B0D11]">{formatUsd(availableBalance)}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDirectionChange("BUY")}
              className={`py-2.5 rounded-xl text-sm font-bold border transition cursor-pointer ${
                direction === "BUY"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-[#F8F9FB] text-[#555D70] border-[#E4E7EE]"
              }`}
            >
              BUY / LONG
            </button>
            <button
              type="button"
              onClick={() => handleDirectionChange("SELL")}
              className={`py-2.5 rounded-xl text-sm font-bold border transition cursor-pointer ${
                direction === "SELL"
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-[#F8F9FB] text-[#555D70] border-[#E4E7EE]"
              }`}
            >
              SELL / SHORT
            </button>
          </div>

          <div>
            <label htmlFor="ticket-size" className="block text-xs font-semibold text-[#0B0D11] mb-1.5">
              {executionMode === "live" ? "Order Size (Live USD)" : "Position Size (Virtual USD)"}
            </label>
            <input
              id="ticket-size"
              type="number"
              min={25}
              max={executionMode === "live" ? 100000 : Math.max(25, Math.floor(availableBalance))}
              step="25"
              required
              value={sizeUsd}
              onChange={(e) => setSizeUsd(e.target.value)}
              className="w-full px-3.5 py-2.5 font-mono-num text-sm bg-[#F8F9FB] border border-[#E4E7EE] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
            />
            <div className="flex gap-2 mt-2">
              {[250, 500, 1000, 2500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setSizeUsd(
                      String(
                        executionMode === "live"
                          ? preset
                          : Math.min(preset, Math.floor(availableBalance))
                      )
                    )
                  }
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F8F9FB] hover:bg-[#EEF3FD] text-[#555D70] hover:text-[#4A7CE0] border border-[#E4E7EE] cursor-pointer"
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ticket-sl" className="block text-xs font-semibold text-red-700 mb-1.5">
                Stop-Loss Price
              </label>
              <input
                id="ticket-sl"
                type="number"
                step="any"
                required
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="w-full px-3 py-2.5 font-mono-num text-sm bg-red-50/40 border border-red-200 rounded-xl focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label htmlFor="ticket-tp" className="block text-xs font-semibold text-emerald-700 mb-1.5">
                Take-Profit Price
              </label>
              <input
                id="ticket-tp"
                type="number"
                step="any"
                required
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="w-full px-3 py-2.5 font-mono-num text-sm bg-emerald-50/40 border border-emerald-200 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-sm font-bold transition disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? "Placing..."
              : `Confirm ${executionMode === "live" ? "LIVE " : ""}${direction} ${symbol}`}
          </button>
        </form>
      </div>
    </dialog>
  );
}
