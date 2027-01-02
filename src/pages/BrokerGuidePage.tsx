import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { ConnectProvider } from "../components/BrokerConnectModal";

interface GuideStep {
  title: string;
  body: string;
  tip?: string;
  link?: { label: string; href: string };
  allowList?: string[];
  blockList?: string[];
}

interface BrokerGuideContent {
  id: ConnectProvider;
  name: string;
  shortName: string;
  markets: string;
  eta: string;
  portalLive: { label: string; href: string };
  portalDemo: { label: string; href: string };
  summary: string;
  steps: GuideStep[];
}

export const BROKER_GUIDES: Record<ConnectProvider, BrokerGuideContent> = {
  binance: {
    id: "binance",
    name: "Binance (Trade-Only API)",
    shortName: "Binance",
    markets: "Crypto • Spot",
    eta: "~3 min",
    portalLive: { label: "Binance API Management", href: "https://www.binance.com/en/my/settings/api-management" },
    portalDemo: { label: "Binance Spot Testnet", href: "https://testnet.binance.vision/" },
    summary:
      "Create a trade-only Binance API key from registration to live connection. Withdrawals and transfers stay disabled.",
    steps: [
      {
        title: "Create & verify your Binance account",
        body: "Register on binance.com with your email and password, enable 2FA (Google Authenticator or Passkey), and complete Identity Verification (KYC). Want to test risk-free first? Use Binance Spot Testnet instead.",
        link: { label: "Open Binance Registration", href: "https://accounts.binance.com/en/register" },
      },
      {
        title: "Open API Management",
        body: "Log in to Binance, click your Profile icon in the top-right corner, select Account → API Management, then click Create API.",
        link: { label: "Go to API Management", href: "https://www.binance.com/en/my/settings/api-management" },
      },
      {
        title: "Choose System-Generated API Key",
        body: "Select 'System generated', give it a clear label such as 'MYK Trading', and complete the email + 2FA security verification prompt.",
      },
      {
        title: "Set trade-only permissions (Critical)",
        body: "Click Edit restrictions on your new key and configure only the safe checkboxes below, then click Save.",
        allowList: ["Enable Reading", "Enable Spot & Margin Trading"],
        blockList: [
          "Enable Withdrawals (must stay OFF)",
          "Enable Internal Transfer (must stay OFF)",
          "Permits Universal Transfer (must stay OFF)",
        ],
        tip: "MYK Trading automatically rejects any key that has withdrawal or transfer permissions enabled.",
      },
      {
        title: "Copy your API Key and Secret Key",
        body: "Copy both the API Key and the Secret Key immediately — Binance hides the Secret Key once you leave or refresh the page.",
      },
      {
        title: "Connect in MYK Trading & switch to Live Brokers",
        body: "Return to MYK Settings → Connect Binance, choose Testnet or Live Account, paste your API Key & Secret, and click Verify & Encrypt Key. Finally, switch Execution Mode at the top of Settings to Live Brokers.",
      },
    ],
  },
  bybit: {
    id: "bybit",
    name: "Bybit V5 (Trade-Only API)",
    shortName: "Bybit",
    markets: "Crypto • USDT Perpetual & Spot",
    eta: "~3 min",
    portalLive: { label: "Bybit API Management", href: "https://www.bybit.com/app/user/api-management" },
    portalDemo: { label: "Bybit Testnet Portal", href: "https://testnet.bybit.com/app/user/api-management" },
    summary:
      "Go from a brand-new Bybit account to verified V5 trade-only execution with zero withdrawal access.",
    steps: [
      {
        title: "Register & secure your Bybit account",
        body: "Create an account on bybit.com, complete Standard Identity Verification (KYC), and enable Google Authenticator 2FA under Account & Security. For paper-live testing, sign in on testnet.bybit.com.",
        link: { label: "Open Bybit Sign Up", href: "https://www.bybit.com/en/register" },
      },
      {
        title: "Fund your Unified Trading Account",
        body: "Transfer USDT from your Funding Account to your Unified Trading Account (UTA) so Bybit has available margin for USDT Perpetual or Spot orders.",
      },
      {
        title: "Navigate to API Management",
        body: "Hover over your Profile icon (top-right) → click API → click Create New Key → choose System-generated API Keys.",
        link: { label: "Go to Bybit API", href: "https://www.bybit.com/app/user/api-management" },
      },
      {
        title: "Configure Read-Write trade-only permissions",
        body: "Select 'API Transaction', enter a name like 'MYK Trading', choose 'Read-Write', and enable ONLY trading permissions.",
        allowList: [
          "Unified Trading → Contract (Orders & Positions)",
          "Unified Trading → Spot (Trade) — if trading Spot",
        ],
        blockList: [
          "Assets / Wallet → Account Transfer (must stay OFF)",
          "Assets / Wallet → Withdraw (must stay OFF)",
          "Subaccount Transfer (must stay OFF)",
        ],
        tip: "Leave IP restriction as 'No IP restriction' unless you route through a static IP, since Cloudflare Workers run on global edge IPs.",
      },
      {
        title: "Copy your API Key and API Secret",
        body: "Submit the 2FA code. When the popup appears, copy both the API Key and API Secret right away before closing the dialog.",
      },
      {
        title: "Paste into MYK Trading & enable Live Brokers",
        body: "Go back to Settings → Connect Bybit, pick Testnet or Live, choose USDT Perpetual or Spot Market, paste both keys, and click Verify & Encrypt Key. Switch Execution Mode to Live Brokers to start executing.",
      },
    ],
  },
  mt5: {
    id: "mt5",
    name: "MetaTrader 5 / MetaApi",
    shortName: "MetaTrader 5",
    markets: "Forex • Gold • Indices • Crypto",
    eta: "~5 min",
    portalLive: { label: "MetaApi Cloud Dashboard", href: "https://app.metaapi.cloud/" },
    portalDemo: { label: "MetaApi API Tokens", href: "https://app.metaapi.cloud/token" },
    summary:
      "Link any MetaTrader 5 broker (Exness, IC Markets, XM, Deriv, Pepperstone, etc.) so bot and manual trades open directly inside your MetaTrader 5 app.",
    steps: [
      {
        title: "Create an MT5 account with your broker",
        body: "Sign up with your preferred MetaTrader 5 broker and open an MT5 Demo or Live trading account. Write down 3 details from your broker dashboard: your MT5 Login number, Trading Password (not Investor password), and MT5 Server name.",
        tip: "Always test with an MT5 Demo account first so you can watch trades open in your MetaTrader 5 mobile app risk-free.",
      },
      {
        title: "Register on MetaApi Cloud",
        body: "Create a free account on app.metaapi.cloud. MetaApi securely bridges MYK Trading to your MetaTrader 5 terminal without exposing withdrawal access.",
        link: { label: "Open MetaApi Cloud", href: "https://app.metaapi.cloud/" },
      },
      {
        title: "Connect your MT5 account inside MetaApi",
        body: "In MetaApi, click New Account → Connect existing account → select MT5. Enter your MT5 Login, Trading Password, and Broker Server name, then click Create Account and wait ~30 seconds until status shows Deployed & Connected.",
      },
      {
        title: "Copy your MetaApi Account ID & Region",
        body: "Open the connected account in MetaApi and copy its Account ID (a UUID like 4f2a9c1b-...). Also note the Region shown on that account (for example: New York, London, or Singapore).",
      },
      {
        title: "Generate a MetaApi Auth Token",
        body: "In MetaApi, go to API Access → Generate new token, copy the long auth token, and keep it ready.",
        link: { label: "Open MetaApi Tokens", href: "https://app.metaapi.cloud/token" },
      },
      {
        title: "Check your broker's Symbol Suffix (Optional)",
        body: "Open your MetaTrader 5 app → Market Watch and check how Gold or EURUSD is spelled. If it says XAUUSDm, enter 'm' as the Symbol Suffix; if XAUUSD.r, enter '.r'. If it says plain XAUUSD, leave Symbol Suffix blank.",
      },
      {
        title: "Connect in MYK Trading & watch trades live in MT5",
        body: "Return to Settings → Connect MetaTrader 5, paste your Auth Token, Account ID, Region, and optional Symbol Suffix, then verify. Switch Execution Mode to Live Brokers — every trade opened by MYK or the Scalping Bot will now appear live in your MetaTrader 5 app labeled 'MYK Trading'.",
      },
    ],
  },
  oanda: {
    id: "oanda",
    name: "OANDA v20 Trade API",
    shortName: "OANDA",
    markets: "Forex • Gold • Indices",
    eta: "~3 min",
    portalLive: { label: "OANDA Live Hub", href: "https://hub.oanda.com/" },
    portalDemo: { label: "OANDA Practice Hub", href: "https://hub.oanda.com/" },
    summary:
      "Generate a trade-only OANDA v20 Personal Access Token for Forex, Gold (XAU/USD), and Indices with native SL/TP.",
    steps: [
      {
        title: "Create an OANDA Trading or Practice account",
        body: "Register at oanda.com and set up either an fxTrade Practice (Demo) account or a verified Live trading account.",
        link: { label: "Open OANDA Portal", href: "https://www.oanda.com/" },
      },
      {
        title: "Find your v20 Account ID",
        body: "Log in to the OANDA Hub and locate your Primary v20 Account ID — it looks like 101-001-1234567-001 (Demo) or 001-001-1234567-001 (Live).",
        link: { label: "Open OANDA Hub", href: "https://hub.oanda.com/" },
      },
      {
        title: "Generate a Personal Access Token",
        body: "In OANDA Hub, open My Account → Manage API Access → click Generate to create a new Personal Access Token. Copy it immediately (OANDA displays it only once).",
        tip: "OANDA API tokens can only read account data and execute trades — fund withdrawals are never permitted via the v20 API.",
      },
      {
        title: "Connect in MYK Trading & enable Live Brokers",
        body: "Return to MYK Settings → Connect OANDA, pick Demo (Practice) or Live Account to match your token, paste the Access Token and Account ID, and click Verify & Encrypt Key. Switch Execution Mode to Live Brokers.",
      },
    ],
  },
};

