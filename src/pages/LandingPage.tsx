import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CandlestickChart,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ApexPulseLogo } from "../components/ApexPulseLogo";
import { apiUrl } from "../lib/api";
import { formatPrice } from "../lib/format";
import type { MarketQuote } from "../lib/api";

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  isAuthenticated?: boolean;
  onOpenApp?: () => void;
  onLogoClick?: () => void;
}

const CAPABILITIES_3D = [
  {
    id: "markets",
    title: "Interactive Chart Levels",
    sub: "Drag Entry, Stop Loss, and Take Profit directly on the live chart.",
    image: "/icon-3d-chart.png",
    tag: "Charts",
  },
  {
    id: "copilot",
    title: "AI & News Copilot",
    sub: "Read price action and NewsIQ catalysts side by side in Adjust or Auto mode.",
    image: "/icon-3d-copilot.jpg",
    tag: "Copilot",
  },
  {
    id: "bot",
    title: "One-Switch Scalping Bot",
    sub: "Pick speed, daily safety limit, and markets in three simple steps.",
    image: "/icon-3d-bot.png",
    tag: "Automation",
  },
  {
    id: "safety",
    title: "Trade-Only Security",
    sub: "Encrypted Binance, Bybit, OANDA & MT5 keys with withdrawals blocked.",
    image: "/icon-3d-shield.png",
    tag: "Non-Custodial",
  },
];

const REVEAL_WORDS = [
  "Every",
  "chart",
  "level,",
  "macro",
  "catalyst,",
  "and",
  "automated",
  "trade,",
  "unified",
  "in",
  "one",
  "calm",
  "AI",
  "workspace.",
];

const FALLBACK_QUOTES: Array<{ symbol: string; name: string; price: number; decimals: number; changePct24h: number }> = [
  { symbol: "XAU/USD", name: "Gold Spot", price: 2684.4, decimals: 2, changePct24h: 0.64 },
  { symbol: "BTC/USD", name: "Bitcoin", price: 96420.5, decimals: 2, changePct24h: 2.18 },
  { symbol: "EUR/USD", name: "Euro Dollar", price: 1.0842, decimals: 5, changePct24h: 0.22 },
  { symbol: "SPX500", name: "S&P 500", price: 5988.25, decimals: 2, changePct24h: 0.48 },
];

