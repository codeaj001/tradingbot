import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { ApexPulseLogo } from "./ApexPulseLogo";
import { apiFetch, setStoredToken, type PaperAccount, type UserProfile } from "../lib/api";

interface AuthScreenProps {
  initialMode?: "login" | "register";
  onBack: () => void;
  onModeChange?: (mode: "login" | "register") => void;
  onSuccess: (user: UserProfile, account: PaperAccount) => void;
}

type AuthMode = "login" | "register" | "forgot" | "reset";

export function AuthScreen({
  initialMode = "login",
  onBack,
  onModeChange,
  onSuccess,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset_token")) return "reset";
    return initialMode;
  });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(window.location.search).get("reset_token") || ""
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyTok = params.get("verify_token");
    if (verifyTok) {
      apiFetch<{ ok: boolean; message: string }>("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token: verifyTok }),
      })
        .then((res) => {
          setInfo(res.message || "Email verified! You can sign in now.");
          window.history.replaceState(null, "", "/login");
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : "Verification link expired.");
        });
    }
  }, []);

  useEffect(() => {
    if (mode === "login" || mode === "register") {
      setMode(initialMode);
    }
    setError(null);
  }, [initialMode]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setInfo(null);
    if (nextMode === "login" || nextMode === "register") {
      onModeChange?.(nextMode);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await apiFetch<{ ok: boolean; message: string; devResetToken?: string }>(
          "/api/auth/forgot-password",
          {
            method: "POST",
            body: JSON.stringify({ email }),
          }
        );
        setInfo(res.message);
        if (res.devResetToken) {
          setResetToken(res.devResetToken);
        }
        setMode("reset");
        return;
      }

      if (mode === "reset") {
        const res = await apiFetch<{ ok: boolean; message: string }>("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, newPassword: password }),
        });
        setPassword("");
        setResetToken("");
        setMode("login");
        setInfo(res.message || "Password updated. Sign in with your new password.");
        window.history.replaceState(null, "", "/login");
        return;
      }

      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = mode === "register" ? { name, email, password } : { email, password };
      const res = await apiFetch<{
        token: string;
        user: UserProfile;
        account: PaperAccount;
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setStoredToken(res.token);
      onSuccess(res.user, res.account);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleInstantPractice = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const suffix = Math.random().toString(36).slice(2, 8);
      const res = await apiFetch<{
        token: string;
        user: UserProfile;
        account: PaperAccount;
      }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Practice Trader",
          email: `trader_${suffix}@practice.myk`,
          password: `myk_${suffix}_demo`,
        }),
      });
      setStoredToken(res.token);
      onSuccess(res.user, res.account);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest practice");
    } finally {
      setDemoLoading(false);
    }
  };

  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";

  return (
    <div className="min-h-[100dvh] bg-[#F4F6FB] text-[#0B0D11] flex flex-col items-center justify-center px-4 py-8 sm:p-6 relative">
      {/* Minimal Pill Return Link */}
      <button
        type="button"
        onClick={onBack}
        className="absolute top-5 left-5 sm:top-7 sm:left-7 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-[#E6E9F0] text-xs font-semibold text-[#5C6475] hover:text-[#0B0D11] hover:border-[#6495ED] transition cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Home
      </button>

      {/* Elevated Frosted Outer Shell + Crisp White Card */}
      <div className="w-full max-w-[420px] rounded-[34px] bg-white/75 backdrop-blur-md p-2 border border-white shadow-[0_24px_70px_-26px_rgba(11,13,17,0.14)]">
        <div className="bg-white border border-[#ECEFF6] rounded-[28px] px-6 py-8 sm:px-8 sm:py-10">
          {/* Mascot & Brand Mark */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Return to landing page"
              className="w-16 h-16 rounded-full bg-[#F4F6FB] border border-[#E6E9F0] overflow-hidden flex items-center justify-center hover:scale-105 transition cursor-pointer"
            >
              <img
                src="/mascot-bull-hero.png"
                alt="MYK Trading"
                width={64}
                height={64}
                className="w-14 h-14 object-contain translate-y-1"
              />
            </button>
            <ApexPulseLogo variant="wordmark" size="sm" />
          </div>

          <div className="text-center mt-5">
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-[-0.035em] hero-ink-gradient">
              {isLogin
                ? "Welcome back"
                : isRegister
                ? "Create account"
                : isForgot
                ? "Reset password"
                : "Set new password"}
            </h1>
            <p className="mt-1.5 text-xs sm:text-[13px] text-[#5C6475]">
              {isLogin ? (
                <>
                  First time here?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-bold text-[#0B0D11] hover:text-[#4A7CE0] transition cursor-pointer"
                  >
                    Sign up free
                  </button>
                </>
              ) : isRegister ? (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-bold text-[#0B0D11] hover:text-[#4A7CE0] transition cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  Remembered your password?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-bold text-[#0B0D11] hover:text-[#4A7CE0] transition cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </>
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            {isRegister && (
              <input
                aria-label="Full name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full h-11 sm:h-12 px-4 text-sm bg-[#F8F9FB] focus:bg-white border border-[#E2E6EF] rounded-2xl text-[#0B0D11] placeholder:text-[#8E96A8] focus:outline-none focus:border-[#6495ED] transition"
              />
            )}

            {!isReset && (
              <input
                aria-label="Email address"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 sm:h-12 px-4 text-sm bg-[#F8F9FB] focus:bg-white border border-[#E2E6EF] rounded-2xl text-[#0B0D11] placeholder:text-[#8E96A8] focus:outline-none focus:border-[#6495ED] transition"
              />
            )}

            {isReset && (
              <input
                aria-label="Reset code"
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset code from your email"
                className="w-full h-11 sm:h-12 px-4 font-mono-num text-xs bg-[#F8F9FB] focus:bg-white border border-[#E2E6EF] rounded-2xl text-[#0B0D11] placeholder:text-[#8E96A8] focus:outline-none focus:border-[#6495ED] transition"
              />
            )}

            {!isForgot && (
              <div className="relative">
                <input
                  aria-label={isReset ? "New password" : "Password"}
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isReset ? "New password (6+ characters)" : "Password (6+ characters)"}
                  className="w-full h-11 sm:h-12 pl-4 pr-11 text-sm bg-[#F8F9FB] focus:bg-white border border-[#E2E6EF] rounded-2xl text-[#0B0D11] placeholder:text-[#8E96A8] focus:outline-none focus:border-[#6495ED] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#8E96A8] hover:text-[#0B0D11] transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {isLogin && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-[11px] font-semibold text-[#5C6475] hover:text-[#4A7CE0] transition cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {info && (
              <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{info}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 text-center"
              >
                {error}
              </div>
            )}

            {/* Signature Split-Pill Primary CTA */}
            <button
              type="submit"
              disabled={loading || demoLoading}
              className="group w-full h-12 pl-2 pr-5 rounded-full bg-[#0B0D11] hover:bg-[#191E2A] text-white text-sm font-semibold flex items-center justify-between transition duration-200 disabled:opacity-60 cursor-pointer mt-2 shadow-[0_12px_28px_-12px_rgba(11,13,17,0.45)]"
            >
              <span className="w-8 h-8 rounded-full bg-[#6495ED] group-hover:bg-[#4A7CE0] text-white flex items-center justify-center transition">
                <ArrowRight className="w-4 h-4" />
              </span>
              <span>
                {loading
                  ? "Please wait..."
                  : isLogin
                  ? "Sign in"
                  : isRegister
                  ? "Start practice ($10,000)"
                  : isForgot
                  ? "Send reset code"
                  : "Update password"}
              </span>
              <span className="w-8" aria-hidden="true" />
            </button>
          </form>

          {(isLogin || isRegister) && (
            <>
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#ECEFF5]" />
                <span className="text-[10px] font-bold tracking-wider text-[#8E96A8]">OR</span>
                <div className="h-px flex-1 bg-[#ECEFF5]" />
              </div>

              <button
                type="button"
                disabled={loading || demoLoading}
                onClick={handleInstantPractice}
                className="w-full h-11 rounded-full bg-[#F8F9FB] hover:bg-[#EEF3FD] border border-[#E2E6EF] hover:border-[#6495ED] text-[#0B0D11] text-xs sm:text-sm font-semibold transition duration-200 disabled:opacity-60 cursor-pointer"
              >
                {demoLoading ? "Launching practice..." : "Try instant guest practice"}
              </button>
            </>
          )}

          <p className="mt-6 text-center text-[11px] leading-relaxed text-[#7E8699]">
            Starts in $10,000 Practice Mode · Zero withdrawal access.
          </p>
        </div>
      </div>
    </div>
  );
}
