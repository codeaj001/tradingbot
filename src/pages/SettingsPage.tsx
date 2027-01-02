import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Bell, CheckCircle2, RefreshCw, Trash2, Link2, Mail } from "lucide-react";
import { apiFetch, type UserProfile } from "../lib/api";
import { formatUsd } from "../lib/format";
import { BrokerConnectModal, type ConnectProvider } from "../components/BrokerConnectModal";

interface Preferences {
  notify_pulse: boolean;
  notify_news: boolean;
  notify_trades: boolean;
  browser_push: boolean;
}

interface BrokerCatalogItem {
  id: "paper" | ConnectProvider;
  name: string;
  assetClasses: string[];
  status: string;
  withdrawalAccess: "blocked";
}

interface BrokerConnection {
  id: string;
  provider: ConnectProvider;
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

interface SettingsPageProps {
  user?: UserProfile;
  onModeChanged?: () => void;
  onOpenGuide?: (provider: ConnectProvider) => void;
  initialConnectProvider?: ConnectProvider | null;
  onInitialConnectConsumed?: () => void;
}

export function SettingsPage({
  user,
  onModeChanged,
  onOpenGuide,
  initialConnectProvider = null,
  onInitialConnectConsumed,
}: SettingsPageProps) {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [catalog, setCatalog] = useState<BrokerCatalogItem[]>([]);
  const [connections, setConnections] = useState<BrokerConnection[]>([]);
  const [executionMode, setExecutionMode] = useState<"practice" | "live">("practice");
  const [aiConnected, setAiConnected] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalTarget, setModalTarget] = useState<{
    provider: ConnectProvider;
    label: string;
  } | null>(null);

  const loadSettingsAndBrokers = useCallback(async () => {
    try {
      const [settingsRes, brokersRes] = await Promise.all([
        apiFetch<{
          preferences: Preferences;
          aiConnected: boolean;
        }>("/api/settings"),
        apiFetch<{
          executionMode: "practice" | "live";
          catalog: BrokerCatalogItem[];
          connections: BrokerConnection[];
        }>("/api/brokers"),
      ]);
      setPrefs(settingsRes.preferences);
      setAiConnected(settingsRes.aiConnected);
      setExecutionMode(brokersRes.executionMode);
      setCatalog(brokersRes.catalog);
      setConnections(brokersRes.connections);
    } catch {
      // ignore initial error
    }
  }, []);

  useEffect(() => {
    loadSettingsAndBrokers();
  }, [loadSettingsAndBrokers]);

  useEffect(() => {
    if (!initialConnectProvider || catalog.length === 0) return;
    const match = catalog.find((b) => b.id === initialConnectProvider);
    if (match) {
      setModalTarget({ provider: initialConnectProvider, label: match.name });
      onInitialConnectConsumed?.();
    }
  }, [initialConnectProvider, catalog, onInitialConnectConsumed]);