export function LandingPage({
  onGetStarted,
  onSignIn,
  isAuthenticated = false,
  onOpenApp,
  onLogoClick,
}: LandingPageProps) {
  const [ticker, setTicker] = useState<MarketQuote[]>([]);
  const [revealedCount, setRevealedCount] = useState(REVEAL_WORDS.length);
  const [demoToggles, setDemoToggles] = useState<Record<string, boolean>>({
    "XAU/USD Gold": true,
    "BTC/USD": true,
    "EUR/USD": false,
  });

  const revealSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    fetch(apiUrl("/api/public/ticker"))
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { quotes?: MarketQuote[] } | null) => {
        if (data?.quotes) setTicker(data.quotes);
      })
      .catch(() => {});
  }, []);

  // Word-by-word scroll reveal via IntersectionObserver
  useEffect(() => {
    const el = revealSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    setRevealedCount(0);

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          let count = 0;
          timer = window.setInterval(() => {
            count += 1;
            setRevealedCount(count);
            if (count >= REVEAL_WORDS.length && timer) {
              window.clearInterval(timer);
            }
          }, 65);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, []);

  const toggleDemo = (key: string) => {
    setDemoToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const primaryAction = isAuthenticated && onOpenApp ? onOpenApp : onGetStarted;
  const displayQuotes = ticker.length > 0 ? ticker.slice(0, 4) : FALLBACK_QUOTES;

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#0B0D11] flex flex-col">
      {/* Floating Translucent Minimal Navbar */}
      <div className="sticky top-3 z-30 px-4 sm:px-6 pt-3">
        <header className="max-w-5xl mx-auto h-14 px-3.5 sm:px-5 rounded-full bg-white/80 backdrop-blur-md border border-[#E6E9F0]/90 shadow-[0_10px_30px_-18px_rgba(11,13,17,0.12)] flex items-center justify-between gap-4">
          <a
            href={isAuthenticated ? "/markets" : "/"}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                if (isAuthenticated && onLogoClick) {
                  onLogoClick();
                } else {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }
            }}
            className="shrink-0 cursor-pointer"
          >
            <ApexPulseLogo variant="wordmark" size="sm" />
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#5C6475]"
            aria-label="Landing navigation"
          >
            <a href="#top" className="text-[#0B0D11] hover:text-[#4A7CE0] transition">
              Home
            </a>
            <a href="#features" className="hover:text-[#0B0D11] transition">
              Features
            </a>
            <a href="#copilot" className="hover:text-[#0B0D11] transition">
              Copilot
            </a>
            <a href="#bot" className="hover:text-[#0B0D11] transition">
              Bot
            </a>
            <a href="#practice" className="hover:text-[#0B0D11] transition">
              Practice
            </a>
          </nav>

          {isAuthenticated && onOpenApp ? (
            <button
              type="button"
              onClick={onOpenApp}
              className="inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#1E2433] text-white text-xs font-semibold transition duration-300 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              Open Markets
            </button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onSignIn}
                className="hidden sm:inline-block px-2.5 py-1.5 text-xs font-semibold text-[#5C6475] hover:text-[#0B0D11] transition cursor-pointer"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full bg-[#F8F9FB] hover:bg-[#EEF3FD] text-[#0B0D11] border border-[#E6E9F0] text-xs font-semibold transition duration-300 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-white border border-[#E6E9F0] text-[#0B0D11] flex items-center justify-center shadow-2xs">
                  <ArrowRight className="w-3 h-3" />
                </span>
                Get started
              </button>
            </div>
          )}
        </header>
      </div>

      <main id="top" className="flex-1">
        {/* SECTION 1: ASYMMETRIC EDITORIAL HERO + 3D FINTECH BULL MASCOT + FLOATING CARDS */}
        <section className="relative px-4 sm:px-6 pt-10 sm:pt-14 pb-20 sm:pb-24 overflow-hidden">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
              {/* Left Editorial Copy & Signature Split-Pill CTA */}
              <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full bg-white border border-[#E6E9F0] shadow-[0_4px_14px_-6px_rgba(11,13,17,0.08)]">
                  <span className="w-5 h-5 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
                    <Sparkles className="w-3 h-3" />
                  </span>
                  <span className="text-xs font-bold text-[#0B0D11]">AI-Powered Trading</span>
                </div>

                <h1 className="text-4xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-[1.05] hero-ink-gradient">
                  Know your charts.
                  <br />
                  Trade with AI.
                </h1>

                <p className="text-sm sm:text-base text-[#5C6475] max-w-[420px] mx-auto lg:mx-0 leading-relaxed">
                  Stay on top of live market levels, macro news, and automated scalping in one clean view.
                </p>

                {/* Signature Dark Split-Pill CTA + Trust Micro-Proof */}
                <div className="pt-1 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <button
                    type="button"
                    onClick={primaryAction}
                    className="group inline-flex items-center gap-3.5 pl-1.5 pr-6 py-1.5 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-sm font-semibold shadow-[0_14px_34px_-12px_rgba(11,13,17,0.38)] transition duration-300 cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-[#6495ED] group-hover:bg-[#4A7CE0] text-white flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                    <span>{isAuthenticated ? "Open Markets" : "Get started"}</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-2" aria-hidden="true">
                      <span className="w-7 h-7 rounded-full bg-[#0B0D11] text-white border-2 border-[#F4F6FB] font-mono-num text-[9px] font-bold flex items-center justify-center">
                        AU
                      </span>
                      <span className="w-7 h-7 rounded-full bg-[#6495ED] text-white border-2 border-[#F4F6FB] font-mono-num text-[9px] font-bold flex items-center justify-center">
                        BT
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white text-[#0B0D11] border-2 border-[#F4F6FB] font-mono-num text-[9px] font-bold flex items-center justify-center shadow-2xs">
                        FX
                      </span>
                    </div>
                    <div className="text-left leading-tight">
                      <div className="text-[11px] font-bold text-[#0B0D11]">$10k free practice</div>
                      <div className="text-[10px] text-[#5C6475]">Zero withdrawal access</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 3D FinTech Bull Mascot + Floating Tilted Metric Cards */}
              <div className="lg:col-span-6 relative flex items-center justify-center pt-2 lg:pt-0">
                <div className="relative w-full max-w-[440px] flex items-center justify-center">
                  {/* Bespoke 3D AI Bull Mascot (seamlessly matched to #F4F6FB canvas) */}
                  <img
                    src="/mascot-bull-hero.png"
                    alt="MYK Trading 3D AI Bull Mascot"
                    width={840}
                    height={840}
                    fetchPriority="high"
                    className="w-[270px] sm:w-[370px] lg:w-[410px] h-auto object-contain select-none pointer-events-none mascot-blend-mask"
                  />

                  {/* Floating Tilted Card Left (mirrors "Liquidity 82%" card) */}
                  <div className="float-card-left absolute left-1 sm:left-0 bottom-7 sm:bottom-10 w-[132px] sm:w-[162px] rounded-2xl bg-white/95 backdrop-blur-xs border border-[#E6E9F0] p-3 sm:p-3.5 shadow-[0_18px_40px_-16px_rgba(11,13,17,0.16)]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#0B0D11]">AI Signal</span>
                      <span className="font-mono-num text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#EEF3FD] text-[#4A7CE0]">
                        +1.8R
                      </span>
                    </div>
                    <div className="text-[10px] text-[#5C6475] mt-0.5">XAU/USD Gold</div>
                    <div className="mt-3 sm:mt-4 flex items-baseline justify-between">
                      <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#0B0D11]">
                        68%
                      </span>
                      <span className="text-emerald-600 text-xs font-bold" aria-hidden="true">
                        ▲
                      </span>
                    </div>
                  </div>

                  {/* Floating Tilted Card Right (mirrors "Reduction 96% Mon/Tue/Wed" card beside shoulder) */}
                  <div className="float-card-right absolute right-0 sm:-right-4 lg:-right-6 top-[46%] sm:top-[42%] w-[136px] sm:w-[168px] rounded-2xl bg-white/95 backdrop-blur-xs border border-[#E6E9F0] p-2.5 sm:p-3.5 shadow-[0_18px_40px_-16px_rgba(11,13,17,0.16)]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#0B0D11]">Alignment</span>
                      <span className="font-mono-num text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#F8F9FB] text-[#5C6475] border border-[#E6E9F0]">
                        +18%
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-1 text-center">
                      {(
                        [
                          ["1", "15m", true],
                          ["2", "1H", false],
                          ["3", "4H", false],
                        ] as const
                      ).map(([idx, tf, active]) => (
                        <div
                          key={tf}
                          className={`rounded-lg py-1 px-1 ${
                            active
                              ? "bg-[#EEF3FD] text-[#4A7CE0]"
                              : "bg-[#F8F9FB] text-[#5C6475]"
                          }`}
                        >
                          <div className="font-mono-num text-[9px] font-bold">{idx}</div>
                          <div className="text-[9px] font-semibold">{tf}</div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#0B0D11]">
                        96%
                      </span>
                      <span className="text-emerald-600 text-xs font-bold" aria-hidden="true">
                        ▲
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* OVERLAPPING GLASS-FRAMED LIVE APP PREVIEW (mirrors "Projected balance" panel) */}
            <div className="relative z-20 -mt-6 sm:-mt-10 rounded-[28px] sm:rounded-[32px] bg-white/75 backdrop-blur-md p-2 sm:p-3 border border-white shadow-[0_28px_80px_-28px_rgba(11,13,17,0.14)]">
              <div className="rounded-[22px] bg-white border border-[#ECEFF6] flex overflow-hidden">
                {/* Left Mini Icon Rail */}
                <div className="hidden sm:flex w-14 shrink-0 flex-col items-center justify-between py-5 border-r border-[#F1F3F8] bg-[#FAFBFD]">
                  <ApexPulseLogo variant="mark" size="sm" />
                  <div className="flex flex-col items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#6495ED] text-white flex items-center justify-center shadow-xs">
                      <CandlestickChart className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-xl text-[#7D869A] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-xl text-[#7D869A] flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-xl text-[#7D869A] flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                </div>

                {/* Main Live Equity & Market Preview Area */}
                <div className="flex-1 p-5 sm:p-7 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.03em] text-[#0B0D11]">
                        Live Equity
                      </h2>
                      <div className="flex items-center gap-2 mt-1 text-xs text-[#5C6475]">
                        <span className="w-2 h-2 rounded-full bg-[#6495ED]" aria-hidden="true" />
                        <span>No daily loss limit breached · Practice $10,000</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-full bg-[#F8F9FB] border border-[#E6E9F0] font-mono-num text-[11px] font-semibold text-[#5C6475]">
                        15m · 1H · 4H
                      </span>
                      <button
                        type="button"
                        onClick={primaryAction}
                        aria-label="Open trading workspace"
                        className="w-8 h-8 rounded-full bg-[#0B0D11] hover:bg-[#6495ED] text-white flex items-center justify-center transition duration-300 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Highlight Setup Card + Real Live Ticker Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    {/* Floating Foreground Performance Card (mirrors "Income $27,500 +18%") */}
                    <div className="md:col-span-4 rounded-2xl bg-[#FAFBFD] border border-[#E6E9F0] p-4 sm:p-5 flex flex-col justify-between shadow-[0_14px_30px_-16px_rgba(11,13,17,0.10)] md:-rotate-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#5C6475]">Practice Equity</span>
                        <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0B0D11] text-white">
                          +18%
                        </span>
                      </div>
                      <div className="my-3">
                        <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[#0B0D11]">
                          $10,342
                        </div>
                        <div className="font-mono-num text-xs font-bold text-emerald-600 mt-0.5">
                          +$342.50 today
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t border-[#E6E9F0] text-[11px] text-[#5C6475]">
                        <span>Entry · SL · TP live</span>
                        <span className="font-bold text-[#4A7CE0]">Adjust | Auto</span>
                      </div>
                    </div>

                    {/* Live Feed Market Tiles */}
                    <div className="md:col-span-8 grid grid-cols-2 gap-3">
                      {displayQuotes.map((q) => {
                        const up = q.changePct24h >= 0;
                        return (
                          <button
                            key={q.symbol}
                            type="button"
                            onClick={primaryAction}
                            className="group rounded-2xl bg-[#F8F9FB] hover:bg-white border border-[#ECEFF6] hover:border-[#6495ED] p-4 text-left flex flex-col justify-between transition duration-300 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#0B0D11]">
                                {q.symbol}
                              </span>
                              <span
                                className={`font-mono-num text-[11px] font-bold ${
                                  up ? "text-emerald-600" : "text-red-600"
                                }`}
                              >
                                {up ? "+" : ""}
                                {q.changePct24h.toFixed(2)}%
                              </span>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between">
                              <span className="font-mono-num text-base sm:text-lg font-extrabold text-[#0B0D11]">
                                {formatPrice(q.price, q.decimals)}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#AEB7C9] group-hover:text-[#6495ED] transition" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: MANDATORY WORD-BY-WORD SCROLL REVEAL STATEMENT */}
        <section
          ref={revealSectionRef}
          className="px-4 sm:px-6 py-20 sm:py-28 bg-white border-t border-[#E6E9F0]"
        >
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-3xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.18]">
              {REVEAL_WORDS.map((word, idx) => {
                const active = idx < revealedCount;
                const isAccent = word === "calm" || word === "AI";
                return (
                  <span
                    key={`${word}-${idx}`}
                    className={`inline-block mr-[0.28em] transition-colors duration-500 ${
                      active
                        ? isAccent
                          ? "text-[#6495ED]"
                          : "text-[#0B0D11]"
                        : "text-[#D7DCE8]"
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          </div>
        </section>

        {/* SECTION 3: 3D STUDIO ICONS & CORE CAPABILITIES BENTO */}
        <section
          id="features"
          className="px-4 sm:px-6 py-20 sm:py-28 bg-[#F8F9FB] border-t border-[#E6E9F0]"
        >
          <div className="max-w-5xl mx-auto space-y-12">
            <div className="max-w-xl mx-auto text-center space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.035em] text-[#0B0D11]">
                Built for speed, clarity, and control.
              </h2>
              <p className="text-sm sm:text-base text-[#5C6475]">
                Four focused tools engineered to fit in one calm trading screen.
              </p>
            </div>

            {/* 4 Real 3D Icon Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {CAPABILITIES_3D.map((item) => (
                <div
                  key={item.id}
                  id={item.id}
                  className="group rounded-3xl bg-white border border-[#E6E9F0] hover:border-[#6495ED]/60 p-5 flex flex-col justify-between transition duration-300 shadow-[0_10px_30px_-20px_rgba(11,13,17,0.08)]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono-num text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F8F9FB] text-[#5C6475] border border-[#ECEFF6]">
                        {item.tag}
                      </span>
                    </div>

                    <div className="h-36 flex items-center justify-center overflow-hidden rounded-2xl bg-white">
                      <img
                        src={item.image}
                        alt={item.title}
                        width={640}
                        height={640}
                        loading="lazy"
                        className="w-32 h-32 object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:scale-105"
                      />
                    </div>
                  </div>

                  <div className="pt-4 space-y-1.5">
                    <h3 className="text-base font-extrabold text-[#0B0D11]">{item.title}</h3>
                    <p className="text-xs text-[#5C6475] leading-relaxed">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tactile Practice Scalping Preview Bar */}
            <div className="rounded-3xl bg-white border border-[#E6E9F0] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1 max-w-sm">
                <div className="text-sm font-extrabold text-[#0B0D11]">
                  Test automated scalping risk-free
                </div>
                <p className="text-xs text-[#5C6475]">
                  Toggle markets on or off anytime with a hard daily loss cap.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {Object.entries(demoToggles).map(([market, isOn]) => (
                  <button
                    key={market}
                    type="button"
                    onClick={() => toggleDemo(market)}
                    className={`inline-flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      isOn
                        ? "bg-[#EEF3FD]/70 border-[#6495ED] text-[#0B0D11]"
                        : "bg-[#F8F9FB] border-[#E6E9F0] text-[#5C6475]"
                    }`}
                  >
                    <span>{market}</span>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                        isOn ? "bg-[#6495ED] justify-end" : "bg-[#DCE1EC] justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: CONTRASTING JET BLACK PRACTICE CTA BAND */}
        <section
          id="practice"
          className="relative bg-[#0B0D11] text-white px-4 sm:px-6 py-20 sm:py-28 overflow-hidden"
        >
          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-7">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.12]">
              Practice with{" "}
              <span className="inline-block bg-[#6495ED] text-white px-3 py-0.5 rounded-xl font-mono-num">
                $10,000
              </span>
              <br />
              virtual funds
            </h2>

            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={primaryAction}
                className="group inline-flex items-center gap-4 pl-2 pr-7 py-2 rounded-full bg-white text-[#0B0D11] hover:bg-[#EEF3FD] text-sm sm:text-base font-extrabold shadow-xl transition duration-300 cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full bg-[#6495ED] text-white flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
                  <ArrowRight className="w-4 h-4" />
                </span>
                <span>{isAuthenticated ? "Open Markets" : "Launch Practice Mode"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#9AA3B5]">
              <span>Adjust or Auto AI</span>
              <span>•</span>
              <span>Zero Withdrawal Access</span>
              <span>•</span>
              <span>Web &amp; Android</span>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 5: NORTHWIND-INSPIRED MINIMALIST FOOTER */}
      <footer className="relative bg-[#F8F9FB] border-t border-[#E6E9F0] pt-16 sm:pt-24 overflow-hidden">
        <div className="max-w-5xl mx-auto px-5 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8">
            <div className="md:col-span-5 space-y-4">
              <ApexPulseLogo variant="wordmark" size="sm" />
              <p className="text-sm text-[#5C6475] leading-relaxed max-w-xs">
                AI chart intelligence and automated practice scalping for Crypto, Forex, Gold, and Indices.
              </p>
              <div className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-[#5C6475]">
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>All systems normal</span>
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div>
                <h3 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B93A6] mb-3.5">
                  Product
                </h3>
                <ul className="space-y-2.5 text-sm text-[#5C6475]">
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      Markets &amp; Charts
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      AI Copilot
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      NewsIQ
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      Scalping Bot
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B93A6] mb-3.5">
                  Platform
                </h3>
                <ul className="space-y-2.5 text-sm text-[#5C6475]">
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      Practice Mode
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={primaryAction}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      Live Brokers
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={isAuthenticated && onOpenApp ? onOpenApp : onSignIn}
                      className="hover:text-[#0B0D11] transition cursor-pointer"
                    >
                      {isAuthenticated ? "Open App" : "Sign In"}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B93A6] mb-3.5">
                  Legal
                </h3>
                <ul className="space-y-2.5 text-sm text-[#5C6475]">
                  <li>
                    <a
                      href="#risk-notice"
                      onClick={(e) => {
                        e.preventDefault();
                        primaryAction();
                      }}
                      className="hover:text-[#0B0D11] transition"
                    >
                      Risk Notice
                    </a>
                  </li>
                  <li>
                    <a
                      href="#privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        primaryAction();
                      }}
                      className="hover:text-[#0B0D11] transition"
                    >
                      Privacy
                    </a>
                  </li>
                  <li>
                    <a
                      href="#terms"
                      onClick={(e) => {
                        e.preventDefault();
                        primaryAction();
                      }}
                      className="hover:text-[#0B0D11] transition"
                    >
                      Terms
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 sm:mt-14 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-num text-xs text-[#6B7285]">
            <span>© {new Date().getFullYear()} MYK Trading</span>
            <span>support@myktrading.com</span>
          </div>
        </div>

        {/* Oversized Cropped Editorial Wordmark */}
        <div
          aria-hidden="true"
          className="mt-8 sm:mt-10 select-none pointer-events-none w-full flex justify-center overflow-hidden px-2"
        >
          <span
            className="block whitespace-nowrap font-bold tracking-[-0.045em] leading-[0.82] text-[14.2vw] sm:text-[13.5vw] lg:text-[13vw] translate-y-[12%]"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(11, 13, 17, 0.22) 0%, rgba(100, 149, 237, 0.14) 55%, rgba(248, 249, 251, 0) 98%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            MYK Trading
          </span>
        </div>
      </footer>
    </div>
  );
}
