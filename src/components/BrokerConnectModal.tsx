import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { BookOpen, ArrowUpRight, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "../lib/api";

export type ConnectProvider = "binance" | "bybit" | "oanda" | "mt5";

interface BrokerConnectModalProps {
  open: boolean;
  provider: ConnectProvider | null;
  providerLabel: string;
  onClose: () => void;
  onConnected: () => void;
  onOpenGuide?: (provider: ConnectProvider) => void;
}

const METAAPI_REGIONS = [
  { id: "new-york", label: "New York" },
  { id: "london", label: "London" },
  { id: "singapore", label: "Singapore" },
  { id: "vint-hill", label: "Vint Hill" },
  { id: "tokyo", label: "Tokyo" },
] as const;

export function BrokerConnectModal({
  open,
  provider,
  providerLabel,
  onClose,
  onConnected,
  onOpenGuide,
}: BrokerConnectModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [environment, setEnvironment] = useState<"testnet" | "live">("testnet");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [bybitCategory, setBybitCategory] = useState<"linear" | "spot">("linear");
  const [apiToken, setApiToken] = useState("");
  const [accountId, setAccountId] = useState("");
  const [region, setRegion] = useState("new-york");
  const [symbolSuffix, setSymbolSuffix] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setEnvironment("testnet");
    setApiKey("");
    setApiSecret("");
    setBybitCategory("linear");
    setApiToken("");
    setAccountId("");
    setRegion("new-york");
    setSymbolSuffix("");
    setError(null);
  }, [open, provider]);

  if (!provider) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    let credentials: Record<string, string> = {};
    if (provider === "binance" || provider === "bybit") {
      credentials = { apiKey, apiSecret, category: bybitCategory };
    } else if (provider === "oanda") {
      credentials = { apiToken, accountId };
    } else {
      credentials = { authToken: apiToken, accountId, region, symbolSuffix };
    }

    try {
      await apiFetch("/api/brokers/connect", {
        method: "POST",
        body: JSON.stringify({
          provider,
          environment,
          credentials,
        }),
      });
      onConnected();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify broker key");
    } finally {
      setSubmitting(false);
    }
  };

  const isCrypto = provider === "binance" || provider === "bybit";
  const guideHref = `/guides/brokers/${provider}`;

  const handleGuideClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !onOpenGuide) return;
    e.preventDefault();
    onClose();
    onOpenGuide(provider);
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
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#0B0D11]">Connect {providerLabel}</h3>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5">
              <p className="text-xs text-[#5C6475]">Encrypted with AES-256-GCM</p>
              <span className="text-[#DCE1EC]">•</span>
              <a
                href={guideHref}
                onClick={handleGuideClick}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#4A7CE0] hover:text-[#0B0D11] transition"
              >
                <BookOpen className="w-3 h-3" />
                View guide
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close connect broker modal"
            className="w-8 h-8 rounded-lg hover:bg-[#F8F9FB] flex items-center justify-center text-[#5C6475] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Testnet/Demo vs Live Toggle */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#F8F9FB] p-1 rounded-xl border border-[#E6E9F0]">
            <button
              type="button"
              onClick={() => setEnvironment("testnet")}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                environment === "testnet"
                  ? "bg-[#0B0D11] text-white"
                  : "text-[#5C6475] hover:text-[#0B0D11]"
              }`}
            >
              {isCrypto ? "Testnet (Recommended)" : "Demo (Recommended)"}
            </button>
            <button
              type="button"
              onClick={() => setEnvironment("live")}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                environment === "live"
                  ? "bg-emerald-600 text-white"
                  : "text-[#5C6475] hover:text-[#0B0D11]"
              }`}
            >
              Live Account
            </button>
          </div>

          {isCrypto ? (
            <>
              <div>
                <label htmlFor="broker-api-key" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                  API Key
                </label>
                <input
                  id="broker-api-key"
                  type="text"
                  required
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste trade-only API key"
                  className="w-full px-3.5 py-2.5 font-mono-num text-xs bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="broker-api-secret" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                  API Secret
                </label>
                <input
                  id="broker-api-secret"
                  type="password"
                  required
                  autoComplete="off"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  placeholder="Paste API secret"
                  className="w-full px-3.5 py-2.5 font-mono-num text-xs bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                />
              </div>

              {provider === "bybit" && (
                <div>
                  <div className="text-xs font-semibold text-[#0B0D11] mb-1">Market Type</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["linear", "USDT Perpetual"],
                        ["spot", "Spot Market"],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setBybitCategory(val)}
                        className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          bybitCategory === val
                            ? "bg-[#EEF3FD] text-[#4A7CE0] border-[#6495ED]"
                            : "bg-[#F8F9FB] text-[#5C6475] border-[#E6E9F0]"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <label htmlFor="broker-token" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                  {provider === "oanda" ? "OANDA Access Token" : "MetaApi Auth Token"}
                </label>
                <input
                  id="broker-token"
                  type="password"
                  required
                  autoComplete="off"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                  placeholder={provider === "oanda" ? "Bearer token" : "MetaApi token"}
                  className="w-full px-3.5 py-2.5 font-mono-num text-xs bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="broker-account-id" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                  Account ID
                </label>
                <input
                  id="broker-account-id"
                  type="text"
                  required
                  autoComplete="off"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  placeholder={provider === "oanda" ? "101-001-1234567-001" : "MetaApi account UUID"}
                  className="w-full px-3.5 py-2.5 font-mono-num text-xs bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                />
              </div>

              {provider === "mt5" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="mt5-region" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                      MetaApi Region
                    </label>
                    <select
                      id="mt5-region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs font-semibold bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED]"
                    >
                      {METAAPI_REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mt5-suffix" className="block text-xs font-semibold text-[#0B0D11] mb-1">
                      Symbol Suffix
                    </label>
                    <input
                      id="mt5-suffix"
                      type="text"
                      value={symbolSuffix}
                      onChange={(e) => setSymbolSuffix(e.target.value)}
                      placeholder="Optional (e.g. .m)"
                      className="w-full px-3 py-2.5 font-mono-num text-xs bg-[#F8F9FB] border border-[#E6E9F0] rounded-xl focus:outline-none focus:border-[#6495ED] focus:bg-white"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Non-Custodial Guardrail Notice */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EEF3FD]/75 text-[11px] text-[#2B374B]">
            <ShieldCheck className="w-4 h-4 text-[#4A7CE0] shrink-0 mt-0.5" />
            <span>
              We verify your key before saving. Keys with withdrawal or transfer permissions are automatically rejected.
            </span>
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
            {submitting ? "Verifying Permissions..." : `Verify & Connect ${providerLabel}`}
          </button>
        </form>
      </div>
    </dialog>
  );
}
