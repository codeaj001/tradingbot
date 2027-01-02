import { Suspense, lazy, useCallback, useEffect, useState, type MouseEvent } from "react";
import {
  CandlestickChart,
  Zap,
  Newspaper,
  Bot,
  MessageSquare,
  Trophy,
  Settings,
  Shield,
  LogOut,
  Zap as ZapToast,
} from "lucide-react";
import {
  apiFetch,
  getStoredToken,
  setStoredToken,
  useMarketStream,
  type BotConfig,
  type LiveAccountSummary,
  type MarketQuote,
  type PaperAccount,
  type PaperTrade,
  type TradeIdea,
  type UserProfile,
} from "./lib/api";
import { formatUsd } from "./lib/format";
import { ApexPulseLogo } from "./components/ApexPulseLogo";
import type { ConnectProvider } from "./components/BrokerConnectModal";
import { LandingPage } from "./pages/LandingPage";

// Route-level code splitting keeps Landing Page initial bundle ultra-small and blazingly fast
const AuthScreen = lazy(() =>
  import("./components/AuthScreen").then((m) => ({ default: m.AuthScreen }))
);
const TradeTicketModal = lazy(() =>
  import("./components/TradeTicketModal").then((m) => ({ default: m.TradeTicketModal }))
);
const NotificationBell = lazy(() =>
  import("./components/NotificationBell").then((m) => ({ default: m.NotificationBell }))
);
const MarketsPage = lazy(() =>
  import("./pages/MarketsPage").then((m) => ({ default: m.MarketsPage }))
);
const PulseSignalsPage = lazy(() =>
  import("./pages/PulseSignalsPage").then((m) => ({ default: m.PulseSignalsPage }))
);
const NewsIQPage = lazy(() =>
  import("./pages/NewsIQPage").then((m) => ({ default: m.NewsIQPage }))
);
const ScalpingBotPage = lazy(() =>
  import("./pages/ScalpingBotPage").then((m) => ({ default: m.ScalpingBotPage }))
);
const AssistantPage = lazy(() =>
  import("./pages/AssistantPage").then((m) => ({ default: m.AssistantPage }))
);
const ScoreboardPage = lazy(() =>
  import("./pages/ScoreboardPage").then((m) => ({ default: m.ScoreboardPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const AdminPage = lazy(() =>
  import("./pages/AdminPage").then((m) => ({ default: m.AdminPage }))
);
const BrokerGuidePage = lazy(() =>
  import("./pages/BrokerGuidePage").then((m) => ({ default: m.BrokerGuidePage }))
);

const BROKER_GUIDE_PROVIDERS = new Set<ConnectProvider>(["binance", "bybit", "mt5", "oanda"]);

function parseBrokerGuideProvider(path: string): ConnectProvider | null {
  if (path === "/guides/brokers") return "binance";
  const match = path.match(/^\/guides\/brokers\/([a-z0-9]+)$/i);
  if (!match) return null;
  const candidate = match[1].toLowerCase() as ConnectProvider;
  return BROKER_GUIDE_PROVIDERS.has(candidate) ? candidate : "binance";
}

type NavKey =
  | "markets"
  | "pulse"
  | "newsiq"
  | "bot"
  | "assistant"
  | "scoreboard"
  | "settings"
  | "admin";

const PROTECTED_PATHS = new Set<string>([
  "/markets",
  "/pulse",
  "/newsiq",
  "/bot",
  "/assistant",
  "/scoreboard",
  "/settings",
  "/admin",
]);

const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: typeof CandlestickChart }> = [
  { key: "markets", label: "Markets", icon: CandlestickChart },
  { key: "pulse", label: "Pulse", icon: Zap },
  { key: "newsiq", label: "NewsIQ", icon: Newspaper },
  { key: "bot", label: "Bot", icon: Bot },
  { key: "assistant", label: "Ask", icon: MessageSquare },
  { key: "scoreboard", label: "Score", icon: Trophy },
];

function normalizePath(rawPath: string): string {
  const clean = rawPath.replace(/\/+$/, "");
  return clean || "/";
}

function getInitialPath(): string {
  const params = new URLSearchParams(window.location.search);
  const legacyView = params.get("view");
  if (legacyView === "login") return "/login";
  if (legacyView === "register") return "/register";
  return normalizePath(window.location.pathname);
}

function PageFallback() {
  return (
    <div className="py-16 flex items-center justify-center">
      <ApexPulseLogo variant="badge" size="sm" />
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(getInitialPath);
  const [pendingConnectBroker, setPendingConnectBroker] = useState<ConnectProvider | null>(null);
  const [booting, setBooting] = useState(() => Boolean(getStoredToken()));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [account, setAccount] = useState<PaperAccount | null>(null);
  const [liveAccount, setLiveAccount] = useState<LiveAccountSummary | null>(null);
  const [botSummary, setBotSummary] = useState<BotConfig | null>(null);
  const [executionMode, setExecutionMode] = useState<"practice" | "live">("practice");
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [marketsRefreshKey, setMarketsRefreshKey] = useState(0);

  const [fallbackQuotes, setFallbackQuotes] = useState<MarketQuote[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [openTrades, setOpenTrades] = useState<PaperTrade[]>([]);
  const [equity, setEquity] = useState<number>(10000);

  const [ticketState, setTicketState] = useState<{
    open: boolean;
    quote: MarketQuote | null;
    idea: TradeIdea | null;
  }>({ open: false, quote: null, idea: null });
  const [pulseToast, setPulseToast] = useState<TradeIdea | null>(null);

  const navigate = useCallback((to: string, replace = false) => {
    const target = normalizePath(to);
    if (normalizePath(window.location.pathname) !== target) {
      if (replace) {
        window.history.replaceState(null, "", target);
      } else {
        window.history.pushState(null, "", target);
      }
    }
    setPathname(target);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const { quotes: streamQuotes, latestPulse } = useMarketStream(Boolean(user));
  const quotes = streamQuotes.length > 0 ? streamQuotes : fallbackQuotes;

  useEffect(() => {
    if (!latestPulse) return;
    setPulseToast(latestPulse);
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(`MYK Pulse: ${latestPulse.direction} ${latestPulse.symbol}`, {
          body: `Entry ${latestPulse.entry_price} • TP ${latestPulse.take_profit} (${latestPulse.win_probability}% est.)`,
        });
      } catch {
        // ignore notification errors
      }
    }
    const t = window.setTimeout(() => setPulseToast(null), 6500);
    return () => window.clearTimeout(t);
  }, [latestPulse]);

  const refreshProfileAndTrades = useCallback(async () => {
    try {
      const [me, marketsRes, tradesRes] = await Promise.all([
        apiFetch<{
          user: UserProfile;
          account: PaperAccount;
          liveAccount?: LiveAccountSummary;
          bot: { mode: "manual" | "auto"; enabled: number; daily_loss_limit: number } | null;
          unreadAlerts: number;
          tradingMode?: "practice" | "live";
        }>("/api/auth/me"),
        apiFetch<{ quotes: MarketQuote[]; watchlist: string[] }>("/api/markets"),
        apiFetch<{ openTrades: PaperTrade[]; equity: number; account: PaperAccount }>("/api/trades"),
      ]);
      setUser(me.user);
      setAccount(tradesRes.account || me.account);
      setLiveAccount(me.liveAccount ?? null);
      setUnreadAlerts(me.unreadAlerts);
      setExecutionMode(me.tradingMode === "live" ? "live" : "practice");
      if (me.bot) {
        setBotSummary({
          mode: me.bot.mode,
          enabled: me.bot.enabled === 1,
          risk_per_trade_pct: 1,
          daily_loss_limit: me.bot.daily_loss_limit,
          allowed_markets: [],
          max_open_positions: 3,
        });
      }
      setFallbackQuotes(marketsRes.quotes);
      setWatchlist(marketsRes.watchlist);
      setOpenTrades(tradesRes.openTrades);
      setEquity(tradesRes.equity);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (!getStoredToken()) return;
    refreshProfileAndTrades().finally(() => setBooting(false));
  }, [refreshProfileAndTrades]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => {
      apiFetch<{ openTrades: PaperTrade[]; equity: number; account: PaperAccount }>("/api/trades")
        .then((res) => {
          setOpenTrades(res.openTrades);
          setEquity(res.equity);
          if (res.account) setAccount(res.account);
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(timer);
  }, [user]);

  // Declarative URL guards once initial auth check finishes
  useEffect(() => {
    if (booting) return;
    const isGuideRoute = parseBrokerGuideProvider(pathname) !== null;

    if (!user) {
      if (isGuideRoute) return;
      if (PROTECTED_PATHS.has(pathname)) {
        navigate("/login", true);
      } else if (pathname !== "/" && pathname !== "/login" && pathname !== "/register") {
        navigate("/", true);
      }
      return;
    }

    if (pathname === "/login" || pathname === "/register") {
      navigate("/markets", true);
      return;
    }

    if (pathname === "/admin" && user.role !== "admin") {
      navigate("/markets", true);
      return;
    }

    if (pathname !== "/" && !isGuideRoute && !PROTECTED_PATHS.has(pathname)) {
      navigate("/markets", true);
    }
  }, [booting, user, pathname, navigate]);

  const handleToggleWatchlist = async (symbol: string) => {
    const res = await apiFetch<{ watchlist: string[] }>("/api/watchlist/toggle", {
      method: "POST",
      body: JSON.stringify({ symbol }),
    });
    setWatchlist(res.watchlist);
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setAccount(null);
    setExecutionMode("practice");
    navigate("/");
  };

  const handleAppLogoClick = () => {
    if (pathname === "/markets") {
      refreshProfileAndTrades();
      setMarketsRefreshKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate("/markets");
    }
  };

  const handleLinkNav = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(path);
  };

  // Never flash a spinner on public Landing Page "/"
  if (booting && pathname !== "/") {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
        <ApexPulseLogo variant="badge" size="md" />
      </div>
    );
  }

  // Index Landing Page "/" is always available at "/"
  if (pathname === "/") {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        onOpenApp={() => navigate("/markets")}
        onLogoClick={() => navigate("/markets")}
        onGetStarted={() => navigate(user ? "/markets" : "/register")}
        onSignIn={() => navigate(user ? "/markets" : "/login")}
      />
    );
  }

  const guideProvider = parseBrokerGuideProvider(pathname);

  // Public Auth Routes (/login, /register) and Public Broker Setup Guides (/guides/brokers/:provider)
  if (!user) {
    if (guideProvider) {
      return (
        <div className="min-h-screen bg-[#F4F6FB] text-[#0B0D11] p-4 sm:p-8">
          <Suspense fallback={<PageFallback />}>
            <BrokerGuidePage
              provider={guideProvider}
              isAuthenticated={false}
              onSelectProvider={(p) => navigate(`/guides/brokers/${p}`)}
              onBackToSettings={() => navigate("/login")}
            />
          </Suspense>
        </div>
      );
    }

    const authMode: "login" | "register" = pathname === "/register" ? "register" : "login";
    return (
      <Suspense fallback={<PageFallback />}>
        <AuthScreen
          initialMode={authMode}
          onBack={() => navigate("/")}
          onModeChange={(nextMode) => navigate(nextMode === "register" ? "/register" : "/login")}
          onSuccess={(u, acc) => {
            setUser(u);
            setAccount(acc);
            setEquity(acc.balance);
            refreshProfileAndTrades();
            navigate("/markets");
          }}
        />
      </Suspense>
    );
  }

  const activeTab: NavKey = guideProvider
    ? "settings"
    : PROTECTED_PATHS.has(pathname)
    ? (pathname.slice(1) as NavKey)
    : "markets";
  const isMarkets = !guideProvider && activeTab === "markets";

  return (
    <div
      className={`bg-[#F4F6FB] text-[#0B0D11] flex flex-col lg:flex-row ${
        isMarkets ? "min-h-screen lg:h-screen lg:overflow-hidden" : "min-h-screen"
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 bg-white/95 backdrop-blur-md border-r border-[#E6E9F0]/90 px-3.5 py-5 justify-between">
        <div>
          <div className="px-2.5 mb-7">
            <button
              type="button"
              onClick={handleAppLogoClick}
              aria-label={pathname === "/markets" ? "Refresh Markets" : "Go to Markets"}
              className="text-left cursor-pointer hover:opacity-85 transition"
            >
              <ApexPulseLogo variant="wordmark" size="sm" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <a
                  key={item.key}
                  href={`/${item.key}`}
                  onClick={handleLinkNav(`/${item.key}`)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#0B0D11] text-white shadow-[0_10px_24px_-12px_rgba(11,13,17,0.45)]"
                      : "text-[#5C6475] hover:bg-[#F4F6FB] hover:text-[#0B0D11]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <item.icon
                      className={`w-4 h-4 ${active ? "text-[#6495ED]" : "text-[#7D869A]"}`}
                    />
                    {item.label}
                  </span>
                  {item.key === "bot" && botSummary?.enabled && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  )}
                </a>
              );
            })}

            {user.role === "admin" && (
              <div className="pt-2.5 mt-2.5 border-t border-[#F1F3F8]">
                <a
                  href="/admin"
                  onClick={handleLinkNav("/admin")}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer ${
                    activeTab === "admin"
                      ? "bg-[#0B0D11] text-white shadow-[0_10px_24px_-12px_rgba(11,13,17,0.45)]"
                      : "text-[#5C6475] hover:bg-[#F4F6FB] hover:text-[#0B0D11]"
                  }`}
                >
                  <Shield
                    className={`w-4 h-4 ${activeTab === "admin" ? "text-[#6495ED]" : "text-[#4A7CE0]"}`}
                  />
                  Admin
                </a>
              </div>
            )}
          </nav>
        </div>

        <div className="flex items-center justify-between px-2.5 pt-3.5 border-t border-[#F1F3F8]">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0B0D11] truncate">{user.name}</div>
            <div
              className={`text-[11px] font-semibold ${
                executionMode === "live" ? "text-emerald-600" : "text-[#5C6475]"
              }`}
            >
              {executionMode === "live" ? "Live Brokers" : "Practice"}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="p-2 rounded-full text-[#5C6475] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={`flex-1 min-w-0 lg:pl-56 flex flex-col overflow-x-hidden ${
          isMarkets ? "min-h-screen lg:h-screen lg:overflow-hidden" : "min-h-screen"
        }`}
      >
        <header className="sticky top-0 z-20 bg-[#F4F6FB]/85 backdrop-blur-md border-b border-[#E6E9F0]/80 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleAppLogoClick}
              aria-label={pathname === "/markets" ? "Refresh Markets" : "Go to Markets"}
              className="lg:hidden cursor-pointer hover:opacity-85 transition"
            >
              <ApexPulseLogo variant="mark" size="sm" />
            </button>
            <a
              href="/settings"
              onClick={handleLinkNav("/settings")}
              className={`text-[11px] font-bold px-3 py-1 rounded-full transition cursor-pointer ${
                executionMode === "live"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  : "bg-white text-[#4A7CE0] border border-[#E6E9F0] hover:border-[#6495ED]"
              }`}
            >
              {executionMode === "live" ? "Live Brokers" : "Practice"}
            </a>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {executionMode === "live" ? (
              <a
                href="/settings"
                onClick={handleLinkNav("/settings")}
                title={`Verified balance across ${liveAccount?.activeBrokers ?? 0} live broker(s)`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 font-mono-num text-sm font-extrabold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {formatUsd(liveAccount?.totalBalance ?? 0)}
                {liveAccount?.currency && liveAccount.currency !== "USD" && (
                  <span className="text-[10px] font-bold opacity-80">{liveAccount.currency}</span>
                )}
              </a>
            ) : (
              <div className="font-mono-num text-sm font-extrabold text-[#0B0D11]">
                {formatUsd(equity)}
              </div>
            )}

            <a
              href="/bot"
              onClick={handleLinkNav("/bot")}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                botSummary?.enabled
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white text-[#5C6475] border-[#E6E9F0] hover:border-[#6495ED]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  botSummary?.enabled ? "bg-emerald-500 animate-pulse" : "bg-[#AEB7C9]"
                }`}
              />
              Bot {botSummary?.enabled ? "ON" : "OFF"}
            </a>

            <Suspense fallback={null}>
              <NotificationBell
                unreadCount={unreadAlerts}
                onReadAll={() => setUnreadAlerts(0)}
              />
            </Suspense>

            {user.role === "admin" && (
              <a
                href="/admin"
                onClick={handleLinkNav("/admin")}
                aria-label="Admin dashboard"
                title="Admin Dashboard"
                className={`lg:hidden w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                  activeTab === "admin"
                    ? "bg-[#0B0D11] text-[#6495ED] border-[#0B0D11]"
                    : "bg-white text-[#4A7CE0] border-[#E6E9F0] hover:border-[#6495ED]"
                }`}
              >
                <Shield className="w-4 h-4" />
              </a>
            )}

            <a
              href="/settings"
              onClick={handleLinkNav("/settings")}
              aria-label="Settings"
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                activeTab === "settings"
                  ? "bg-[#0B0D11] text-white border-[#0B0D11]"
                  : "bg-white text-[#5C6475] border-[#E6E9F0] hover:border-[#6495ED]"
              }`}
            >
              <Settings className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="lg:hidden w-9 h-9 rounded-full bg-white border border-[#E6E9F0] flex items-center justify-center text-[#5C6475] hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main
          className={
            isMarkets
              ? "flex-1 min-w-0 min-h-0 flex flex-col p-3 sm:p-4 lg:p-3.5 pb-24 lg:pb-3.5 max-w-[1600px] w-full mx-auto lg:overflow-hidden"
              : "flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto"
          }
        >
          <Suspense fallback={<PageFallback />}>
            {guideProvider ? (
              <BrokerGuidePage
                provider={guideProvider}
                isAuthenticated
                onSelectProvider={(p) => navigate(`/guides/brokers/${p}`)}
                onBackToSettings={(autoOpen) => {
                  if (autoOpen) setPendingConnectBroker(autoOpen);
                  navigate("/settings");
                }}
              />
            ) : (
              <>
                {activeTab === "markets" && (
                  <MarketsPage
                    quotes={quotes}
                    watchlist={watchlist}
                    onToggleWatchlist={handleToggleWatchlist}
                    openTrades={openTrades}
                    onRefreshTrades={refreshProfileAndTrades}
                    onOpenTradeTicket={(quote, idea = null) =>
                      setTicketState({ open: true, quote, idea })
                    }
                    executionMode={executionMode}
                    refreshNonce={marketsRefreshKey}
                  />
                )}
                {activeTab === "pulse" && (
                  <PulseSignalsPage
                    quotes={quotes}
                    latestPulse={latestPulse}
                    onOpenTradeTicket={(quote, idea) => setTicketState({ open: true, quote, idea })}
                  />
                )}
                {activeTab === "newsiq" && (
                  <NewsIQPage
                    quotes={quotes}
                    onOpenTradeTicket={(quote, idea) => setTicketState({ open: true, quote, idea })}
                  />
                )}
                {activeTab === "bot" && (
                  <ScalpingBotPage
                    quotes={quotes}
                    onBotUpdated={refreshProfileAndTrades}
                    executionMode={executionMode}
                  />
                )}
                {activeTab === "assistant" && <AssistantPage quotes={quotes} />}
                {activeTab === "scoreboard" && (
                  <ScoreboardPage onAccountReset={refreshProfileAndTrades} />
                )}
                {activeTab === "settings" && (
                  <SettingsPage
                    user={user}
                    onModeChanged={refreshProfileAndTrades}
                    onOpenGuide={(provider) => navigate(`/guides/brokers/${provider}`)}
                    initialConnectProvider={pendingConnectBroker}
                    onInitialConnectConsumed={() => setPendingConnectBroker(null)}
                  />
                )}
                {activeTab === "admin" && user.role === "admin" && (
                  <AdminPage currentUserId={user.id} />
                )}
              </>
            )}
          </Suspense>
        </main>
      </div>

      {/* Live Pulse Signal Toast */}
      {pulseToast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 max-w-xs bg-[#0B0D11] text-white border border-white/15 rounded-2xl px-4 py-3 shadow-xl flex items-center gap-3">
          <span className="w-8 h-8 rounded-xl bg-[#6495ED]/20 text-[#6495ED] flex items-center justify-center shrink-0">
            <ZapToast className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold truncate">
              Pulse: {pulseToast.direction} {pulseToast.symbol}
            </div>
            <div className="font-mono-num text-[11px] text-[#9AA3B5]">
              Entry {pulseToast.entry_price} • {pulseToast.win_probability}% est.
            </div>
          </div>
          <a
            href="/pulse"
            onClick={(e) => {
              e.preventDefault();
              navigate("/pulse");
              setPulseToast(null);
            }}
            className="text-xs font-bold text-[#6495ED] hover:underline shrink-0 cursor-pointer"
          >
            View
          </a>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6E9F0] grid grid-cols-6 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.key;
          return (
            <a
              key={item.key}
              href={`/${item.key}`}
              onClick={handleLinkNav(`/${item.key}`)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold transition ${
                active ? "text-[#4A7CE0]" : "text-[#5C6475]"
              }`}
            >
              <item.icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      <Suspense fallback={null}>
        <TradeTicketModal
          open={ticketState.open}
          onClose={() => setTicketState({ open: false, quote: null, idea: null })}
          onSuccess={refreshProfileAndTrades}
          quote={ticketState.quote}
          prefillIdea={ticketState.idea}
          availableBalance={
            executionMode === "live"
              ? liveAccount?.totalBalance ?? 0
              : account?.balance ?? 10000
          }
          executionMode={executionMode}
        />
      </Suspense>
    </div>
  );
}
