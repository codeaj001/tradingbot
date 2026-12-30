import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Shield,
  Search,
  PauseCircle,
  Zap,
  Send,
  RefreshCw,
  RotateCcw,
  UserCheck,
  UserX,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatPrice, formatRelativeTime, formatUsd, getDecimalsForSymbol } from "../lib/format";

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  created_at: string;
  balance: number;
  realized_pnl: number;
  wins: number;
  losses: number;
  bot_enabled: number;
  bot_mode: string;
  bot_strategy: string;
  daily_loss_limit: number;
  open_trades: number;
}

interface AdminTradeRow {
  id: string;
  symbol: string;
  direction: "BUY" | "SELL";
  source: "manual" | "scalping_bot";
  size_usd: number;
  entry_price: number;
  exit_price: number | null;
  realized_pnl: number | null;
  status: "open" | "closed";
  opened_at: string;
  user_name: string;
  user_email: string;
}

interface AdminIdeaRow {
  id: string;
  source: string;
  symbol: string;
  timeframe: string;
  direction: "BUY" | "SELL";
  entry_price: number;
  take_profit: number;
  win_probability: number;
  status: string;
  created_at: string;
}

interface AdminOverview {
  kpis: {
    totalUsers: number;
    admins: number;
    suspended: number;
    activeBots: number;
    totalTrades: number;
    openTrades: number;
    totalVolumeUsd: number;
    platformWinRate: number;
    totalIdeas: number;
    connectedBrokers?: number;
  };
  system: {
    tradingMode: string;
    jwtSecretConfigured?: boolean;
    brokerVaultConfigured?: boolean;
    aiConnected: boolean;
    twelveDataConnected: boolean;
    finnhubConnected: boolean;
    marketHub: string;
    liveFeedCount?: number;
    totalMarkets?: number;
    dailyAiLimit?: number;
    todayAiCalls?: number;
    todayCacheHits?: number;
    candleCacheHitRate?: number;
    activeSockets?: number;
  };
  users: AdminUserRow[];
  recentTrades: AdminTradeRow[];
  recentIdeas: AdminIdeaRow[];
}

interface AdminPageProps {
  currentUserId: string;
}

type AdminTab = "users" | "activity" | "broadcast";
type UserFilter = "all" | "bots" | "admins";