  const togglePref = async (key: keyof Preferences) => {
    if (!prefs) return;
    let nextVal = !prefs[key];
    if (key === "browser_push" && nextVal && "Notification" in window) {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") nextVal = false;
    }
    const next = { ...prefs, [key]: nextVal };
    setPrefs(next);
    setSaving(true);
    try {
      await apiFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify(next),
      });
    } finally {
      setSaving(false);
    }
  };

  const switchExecutionMode = async (mode: "practice" | "live") => {
    setNotice(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ executionMode: "practice" | "live" }>("/api/brokers/mode", {
        method: "PUT",
        body: JSON.stringify({ mode }),
      });
      setExecutionMode(res.executionMode);
      setNotice(
        res.executionMode === "live"
          ? "Switched to Live Broker execution."
          : "Switched back to Practice Mode ($10k virtual)."
      );
      onModeChanged?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not change execution mode");
    } finally {
      setSaving(false);
    }
  };

  const testBroker = async (provider: ConnectProvider) => {
    setNotice(null);
    setBusyProvider(provider);
    try {
      const res = await apiFetch<{ balance: number; currency: string }>(
        `/api/brokers/${provider}/test`,
        { method: "POST" }
      );
      await loadSettingsAndBrokers();
      setNotice(`${provider.toUpperCase()} verified — ${res.balance.toFixed(2)} ${res.currency}`);
    } catch (err) {
      await loadSettingsAndBrokers();
      setNotice(err instanceof Error ? err.message : "Connection test failed");
    } finally {
      setBusyProvider(null);
    }
  };

  const removeBroker = async (provider: ConnectProvider) => {
    if (!window.confirm(`Disconnect and delete encrypted ${provider.toUpperCase()} credentials?`)) {
      return;
    }
    setNotice(null);
    setBusyProvider(provider);
    try {
      await apiFetch(`/api/brokers/${provider}`, { method: "DELETE" });
      await loadSettingsAndBrokers();
      onModeChanged?.();
      setNotice(`${provider.toUpperCase()} disconnected and key deleted.`);
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSyncLivePositions = async () => {
    setReconciling(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ checked: number; closed: number }>("/api/brokers/reconcile", {
        method: "POST",
      });
      await loadSettingsAndBrokers();
      onModeChanged?.();
      setNotice(
        res.closed > 0
          ? `Synced ${res.checked} open position(s) — ${res.closed} closed on exchange.`
          : `Checked ${res.checked} open live position(s) — all in sync.`
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not sync positions");
    } finally {
      setReconciling(false);
    }
  };

  const handleResendVerification = async () => {
    setResendingEmail(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/resend-verification", {
        method: "POST",
      });
      setNotice(res.message);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not send verification email");
    } finally {
      setResendingEmail(false);
    }
  };

  if (!prefs) {
    return <div className="py-12 text-center text-xs text-[#5C6475]">Loading settings...</div>;
  }

  const activeConnectionsCount = connections.filter((c) => c.is_active).length;
  const liveBrokers = catalog.filter((b): b is BrokerCatalogItem & { id: ConnectProvider } => b.id !== "paper");

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white border border-[#E6E9F0]/90 overflow-hidden flex items-center justify-center shrink-0 shadow-[0_8px_20px_-14px_rgba(11,13,17,0.2)]">
            <img
              src="/icon-3d-shield.png"
              alt=""
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
              Settings
            </h1>
            <p className="text-xs text-[#5C6475]">
              Non-custodial brokers, execution mode & alerts
            </p>
          </div>
        </div>
        {saving && (
          <span className="px-3 py-1 rounded-full bg-[#EEF3FD] text-xs text-[#4A7CE0] font-semibold">
            Saving...
          </span>
        )}
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#EEF3FD] border border-[#6495ED]/30 text-xs font-semibold text-[#0B0D11]">
          {notice}
        </div>
      )}

      {/* Execution Mode Switcher */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#0B0D11]">Execution Mode</span>
          <span className="text-[11px] font-semibold text-[#5C6475] px-2.5 py-0.5 rounded-full bg-[#F4F6FB]">
            {activeConnectionsCount} broker(s) connected
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#F4F6FB] p-1 rounded-full border border-[#E6E9F0]">
          <button
            type="button"
            disabled={saving}
            onClick={() => switchExecutionMode("practice")}
            className={`py-2.5 px-4 rounded-full text-xs font-bold transition cursor-pointer ${
              executionMode === "practice"
                ? "bg-[#0B0D11] text-white shadow-xs"
                : "text-[#5C6475] hover:text-[#0B0D11]"
            }`}
          >
            Practice ($10k Virtual)
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => switchExecutionMode("live")}
            className={`py-2.5 px-4 rounded-full text-xs font-bold transition cursor-pointer ${
              executionMode === "live"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-[#5C6475] hover:text-[#0B0D11]"
            }`}
          >
            Live Brokers
          </button>
        </div>

        {activeConnectionsCount === 0 && (
          <p className="text-[11px] text-[#5C6475]">
            Connect a trade-only broker below to unlock Live Broker execution.
          </p>
        )}
      </div>

      {/* Non-Custodial Live Broker Connections */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0B0D11]">
            <ShieldCheck className="w-4 h-4 text-[#6495ED]" />
            Trade-Only Brokers
          </div>
          <div className="flex items-center gap-2">
            {activeConnectionsCount > 0 && (
              <button
                type="button"
                disabled={reconciling}
                onClick={handleSyncLivePositions}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 text-[#4A7CE0] ${reconciling ? "animate-spin" : ""}`} />
                {reconciling ? "Syncing..." : "Sync SL/TP"}
              </button>
            )}
            <span className="text-[11px] font-bold text-[#4A7CE0] px-2.5 py-0.5 rounded-full bg-[#EEF3FD]">
              Withdrawals: Blocked
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#F1F3F8]">
          {liveBrokers.map((b) => {
            const conn = connections.find((c) => c.provider === b.id);
            const busy = busyProvider === b.id;

            return (
              <div
                key={b.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-[#0B0D11]">{b.name}</span>
                    {conn ? (
                      conn.is_active ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            conn.environment === "live"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#EEF3FD] text-[#4A7CE0]"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {conn.environment === "live" ? "Live" : "Testnet"}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold">
                          Disabled
                        </span>
                      )
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#5C6475] mt-0.5">
                    <span>{b.assetClasses.join(" • ")}</span>
                    {conn && (
                      <>
                        <span>•</span>
                        <span className="font-mono-num">{conn.key_hint}</span>
                        {conn.last_balance != null && (
                          <>
                            <span>•</span>
                            <strong className="font-mono-num text-[#0B0D11]">
                              {formatUsd(conn.last_balance)} {conn.last_currency}
                            </strong>
                          </>
                        )}
                      </>
                    )}
                    <span>•</span>
                    <a
                      href={`/guides/brokers/${b.id}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !onOpenGuide) return;
                        e.preventDefault();
                        onOpenGuide(b.id);
                      }}
                      className="font-bold text-[#4A7CE0] hover:text-[#0B0D11] transition"
                    >
                      View guide
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {conn ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => testBroker(b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-[11px] font-semibold transition cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${busy ? "animate-spin" : ""}`} />
                        Test
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setModalTarget({ provider: b.id, label: b.name })}
                        className="px-3 py-1.5 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#5C6475] hover:text-[#4A7CE0] border border-[#E6E9F0] text-[11px] font-semibold transition cursor-pointer"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeBroker(b.id)}
                        aria-label={`Remove ${b.name}`}
                        className="p-2 rounded-full bg-[#F4F6FB] hover:bg-red-50 text-[#5C6475] hover:text-red-600 border border-[#E6E9F0] transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalTarget({ provider: b.id, label: b.name })}
                      className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-xs font-bold transition cursor-pointer"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
                        <Link2 className="w-3 h-3" />
                      </span>
                      Connect
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#F1F3F8] space-y-2.5 text-xs text-[#5C6475]">
          <div className="flex items-center justify-between">
            <span>AI Engine</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0B0D11]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  aiConnected ? "bg-emerald-500" : "bg-[#6495ED]"
                }`}
              />
              {aiConnected ? "Gemini AI Connected" : "Quant Engine (Add GEMINI_API_KEY)"}
            </span>
          </div>

          {user && !user.email.endsWith("@practice.myk") && (
            <div className="flex items-center justify-between pt-2 border-t border-[#F1F3F8]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#6495ED]" />
                Account Email
              </span>
              {user.email_verified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  disabled={resendingEmail}
                  onClick={handleResendVerification}
                  className="px-3 py-1 rounded-full bg-[#EEF3FD] hover:bg-[#DFE9FB] text-[#4A7CE0] text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {resendingEmail ? "Sending..." : "Verify Email"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#0B0D11]">
          <Bell className="w-3.5 h-3.5 text-[#6495ED]" />
          Alerts
        </div>

        {(
          [
            ["notify_pulse", "Pulse Signals", "New high-momentum setups"],
            ["notify_news", "NewsIQ Countdowns", "Upcoming high-impact releases"],
            ["notify_trades", "Closed Trades", "SL, TP, and scalp exits"],
            ["browser_push", "Browser Push", "Desktop & mobile web notifications"],
          ] as const
        ).map(([key, title, sub]) => (
          <button
            key={key}
            type="button"
            onClick={() => togglePref(key)}
            className="w-full flex items-center justify-between py-2.5 border-t border-[#F1F3F8] first:border-t-0 cursor-pointer"
          >
            <div className="text-left">
              <div className="text-xs sm:text-sm font-bold text-[#0B0D11]">{title}</div>
              <div className="text-[11px] text-[#5C6475]">{sub}</div>
            </div>
            <span
              className={`w-10 h-5.5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                prefs[key] ? "bg-[#6495ED] justify-end" : "bg-[#DCE1EC] justify-start"
              }`}
            >
              <span className="w-4.5 h-4.5 rounded-full bg-white shadow-xs block" />
            </span>
          </button>
        ))}
      </div>

      <BrokerConnectModal
        open={Boolean(modalTarget)}
        provider={modalTarget?.provider || null}
        providerLabel={modalTarget?.label || ""}
        onClose={() => setModalTarget(null)}
        onOpenGuide={onOpenGuide}
        onConnected={() => {
          loadSettingsAndBrokers();
          onModeChanged?.();
          setNotice("Broker verified & encrypted in your vault.");
        }}
      />
    </div>
  );
}
