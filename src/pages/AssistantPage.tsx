import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, Send, Sparkles, Trash2 } from "lucide-react";
import { apiFetch, type MarketQuote } from "../lib/api";
import { formatPrice, formatRelativeTime } from "../lib/format";
import { ChatMarkdown } from "../components/ChatMarkdown";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  symbol: string | null;
  content: string;
  created_at: string;
  aiPowered?: boolean;
}

interface AssistantPageProps {
  quotes: MarketQuote[];
}

const PROMPTS = [
  "What is Gold doing right now?",
  "Key levels & risk plan for BTC/USD",
  "Is EUR/USD trending or ranging?",
  "Any high-impact news affecting this market?",
];

export function AssistantPage({ quotes }: AssistantPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [focusSymbol, setFocusSymbol] = useState("XAU/USD");
  const [aiConnected, setAiConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const selectedQuote = quotes.find((q) => q.symbol === focusSymbol) || quotes[0] || null;

  useEffect(() => {
    apiFetch<{ messages: ChatMessage[]; aiConnected?: boolean }>("/api/assistant/messages")
      .then((res) => {
        setMessages(res.messages);
        if (typeof res.aiConnected === "boolean") setAiConnected(res.aiConnected);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput("");

    const tempId = `temp-${Date.now()}`;
    const optimisticUser: ChatMessage = {
      id: tempId,
      role: "user",
      symbol: focusSymbol,
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await apiFetch<{
        aiPowered?: boolean;
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
      }>("/api/assistant/ask", {
        method: "POST",
        body: JSON.stringify({ question: trimmed, symbol: focusSymbol }),
      });
      if (typeof res.aiPowered === "boolean") setAiConnected(res.aiPowered);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.userMessage,
        { ...res.assistantMessage, aiPowered: res.aiPowered },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          symbol: focusSymbol,
          content: err instanceof Error ? err.message : "Could not reach AI Assistant. Please try again.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (messages.length === 0 || sending) return;
    await apiFetch("/api/assistant/messages", { method: "DELETE" }).catch(() => {});
    setMessages([]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // ignore clipboard permission errors
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="bg-white border border-[#E6E9F0] rounded-[26px] shadow-[0_14px_40px_-24px_rgba(11,13,17,0.10)] flex flex-col h-[calc(100dvh-160px)] lg:h-[calc(100dvh-116px)] min-h-[460px] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[#F1F3F8] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#F4F6FB] border border-[#E6E9F0] flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/icon-3d-copilot.jpg"
              alt="AI Assistant"
              width={36}
              height={36}
              className="w-9 h-9 object-cover scale-110"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-[#0B0D11] leading-tight">
                AI Assistant
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  aiConnected
                    ? "bg-[#EEF3FD] text-[#4A7CE0]"
                    : "bg-[#F4F6FB] text-[#5C6475]"
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {aiConnected ? "Gemini AI" : "Quant"}
              </span>
            </div>
            <p className="text-[11px] text-[#5C6475] truncate">
              Live market structure, levels &amp; NewsIQ context
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedQuote && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6FB] border border-[#E6E9F0] text-xs">
              <span className="font-mono-num font-bold text-[#0B0D11]">
                {formatPrice(selectedQuote.price, selectedQuote.decimals)}
              </span>
              <span
                className={`font-mono-num text-[11px] font-bold ${
                  selectedQuote.changePct24h >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {selectedQuote.changePct24h >= 0 ? "+" : ""}
                {selectedQuote.changePct24h.toFixed(2)}%
              </span>
            </div>
          )}

          <select
            aria-label="Context market"
            value={focusSymbol}
            onChange={(e) => setFocusSymbol(e.target.value)}
            className="px-3 py-1.5 rounded-full bg-[#F4F6FB] border border-[#E6E9F0] text-xs font-bold text-[#0B0D11] focus:outline-none focus:border-[#6495ED] cursor-pointer"
          >
            {quotes.map((q) => (
              <option key={q.symbol} value={q.symbol}>
                {q.symbol}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear chat history"
              title="Clear conversation"
              className="p-2 rounded-full bg-[#F4F6FB] hover:bg-red-50 text-[#5C6475] hover:text-red-600 border border-[#E6E9F0] transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Feed */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-[#F4F6FB]/45">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-white border border-[#E6E9F0] shadow-xs flex items-center justify-center overflow-hidden">
              <img
                src="/mascot-bull-hero.png"
                alt="MYK Assistant"
                width={64}
                height={64}
                className="w-14 h-14 object-contain translate-y-1"
              />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#0B0D11]">Ask about any market</p>
              <p className="text-xs text-[#5C6475] mt-0.5">
                Structured bias, exact Support/Resistance levels, and NewsIQ risk checks.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendQuestion(p)}
                  className="px-3.5 py-2 rounded-full bg-white border border-[#E6E9F0] hover:border-[#6495ED] hover:bg-[#EEF3FD]/40 text-xs font-semibold text-[#0B0D11] transition cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[76%] rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                      isUser
                        ? "bg-[#0B0D11] text-white"
                        : "bg-white border border-[#E6E9F0] text-[#0B0D11] shadow-[0_6px_22px_-16px_rgba(11,13,17,0.18)]"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between gap-3 mb-2 pb-1.5 border-b border-[#F1F3F8]">
                        <div className="flex items-center gap-1.5">
                          {m.symbol && (
                            <span className="px-2 py-0.5 rounded-full bg-[#F4F6FB] text-[10px] font-bold text-[#0B0D11]">
                              {m.symbol}
                            </span>
                          )}
                          <span className="text-[10px] font-semibold text-[#7D869A]">
                            {m.aiPowered ? "Gemini AI" : "MYK Desk"} • {formatRelativeTime(m.created_at)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(m.id, m.content)}
                          aria-label="Copy response"
                          className="text-[#8E96A8] hover:text-[#0B0D11] transition cursor-pointer"
                        >
                          {copiedId === m.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    <ChatMarkdown content={m.content} inverted={isUser} />
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white border border-[#E6E9F0] px-4 py-3 text-xs font-semibold text-[#5C6475] shadow-2xs">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6495ED] animate-bounce" />
                  </span>
                  Analyzing {focusSymbol} chart &amp; NewsIQ...
                </div>
              </div>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      {/* Follow-up Quick Chips + Composer */}
      <div className="border-t border-[#E6E9F0] bg-white">
        {messages.length > 0 && (
          <div className="px-3 sm:px-4 pt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={sending}
                onClick={() => sendQuestion(p)}
                className="px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EEF3FD] text-[#5C6475] hover:text-[#4A7CE0] border border-[#E6E9F0] text-[11px] font-semibold shrink-0 transition cursor-pointer disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-3 sm:p-4 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${focusSymbol}, levels, or upcoming news...`}
            className="flex-1 h-11 px-4 text-sm bg-[#F4F6FB] border border-[#E6E9F0] rounded-full focus:outline-none focus:border-[#6495ED] focus:bg-white transition"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="h-11 pl-2 pr-4 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-xs font-bold inline-flex items-center gap-2 transition disabled:opacity-50 cursor-pointer shrink-0"
          >
            <span className="w-7 h-7 rounded-full bg-[#6495ED] text-white flex items-center justify-center">
              <Send className="w-3.5 h-3.5" />
            </span>
            {sending ? "..." : "Ask"}
          </button>
        </form>
      </div>
    </div>
  );
}
