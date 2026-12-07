import { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Monitor,
  Database,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { saFetch } from "./saApi";
import logo from "../assets/logo.png";

export default function SuperAdminLogin({ onAuthenticated }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid admin email address.");
      return;
    }
    if (!password) {
      setError("Please enter your master password.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await saFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || "Authentication failed. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#EEF4FB] relative overflow-x-hidden flex items-center justify-center px-3.5 py-6 sm:p-6 lg:p-8 font-sans selection:bg-[#0B4FBE] selection:text-white">
      {/* Subtle Background Wave Shapes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <path
          d="M0,180 C340,90 620,260 1020,160 C1230,110 1350,60 1440,30 L1440,0 L0,0 Z"
          fill="#E2ECF9"
          opacity="0.7"
        />
        <path
          d="M0,740 C380,640 720,830 1120,700 C1280,645 1370,610 1440,590 L1440,900 L0,900 Z"
          fill="#DCE8F8"
          opacity="0.8"
        />
        <path
          d="M920,900 C1080,790 1260,720 1440,685 L1440,900 Z"
          fill="#C7DCF6"
          opacity="0.65"
        />
      </svg>

      {/* Main Centered Two-Column Card */}
      <div className="relative z-10 w-full max-w-[1040px] rounded-2xl sm:rounded-[26px] border border-slate-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(11,29,66,0.16)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* ============================================================ */}
        {/* LEFT PANEL (~40% -> 5 of 12 cols): Deep Navy Branding & Security */}
        {/* ============================================================ */}
        <section className="lg:col-span-5 bg-[#0A1D42] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Bottom Curved Decorative Navy/Blue Waves */}
          <svg
            aria-hidden="true"
            viewBox="0 0 440 220"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 w-full h-36 sm:h-44"
          >
            <path
              d="M0,125 C120,80 260,165 440,105 L440,220 L0,220 Z"
              fill="#0E295C"
              opacity="0.85"
            />
            <path
              d="M0,165 C150,130 290,195 440,145 L440,220 L0,220 Z"
              fill="#133675"
              opacity="0.7"
            />
          </svg>

          {/* Top Branding Block */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-[#13326B] border border-white/10 flex items-center justify-center p-1.5 shrink-0">
                <img
                  src={logo}
                  alt="DocuMind Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-bold tracking-tight leading-none text-white">
                  Docu<span className="font-semibold text-blue-200">Mind</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1">
                  AI-Powered Academic Assistant
                </p>
              </div>
            </div>

            {/* Saffron - White - Green Thin Accent Line */}
            <div className="mt-3.5 sm:mt-4 flex items-center gap-1" aria-hidden="true">
              <span className="h-[3px] w-7 rounded-full bg-[#FF9933]" />
              <span className="h-[3px] w-7 rounded-full bg-white" />
              <span className="h-[3px] w-7 rounded-full bg-[#138808]" />
            </div>
          </div>

          {/* Center Emblem, Heading & Subtitle */}
          <div className="relative z-10 my-6 sm:my-8 lg:my-9 text-center flex flex-col items-center">
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-[#10295A] border border-blue-400/20 flex items-center justify-center shadow-inner mb-4 sm:mb-5">
              <div className="relative flex items-center justify-center text-[#5CA4FF]">
                <svg
                  viewBox="0 0 64 64"
                  className="h-12 w-12 sm:h-14 sm:w-14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M32 6L12 14v16c0 13.5 8.5 25.2 20 28 11.5-2.8 20-14.5 20-28V14L32 6z" />
                  <rect x="24" y="29" width="16" height="13" rx="2.5" />
                  <path d="M27 29v-4a5 5 0 0 1 10 0v4" />
                  <circle cx="32" cy="35.5" r="1.2" fill="currentColor" />
                </svg>
              </div>
            </div>

            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight leading-tight text-white">
              Super Admin
            </h2>
            <p className="text-lg sm:text-[22px] font-bold tracking-tight leading-snug text-[#58A6FF]">
              Secure Access
            </p>
            <p className="mt-2.5 sm:mt-3 text-xs sm:text-[13px] text-slate-300 max-w-[270px] leading-relaxed">
              Restricted and encrypted access to the DocuMind Command Center.
            </p>
          </div>

          {/* Bottom Three Feature Rows */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[#122D61] border border-blue-400/15 flex items-center justify-center text-[#74B3FF] shrink-0">
                <Monitor className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white leading-tight">
                  Platform Control
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 truncate sm:whitespace-normal">
                  Manage users, AI, content and system
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[#122D61] border border-blue-400/15 flex items-center justify-center text-[#74B3FF] shrink-0">
                <Database className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white leading-tight">
                  Database Access
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 truncate sm:whitespace-normal">
                  View and monitor platform data
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-[#122D61] border border-blue-400/15 flex items-center justify-center text-[#74B3FF] shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white leading-tight">
                  Secure &amp; Audited
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 truncate sm:whitespace-normal">
                  Rate-limiting and activity logs
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* RIGHT PANEL (~60% -> 7 of 12 cols): Clean White Login Form    */}
        {/* ============================================================ */}
        <section className="lg:col-span-7 bg-white p-6 sm:p-10 lg:px-14 lg:py-12 flex flex-col justify-center">
          <div className="w-full max-w-[430px] mx-auto">
            {/* Top Lock Badge & Heading */}
            <div className="text-center flex flex-col items-center">
              <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-[#EBF3FE] border border-[#D4E4FC] flex items-center justify-center text-[#0B4FBE] mb-3.5 sm:mb-4">
                <Lock className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>

              <h1 className="text-xl sm:text-[26px] font-bold tracking-tight text-[#0F172A]">
                Super Admin Login
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-500 mt-1.5">
                Verify your credentials to continue.
              </p>

              {/* Saffron - White - Green Thin Accent Line */}
              <div
                className="mt-3.5 sm:mt-4 flex items-center justify-center gap-1"
                aria-hidden="true"
              >
                <span className="h-[3px] w-7 rounded-full bg-[#FF9933]" />
                <span className="h-[3px] w-7 rounded-full bg-slate-200" />
                <span className="h-[3px] w-7 rounded-full bg-[#138808]" />
              </div>
            </div>

            {/* Error Alert (Shown only on validation or login failure) */}
            {error && (
              <div
                role="alert"
                className="mt-5 sm:mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed break-words">{error}</span>
              </div>
            )}

            {/* Authentication Form (Admin Email + Master Password) */}
            <form onSubmit={handleSubmit} className="mt-6 sm:mt-8 space-y-4 sm:space-y-5" noValidate>
              {/* Field 1: Admin Email */}
              <div>
                <label
                  htmlFor="sa-admin-email"
                  className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-500" />
                  <span>Admin Email</span>
                </label>
                <input
                  id="sa-admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full h-11 sm:h-12 rounded-xl border border-slate-200 bg-white px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4FBE] focus:ring-4 focus:ring-[#0B4FBE]/10 focus:outline-none transition"
                />
              </div>

              {/* Field 2: Master Password */}
              <div>
                <label
                  htmlFor="sa-master-password"
                  className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  <span>Master Password</span>
                </label>
                <div className="relative">
                  <input
                    id="sa-master-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="w-full h-11 sm:h-12 rounded-xl border border-slate-200 bg-white pl-4 pr-11 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4FBE] focus:ring-4 focus:ring-[#0B4FBE]/10 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 sm:h-12 mt-2 rounded-xl bg-[#0B4FBE] hover:bg-[#093FA0] active:bg-[#083587] disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-[#0B4FBE]/20 flex items-center justify-center gap-2.5 transition cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Sign In</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}