const PROVIDER_ORDER: ConnectProvider[] = ["binance", "bybit", "mt5", "oanda"];

interface BrokerGuidePageProps {
  provider: ConnectProvider;
  isAuthenticated: boolean;
  onSelectProvider: (provider: ConnectProvider) => void;
  onBackToSettings: (autoOpenProvider?: ConnectProvider) => void;
}

export function BrokerGuidePage({
  provider,
  isAuthenticated,
  onSelectProvider,
  onBackToSettings,
}: BrokerGuidePageProps) {
  const guide = BROKER_GUIDES[provider] || BROKER_GUIDES.binance;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Top Back + Provider Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onBackToSettings()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E6E9F0] text-xs font-bold text-[#0B0D11] hover:border-[#6495ED] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {isAuthenticated ? "Back to Settings" : "Back to Sign In"}
        </button>

        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-full border border-[#E6E9F0]">
          {PROVIDER_ORDER.map((id) => {
            const item = BROKER_GUIDES[id];
            const active = id === guide.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectProvider(id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#0B0D11] text-white"
                    : "text-[#5C6475] hover:text-[#0B0D11] hover:bg-[#F4F6FB]"
                }`}
              >
                {item.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Header Summary Card */}
      <div className="bg-white border border-[#E6E9F0]/90 rounded-[24px] p-5 sm:p-6 shadow-[0_12px_36px_-22px_rgba(11,13,17,0.09)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3FD] text-[#4A7CE0] text-[11px] font-bold">
                Step-by-Step Setup Guide
              </span>
              <span className="text-[11px] font-semibold text-[#5C6475]">{guide.eta}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B0D11] mt-2">
              How to Connect {guide.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C6475] mt-1 leading-relaxed">{guide.summary}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Non-Custodial • Withdrawals Blocked
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F4F6FB] text-[#5C6475] text-[11px] font-semibold">
            {guide.markets}
          </span>
          <a
            href={guide.portalLive.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#0B0D11] hover:text-[#4A7CE0] text-[11px] font-bold transition"
          >
            {guide.portalLive.label}
            <ExternalLink className="w-3 h-3" />
          </a>
          {guide.portalDemo.href !== guide.portalLive.href && (
            <a
              href={guide.portalDemo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#5C6475] hover:text-[#4A7CE0] text-[11px] font-bold transition"
            >
              {guide.portalDemo.label}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Numbered Steps */}
      <div className="space-y-3">
        {guide.steps.map((step, idx) => (
          <div
            key={step.title}
            className="bg-white border border-[#E6E9F0]/90 rounded-[22px] p-4 sm:p-5 shadow-[0_8px_28px_-22px_rgba(11,13,17,0.1)]"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-7 h-7 rounded-full bg-[#0B0D11] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                <h2 className="text-sm sm:text-base font-extrabold text-[#0B0D11]">
                  {step.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#5C6475] leading-relaxed">{step.body}</p>

                {step.link && (
                  <div>
                    <a
                      href={step.link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#4A7CE0] hover:text-[#0B0D11] transition"
                    >
                      {step.link.label}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {(step.allowList || step.blockList) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {step.allowList && (
                      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3 space-y-1.5">
                        <div className="text-[11px] font-extrabold text-emerald-800 uppercase tracking-wider">
                          Enable (Required)
                        </div>
                        {step.allowList.map((item) => (
                          <div
                            key={item}
                            className="flex items-start gap-1.5 text-xs font-semibold text-emerald-900"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {step.blockList && (
                      <div className="rounded-2xl bg-red-50/70 border border-red-200/80 p-3 space-y-1.5">
                        <div className="text-[11px] font-extrabold text-red-800 uppercase tracking-wider">
                          Keep Disabled
                        </div>
                        {step.blockList.map((item) => (
                          <div
                            key={item}
                            className="flex items-start gap-1.5 text-xs font-semibold text-red-900"
                          >
                            <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {step.tip && (
                  <div className="px-3 py-2 rounded-xl bg-[#EEF3FD] border border-[#6495ED]/25 text-[11px] font-semibold text-[#0B0D11]">
                    Tip: {step.tip}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Action CTA */}
      <div className="bg-[#0B0D11] text-white rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-extrabold">Have your {guide.shortName} credentials ready?</div>
          <p className="text-xs text-[#9AA3B5] mt-0.5">
            Keys are encrypted per user with AES-256-GCM before storage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onBackToSettings(guide.id)}
          className="px-5 py-2.5 rounded-full bg-[#6495ED] hover:bg-[#4A7CE0] text-white text-xs font-bold transition cursor-pointer shrink-0"
        >
          {isAuthenticated ? `Connect ${guide.shortName} Now` : "Sign In to Connect"}
        </button>
      </div>
    </div>
  );
}