export function AdminPage({ currentUserId }: AdminPageProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<AdminTab>("users");
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState<UserFilter>("all");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Broadcast form
  const [bcTitle, setBcTitle] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcCategory, setBcCategory] = useState<"news" | "pulse" | "trade" | "risk">("news");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3800);
  };

  const loadOverview = useCallback(async () => {
    const res = await apiFetch<AdminOverview>("/api/admin/overview");
    setData(res);
  }, []);

  useEffect(() => {
    loadOverview();
    const timer = window.setInterval(loadOverview, 10000);
    return () => window.clearInterval(timer);
  }, [loadOverview]);

  const updateUser = async (
    userId: string,
    payload: {
      role?: "user" | "admin";
      status?: "active" | "suspended";
      pauseBot?: boolean;
      resetBalance?: number;
    },
    label: string
  ) => {
    setBusyAction(`${userId}:${label}`);
    try {
      await apiFetch(`/api/admin/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      await loadOverview();
      showToast(label);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyAction(null);
    }
  };

  const handlePauseAllBots = async () => {
    if (!window.confirm("Pause every running Scalping Bot across all users?")) return;
    setBusyAction("pause-all");
    try {
      const res = await apiFetch<{ pausedCount: number }>("/api/admin/bots/pause-all", {
        method: "POST",
      });
      await loadOverview();
      showToast(
        res.pausedCount > 0
          ? `Paused ${res.pausedCount} active bot(s).`
          : "No active bots were running."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleTriggerPulse = async () => {
    setBusyAction("pulse");
    try {
      await apiFetch("/api/admin/pulse/trigger", { method: "POST" });
      await loadOverview();
      showToast("Global Pulse Signal scan triggered.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!bcTitle.trim() || !bcMessage.trim()) return;
    setBusyAction("broadcast");
    try {
      const res = await apiFetch<{ recipients: number }>("/api/admin/broadcast", {
        method: "POST",
        body: JSON.stringify({
          title: bcTitle.trim(),
          message: bcMessage.trim(),
          category: bcCategory,
        }),
      });
      setBcTitle("");
      setBcMessage("");
      showToast(`Sent alert to ${res.recipients} active user(s).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Broadcast failed");
    } finally {
      setBusyAction(null);
    }
  };

  if (!data) {
    return <div className="py-16 text-center text-xs text-[#5C6475]">Loading owner console...</div>;
  }

  const query = search.trim().toLowerCase();
  const filteredUsers = data.users.filter((u) => {
    if (userFilter === "bots" && u.bot_enabled !== 1) return false;
    if (userFilter === "admins" && u.role !== "admin") return false;
    if (!query) return true;
    return u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query);
  });

  return (
    <div className="space-y-5">
      {/* Top Owner Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white border border-[#E6E9F0]/90 overflow-hidden flex items-center justify-center shrink-0 shadow-[0_8px_20px_-14px_rgba(11,13,17,0.2)]">
            <img
              src="/icon-3d-shield.png"
              alt=""
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11]">
                Admin
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF3FD] text-[#4A7CE0]">
                <Shield className="w-3 h-3" />
                Owner
              </span>
            </div>
            <p className="text-xs text-[#5C6475]">
              Platform health, users, bots & live feeds
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleTriggerPulse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <Zap className="w-3.5 h-3.5 text-[#6495ED]" />
            {busyAction === "pulse" ? "Scanning..." : "Scan Pulse"}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handlePauseAllBots}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B0D11] hover:bg-red-600 text-white text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            Pause All Bots
          </button>

          <button
            type="button"
            onClick={loadOverview}
            aria-label="Refresh admin data"
            className="p-2 rounded-full bg-white hover:bg-[#F4F6FB] text-[#5C6475] border border-[#E6E9F0] transition cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#EEF3FD] border border-[#6495ED]/30 text-xs font-semibold text-[#0B0D11]">
          {toast}
        </div>
      )}

      {/* Minimal 4-KPI Hairline Strip */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#F1F3F8] shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Users</div>
          <div className="font-mono-num text-xl font-extrabold text-[#0B0D11] mt-0.5">
            {data.kpis.totalUsers}
          </div>
          <div className="text-[11px] text-[#5C6475] mt-0.5">
            {data.kpis.admins} admin • {data.kpis.connectedBrokers ?? 0} live brokers
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Active Bots</div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono-num text-xl font-extrabold text-[#0B0D11]">
              {data.kpis.activeBots}
            </span>
            {data.kpis.activeBots > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </div>
          <div className="text-[11px] text-[#5C6475] mt-0.5">
            {data.kpis.openTrades} open positions
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Tracked Volume</div>
          <div className="font-mono-num text-xl font-extrabold text-[#0B0D11] mt-0.5">
            {formatUsd(data.kpis.totalVolumeUsd)}
          </div>
          <div className="text-[11px] text-[#5C6475] mt-0.5">
            {data.kpis.totalTrades} trades • {data.kpis.platformWinRate}% win
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium text-[#5C6475]">Ideas Logged</div>
          <div className="font-mono-num text-xl font-extrabold text-[#4A7CE0] mt-0.5">
            {data.kpis.totalIdeas}
          </div>
          <div className="text-[11px] text-[#5C6475] mt-0.5">
            AI: {data.system.aiConnected ? "Gemini 4" : "Quant Engine"}
          </div>
        </div>
      </div>

      {/* Clean Segmented Tabs + System Health Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 bg-white p-1 rounded-full border border-[#E6E9F0] shadow-xs">
          {(
            [
              ["users", `Users (${data.users.length})`],
              ["activity", "Live Activity"],
              ["broadcast", "Broadcast"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                tab === key ? "bg-[#0B0D11] text-white" : "text-[#5C6475] hover:text-[#0B0D11]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold text-[#5C6475]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E6E9F0]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                (data.system.liveFeedCount ?? 0) > 0 ? "bg-emerald-500" : "bg-[#6495ED]"
              }`}
            />
            Feeds {data.system.liveFeedCount ?? 0}/{data.system.totalMarkets ?? 11} Live
          </span>
          <span className="px-3 py-1 rounded-full bg-white border border-[#E6E9F0]">
            {data.system.aiConnected ? "Gemini 4 Ready" : "Quant Mode"}
          </span>
        </div>
      </div>

      {/* TAB 1: USERS DIRECTORY */}
      {tab === "users" && (
        <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-4 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#8E96A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-[#F4F6FB] border border-[#E6E9F0] rounded-full focus:outline-none focus:border-[#6495ED] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["bots", "Running Bot"],
                  ["admins", "Admins"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setUserFilter(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    userFilter === key
                      ? "bg-[#EEF3FD] text-[#4A7CE0]"
                      : "bg-[#F4F6FB] text-[#5C6475] hover:text-[#0B0D11]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5C6475]">No matching users.</div>
          ) : (
            <div className="divide-y divide-[#F1F3F8]">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUserId;
                const botActive = u.bot_enabled === 1;
                const isSuspended = u.status === "suspended";

                return (
                  <div
                    key={u.id}
                    className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    {/* User Identity */}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0B0D11] truncate">{u.name}</span>
                        {u.role === "admin" && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#0B0D11] text-white text-[10px] font-bold">
                            ADMIN
                          </span>
                        )}
                        {isSuspended && (
                          <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold">
                            SUSPENDED
                          </span>
                        )}
                        {botActive && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Bot • {u.bot_strategy}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5C6475] truncate">
                        {u.email} • Joined {formatRelativeTime(u.created_at)}
                      </div>
                    </div>

                    {/* Metrics + Owner Actions */}
                    <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 sm:gap-5">
                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <div className="text-[10px] text-[#5C6475]">Balance</div>
                          <div className="font-mono-num font-bold text-[#0B0D11]">
                            {formatUsd(u.balance)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#5C6475]">PnL</div>
                          <div
                            className={`font-mono-num font-bold ${
                              u.realized_pnl >= 0 ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {formatUsd(u.realized_pnl, true)}
                          </div>
                        </div>
                        <div className="hidden sm:block">
                          <div className="text-[10px] text-[#5C6475]">Record</div>
                          <div className="font-mono-num font-semibold text-[#0B0D11]">
                            {u.wins}W / {u.losses}L
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {botActive && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              updateUser(u.id, { pauseBot: true }, `Paused ${u.name}'s bot.`)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition cursor-pointer"
                          >
                            <PauseCircle className="w-3 h-3" />
                            Stop Bot
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            updateUser(
                              u.id,
                              { resetBalance: 10000 },
                              `Reset ${u.name}'s balance to $10,000.`
                            )
                          }
                          title="Reset practice balance to $10,000"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-[11px] font-semibold transition cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-[#4A7CE0]" />
                          $10k
                        </button>

                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() =>
                                updateUser(
                                  u.id,
                                  { role: u.role === "admin" ? "user" : "admin" },
                                  u.role === "admin"
                                    ? `Revoked admin from ${u.name}.`
                                    : `Promoted ${u.name} to admin.`
                                )
                              }
                              className="px-3 py-1.5 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#5C6475] hover:text-[#4A7CE0] border border-[#E6E9F0] text-[11px] font-semibold transition cursor-pointer"
                            >
                              {u.role === "admin" ? "Demote" : "Make Admin"}
                            </button>

                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() =>
                                updateUser(
                                  u.id,
                                  { status: isSuspended ? "active" : "suspended" },
                                  isSuspended
                                    ? `Reactivated ${u.name}.`
                                    : `Suspended ${u.name}.`
                                )
                              }
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                                isSuspended
                                  ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                  : "bg-[#F4F6FB] hover:bg-red-50 text-[#5C6475] hover:text-red-700 border border-[#E6E9F0]"
                              }`}
                            >
                              {isSuspended ? (
                                <>
                                  <UserCheck className="w-3 h-3" /> Activate
                                </>
                              ) : (
                                <>
                                  <UserX className="w-3 h-3" /> Suspend
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LIVE PLATFORM ACTIVITY */}
      {tab === "activity" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Recent Trades */}
          <div className="lg:col-span-7 bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
            <h2 className="text-xs font-extrabold text-[#0B0D11]">
              Recent Platform Trades ({data.recentTrades.length})
            </h2>

            {data.recentTrades.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#5C6475]">No trades yet.</div>
            ) : (
              <div className="divide-y divide-[#F1F3F8]">
                {data.recentTrades.map((t) => {
                  const dec = getDecimalsForSymbol(t.symbol);
                  const isBuy = t.direction === "BUY";
                  return (
                    <div
                      key={t.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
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
                          <div className="font-bold text-[#0B0D11] truncate">
                            {t.symbol}{" "}
                            <span className="font-normal text-[#5C6475]">
                              • {t.user_name} ({t.source === "scalping_bot" ? "Bot" : "Manual"})
                            </span>
                          </div>
                          <div className="font-mono-num text-[11px] text-[#5C6475]">
                            {formatUsd(t.size_usd)} @ {formatPrice(t.entry_price, dec)}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {t.status === "open" ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3FD] text-[#4A7CE0] text-[10px] font-bold">
                            OPEN
                          </span>
                        ) : (
                          <span
                            className={`font-mono-num font-bold ${
                              (t.realized_pnl ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {formatUsd(t.realized_pnl ?? 0, true)}
                          </span>
                        )}
                        <div className="text-[10px] text-[#7D869A] mt-0.5">
                          {formatRelativeTime(t.opened_at)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent AI Ideas + System Status */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-2.5 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
              <h2 className="text-xs font-extrabold text-[#0B0D11]">Infrastructure</h2>
              <div className="space-y-2 text-xs">
                {[
                  ["MarketHubDO", data.system.marketHub === "sleeping" ? "Idle Sleep" : `Online (${data.system.activeSockets ?? 0} ws)`, true],
                  [
                    "Production Secrets",
                    data.system.jwtSecretConfigured && data.system.brokerVaultConfigured
                      ? "Configured"
                      : "Dev Fallback",
                    Boolean(data.system.jwtSecretConfigured && data.system.brokerVaultConfigured),
                  ],
                  [
                    "AI Usage Today",
                    `${data.system.todayAiCalls ?? 0} calls · ${data.system.todayCacheHits ?? 0} cached (${data.system.dailyAiLimit ?? 50}/user)`,
                    true,
                  ],
                  [
                    "Candle Cache",
                    `${data.system.candleCacheHitRate ?? 0}% hit rate`,
                    (data.system.candleCacheHitRate ?? 0) > 0,
                  ],
                  [
                    "Live Price Feeds",
                    `${data.system.liveFeedCount ?? 0} / ${data.system.totalMarkets ?? 11} active`,
                    (data.system.liveFeedCount ?? 0) > 0,
                  ],
                  ["Gemini 4 AI", data.system.aiConnected ? "Connected" : "Quant Fallback", data.system.aiConnected],
                  [
                    "Traditional Markets",
                    data.system.twelveDataConnected ? "Twelve Data" : "Yahoo Public",
                    true,
                  ],
                  [
                    "Macro Calendar",
                    data.system.finnhubConnected ? "Finnhub Live" : "ForexFactory / Built-in",
                    true,
                  ],
                ].map(([label, state, active]) => (
                  <div
                    key={String(label)}
                    className="flex items-center justify-between py-1.5 border-b border-[#F1F3F8] last:border-b-0"
                  >
                    <span className="text-[#5C6475] font-medium">{label}</span>
                    <span
                      className={`font-mono-num text-[11px] font-bold ${
                        active ? "text-emerald-600" : "text-[#5C6475]"
                      }`}
                    >
                      {state}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 space-y-3 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
              <h2 className="text-xs font-extrabold text-[#0B0D11]">
                Recent Ideas ({data.recentIdeas.length})
              </h2>
              <div className="divide-y divide-[#F1F3F8]">
                {data.recentIdeas.slice(0, 8).map((idea) => (
                  <div
                    key={idea.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span
                        className={`font-bold mr-1.5 ${
                          idea.direction === "BUY" ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {idea.direction}
                      </span>
                      <span className="font-bold text-[#0B0D11]">{idea.symbol}</span>
                      <span className="text-[11px] text-[#5C6475] ml-1.5 capitalize">
                        {idea.source.replace("_", " ")}
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] font-semibold text-[#4A7CE0]">
                      {idea.win_probability}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BROADCAST ANNOUNCEMENT */}
      {tab === "broadcast" && (
        <div className="max-w-lg bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 sm:p-6 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)]">
          <h2 className="text-sm font-extrabold text-[#0B0D11]">Broadcast Alert</h2>
          <p className="text-xs text-[#5C6475] mt-1">
            Delivers instantly to every active trader&apos;s notification bell.
          </p>

          <form onSubmit={handleBroadcast} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ["news", "News"],
                  ["pulse", "Signal"],
                  ["trade", "Update"],
                  ["risk", "Notice"],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBcCategory(cat)}
                  className={`py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                    bcCategory === cat
                      ? "bg-[#0B0D11] text-white border-[#0B0D11]"
                      : "bg-[#F4F6FB] text-[#5C6475] border-[#E6E9F0]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <input
              aria-label="Alert title"
              type="text"
              required
              maxLength={80}
              value={bcTitle}
              onChange={(e) => setBcTitle(e.target.value)}
              placeholder="Headline (e.g. High Volatility Ahead of US CPI)"
              className="w-full px-4 py-2.5 text-sm bg-[#F4F6FB] border border-[#E6E9F0] rounded-2xl focus:outline-none focus:border-[#6495ED] focus:bg-white transition"
            />

            <textarea
              aria-label="Alert message"
              required
              rows={3}
              maxLength={320}
              value={bcMessage}
              onChange={(e) => setBcMessage(e.target.value)}
              placeholder="Short, plain-English message for all traders..."
              className="w-full px-4 py-2.5 text-sm bg-[#F4F6FB] border border-[#E6E9F0] rounded-2xl focus:outline-none focus:border-[#6495ED] focus:bg-white transition resize-none"
            />

            <button
              type="submit"
              disabled={busyAction === "broadcast" || !bcTitle.trim() || !bcMessage.trim()}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#0B0D11] hover:bg-[#1A202E] text-white text-xs sm:text-sm font-bold transition disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-[#6495ED]" />
              {busyAction === "broadcast"
                ? "Sending..."
                : `Send to ${data.kpis.totalUsers - data.kpis.suspended} Active User(s)`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
