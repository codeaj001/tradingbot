import { useEffect, useState } from "react";
import { Bell, CheckCheck, Zap, Newspaper, TrendingUp, ShieldAlert } from "lucide-react";
import { apiFetch, type AlertItem } from "../lib/api";
import { formatRelativeTime } from "../lib/format";

interface NotificationBellProps {
  unreadCount: number;
  onReadAll: () => void;
}

export function NotificationBell({ unreadCount, onReadAll }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    apiFetch<{ alerts: AlertItem[] }>("/api/alerts")
      .then((res) => setAlerts(res.alerts))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  const markAllRead = async () => {
    await apiFetch("/api/alerts/read-all", { method: "POST" }).catch(() => {});
    setAlerts((prev) => prev.map((a) => ({ ...a, is_read: 1 })));
    onReadAll();
  };

  const iconFor = (cat: AlertItem["category"]) => {
    if (cat === "pulse") return <Zap className="w-4 h-4 text-[#4A7CE0]" />;
    if (cat === "news") return <Newspaper className="w-4 h-4 text-amber-600" />;
    if (cat === "risk") return <ShieldAlert className="w-4 h-4 text-red-600" />;
    return <TrendingUp className="w-4 h-4 text-emerald-600" />;
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open alerts"
        className="relative w-9 h-9 rounded-xl bg-white border border-[#E4E7EE] hover:border-[#6495ED] flex items-center justify-center text-[#0B0D11] transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6495ED] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 z-40 bg-white border border-[#E4E7EE] rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#F0F2F7] flex items-center justify-between">
              <span className="text-sm font-bold text-[#0B0D11]">Alerts &amp; Activity</span>
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A7CE0] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#F0F2F7]">
              {loading ? (
                <div className="p-6 text-center text-xs text-[#555D70]">Loading alerts...</div>
              ) : alerts.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#555D70]">
                  No alerts yet. Pulse Signals, NewsIQ, and closed trades appear here.
                </div>
              ) : (
                alerts.map((a) => (
                  <div
                    key={a.id}
                    className={`p-3.5 flex items-start gap-3 ${a.is_read ? "bg-white" : "bg-[#EEF3FD]/45"}`}
                  >
                    <div className="mt-0.5 shrink-0">{iconFor(a.category)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0B0D11] truncate">{a.title}</p>
                        <span className="text-[10px] text-[#555D70] shrink-0">
                          {formatRelativeTime(a.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#555D70] mt-0.5 leading-relaxed">{a.body}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
