import { useState, useMemo } from "react";
import {
  Users,
  Building2,
  Database,
  Activity,
  ShieldAlert,
  GraduationCap,
  BookOpen,
  RefreshCw,
  ArrowUpRight,
  AlertTriangle,
  Copy,
  Check,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
} from "lucide-react";
import { QUICK_ACTIONS } from "./navigation";

function formatBytes(bytes) {
  if (bytes == null) return "N/A";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(sec) {
  if (!sec && sec !== 0) return "N/A";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}

function formatRelativeTime(iso) {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

const ROLE_STYLES = {
  super_admin: {
    label: "Super Admin",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    bar: "from-amber-500 to-orange-500",
  },
  admin: {
    label: "College Admin",
    badge: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
    bar: "from-indigo-500 to-violet-500",
  },
  trainer: {
    label: "Trainer / Faculty",
    badge: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    bar: "from-cyan-500 to-blue-500",
  },
  learner: {
    label: "Student / Learner",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    bar: "from-emerald-500 to-teal-500",
  },
};

export default function CommandCenterView({
  data,
  loading,
  error,
  onRefresh,
  onNavigateModule,
  dark = true,
}) {
  const [confirmAction, setConfirmAction] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState("");
  const [eventFilter, setEventFilter] = useState("all"); // "all" | "alerts"
  const [collegeSearch, setCollegeSearch] = useState("");

  const kpis = data?.kpis || {};
  const health = data?.health || {};

  // Map college_id -> college_name for human-readable display across tables
  const collegeMap = useMemo(() => {
    const map = {};
    (data?.colleges || []).forEach((c) => {
      map[c.college_id] = c.college_name;
    });
    return map;
  }, [data?.colleges]);

  const filteredColleges = useMemo(() => {
    const list = data?.colleges || [];
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        (c.college_name || "").toLowerCase().includes(q) ||
        String(c.college_code || "").toLowerCase().includes(q) ||
        String(c.college_id).includes(q)
    );
  }, [data?.colleges, collegeSearch]);

  const filteredEvents = useMemo(() => {
    const list = data?.recent_events || [];
    if (eventFilter === "alerts") {
      return list.filter((ev) => ev.status !== "success");
    }
    return list;
  }, [data?.recent_events, eventFilter]);

  const handleCopyEmail = (email) => {
    if (!email) return;
    navigator.clipboard?.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(""), 1800);
  };

  if (loading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div
          className={`h-20 rounded-2xl border ${
            dark ? "bg-[#0E1426] border-slate-800" : "bg-white border-slate-200"
          }`}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`h-32 rounded-2xl border ${
                dark ? "bg-[#0E1426] border-slate-800" : "bg-white border-slate-200"
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-sm text-rose-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
          <span>Failed to load live platform telemetry: {error}</span>
        </div>
        <button
          onClick={onRefresh}
          className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium transition"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  const cardClass = dark
    ? "bg-[#0E1426]/95 border-slate-800/90 text-slate-100 shadow-lg shadow-black/20"
    : "bg-white border-slate-200/90 text-slate-900 shadow-sm";
  const subCardClass = dark
    ? "bg-[#080C18]/80 border-slate-800/80"
    : "bg-slate-50/90 border-slate-200/80";
  const mutedText = dark ? "text-slate-400" : "text-slate-500";
  const dividerClass = dark ? "divide-slate-800/70" : "divide-slate-200/80";

  const activeUserPct =
    kpis.total_users > 0 ? Math.round(((kpis.active_users ?? 0) / kpis.total_users) * 100) : 100;

  const statCards = [
    {
      label: "Total Registered Users",
      value: kpis.total_users ?? 0,
      sub: `${kpis.active_users ?? 0} active (${activeUserPct}%) · +${kpis.new_users_7d ?? 0} this week`,
      icon: Users,
      accent: "text-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-500/20",
      targetModule: "users",
      cta: "Open Directory",
    },
    {
      label: "Tenant Colleges",
      value: kpis.total_colleges ?? 0,
      sub: `${kpis.active_colleges ?? 0} active institutions provisioned`,
      icon: Building2,
      accent: "text-blue-400 bg-blue-500/10 ring-1 ring-blue-500/20",
      targetModule: "admins",
      cta: "Manage Colleges",
    },
    {
      label: "Students & Trainers",
      value: `${kpis.total_students ?? 0} / ${kpis.total_trainers ?? 0}`,
      sub: `${kpis.total_courses ?? 0} courses · ${kpis.total_subjects ?? 0} subjects`,
      icon: GraduationCap,
      accent: "text-purple-400 bg-purple-500/10 ring-1 ring-purple-500/20",
      targetModule: "users",
      cta: "View Roster",
    },
    {
      label: "Neon PostgreSQL Storage",
      value: formatBytes(kpis.db_size_bytes),
      sub: `Pooler latency ${health.database_latency_ms ?? 0} ms · Always-On`,
      icon: Database,
      accent: "text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/20",
      targetModule: null,
      cta: null,
    },
    {
      label: "Active Admin Sessions",
      value: kpis.active_admin_sessions ?? 0,
      sub: "HTTP-only + CSRF + MFA protected",
      icon: Activity,
      accent: "text-sky-400 bg-sky-500/10 ring-1 ring-sky-500/20",
      targetModule: "security",
      cta: "Session Logs",
    },
    {
      label: "Security Alerts (24h)",
      value: kpis.security_alerts_24h ?? 0,
      sub:
        (kpis.security_alerts_24h ?? 0) > 0
          ? "Review failed or denied auth attempts"
          : "All clear · Zero unauthorized attempts",
      icon: ShieldAlert,
      accent:
        (kpis.security_alerts_24h ?? 0) > 0
          ? "text-rose-400 bg-rose-500/10 ring-1 ring-rose-500/30"
          : "text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/20",
      targetModule: "logs",
      cta: "Inspect Audit",
    },
  ];

  const handleQuickAction = (action) => {
    if (action.critical) {
      setConfirmAction(action);
      return;
    }
    onNavigateModule(action.targetModule);
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 relative overflow-hidden ${cardClass}`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="h-3 w-3" />
              DocuMind Control Plane
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Neon DB Live
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight pt-1">
            Platform Command Center
          </h1>
          <p className={`text-xs flex items-center gap-1.5 ${mutedText}`}>
            <Clock className="h-3.5 w-3.5" />
            Last synced{" "}
            {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "just now"} ·
            Multi-tenant institutional workspace
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigateModule("users")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition"
          >
            <Users className="h-3.5 w-3.5" />
            Manage All Users ({kpis.total_users ?? 0})
          </button>
          <button
            onClick={onRefresh}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition ${
              dark
                ? "border-slate-700 bg-[#080C18] hover:bg-slate-800 text-slate-200"
                : "border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700"
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Infrastructure Health Strip */}
      <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 ${cardClass}`}>
        <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${subCardClass}`}>
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Backend API</p>
            <p className="text-sm font-semibold mt-0.5 capitalize">
              {health.api_status || "operational"}
            </p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${subCardClass}`}>
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Neon PostgreSQL</p>
            <p className="text-sm font-semibold mt-0.5 capitalize">
              {health.database_status || "connected"} · {health.database_latency_ms ?? 0}ms
            </p>
          </div>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health.database_status === "connected"
                ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                : "bg-rose-400"
            }`}
          />
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${subCardClass}`}>
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>AI / RAG Engine</p>
            <p className="text-sm font-semibold mt-0.5">{health.ai_engine_status || "Ready"}</p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-400 shadow-[0_0_8px_#818cf8]" />
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${subCardClass}`}>
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Server Uptime</p>
            <p className="text-sm font-semibold mt-0.5">{formatUptime(health.uptime_seconds)}</p>
          </div>
          <span className={`text-[11px] px-2 py-0.5 rounded-md ${dark ? "bg-slate-800 text-slate-300" : "bg-slate-200 text-slate-700"}`}>
            Render
          </span>
        </div>
      </div>

      {/* Primary Interactive KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const clickable = Boolean(card.targetModule);
          return (
            <div
              key={card.label}
              onClick={() => clickable && onNavigateModule(card.targetModule)}
              className={`rounded-2xl border p-4 transition-all ${cardClass} ${
                clickable
                  ? dark
                    ? "cursor-pointer hover:border-indigo-500/50 hover:-translate-y-0.5"
                    : "cursor-pointer hover:border-indigo-400 hover:-translate-y-0.5"
                  : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`text-xs font-medium ${mutedText}`}>{card.label}</p>
                  <p className="text-2xl font-bold mt-1.5 tracking-tight">{card.value}</p>
                  <p className={`text-xs mt-1.5 truncate ${mutedText}`}>{card.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl shrink-0 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              {clickable && (
                <div className="mt-3 pt-2.5 border-t border-slate-800/40 flex items-center justify-between text-[11px] font-medium text-indigo-400">
                  <span>{card.cta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className={`rounded-2xl border p-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold">Quick Command Shortcuts</h2>
            <p className={`text-[11px] ${mutedText}`}>
              Jump directly to tenant provisioning, user controls, or audit trails
            </p>
          </div>
          <kbd
            className={`px-2 py-1 rounded-md border text-[11px] font-mono ${
              dark
                ? "bg-[#080C18] border-slate-700 text-slate-300"
                : "bg-slate-100 border-slate-300 text-slate-600"
            }`}
          >
            Ctrl + K
          </kbd>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium text-left transition ${
                action.critical
                  ? "border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300"
                  : dark
                  ? "border-slate-800 bg-[#080C18] hover:border-indigo-500/60 hover:bg-indigo-500/5 text-slate-200"
                  : "border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/50 text-slate-800"
              }`}
            >
              <span className="truncate">{action.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>
          ))}
        </div>
      </div>

      {/* Role Distribution + Registered Colleges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 ${cardClass}`}>
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-sm font-semibold">Users Breakdown by Role</h2>
              <p className={`text-[11px] ${mutedText}`}>
                Distribution across {kpis.total_users ?? 0} platform accounts
              </p>
            </div>
            <button
              onClick={() => onNavigateModule("users")}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              View All →
            </button>
          </div>

          {Object.keys(data?.role_breakdown || {}).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No users recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(data.role_breakdown).map(([role, count]) => {
                const total = kpis.total_users || 1;
                const pct = Math.round((count / total) * 100);
                const meta = ROLE_STYLES[role] || {
                  label: role,
                  bar: "from-indigo-500 to-blue-500",
                };
                return (
                  <div key={role}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-medium">{meta.label}</span>
                      <span className={mutedText}>
                        <strong className={dark ? "text-slate-200" : "text-slate-800"}>{count}</strong>{" "}
                        ({pct}%)
                      </span>
                    </div>
                    <div
                      className={`h-2 rounded-full overflow-hidden ${
                        dark ? "bg-slate-800" : "bg-slate-200"
                      }`}
                    >
                      <div
                        className={`h-full bg-gradient-to-r ${meta.bar} rounded-full transition-all duration-500`}
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-4 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold">Registered Colleges</h2>
            </div>
            {(data?.colleges || []).length > 2 && (
              <div className="relative">
                <Search className={`h-3.5 w-3.5 absolute left-2.5 top-2 ${mutedText}`} />
                <input
                  type="text"
                  value={collegeSearch}
                  onChange={(e) => setCollegeSearch(e.target.value)}
                  placeholder="Filter college..."
                  className={`pl-7 pr-2.5 py-1 rounded-lg border text-xs outline-none ${
                    dark
                      ? "bg-[#080C18] border-slate-700 text-slate-200"
                      : "bg-slate-50 border-slate-300 text-slate-800"
                  }`}
                />
              </div>
            )}
          </div>

          {filteredColleges.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>
              No colleges matched. Create a college in Admins & Roles to provision an institution.
            </p>
          ) : (
            <div className={`divide-y text-xs max-h-60 overflow-y-auto ${dividerClass}`}>
              {filteredColleges.map((c) => (
                <div
                  key={c.college_id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{c.college_name}</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      Tenant ID #{c.college_id}{" "}
                      {c.college_code ? `· Code: ${c.college_code}` : ""}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                      c.is_active
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                        : "bg-slate-700/40 text-slate-400"
                    }`}
                  >
                    {c.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Registrations + Recent Security & Audit Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 ${cardClass}`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Recent User Registrations</h2>
            <button
              onClick={() => onNavigateModule("users")}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Open Directory →
            </button>
          </div>

          {(data?.recent_registrations || []).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No registrations found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b ${dark ? "border-slate-800" : "border-slate-200"} ${mutedText}`}>
                    <th className="pb-2 font-medium">User</th>
                    <th className="pb-2 font-medium">Role</th>
                    <th className="pb-2 font-medium">Institution</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${dividerClass}`}>
                  {data.recent_registrations.map((u) => {
                    const roleMeta = ROLE_STYLES[u.role] || {
                      label: u.role,
                      badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
                    };
                    const collegeLabel = u.college_id
                      ? collegeMap[u.college_id] || `College #${u.college_id}`
                      : "Platform Global";
                    return (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-2">
                          <p className="font-medium">{u.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`truncate max-w-[190px] ${mutedText}`}>
                              {u.email}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyEmail(u.email)}
                              title="Copy email"
                              className={`p-0.5 rounded hover:bg-slate-700/40 ${mutedText}`}
                            >
                              {copiedEmail === u.email ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 pr-2">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase tracking-wide ${roleMeta.badge}`}
                          >
                            {roleMeta.label}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span className={`text-[11px] font-medium ${mutedText}`}>
                            {collegeLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-4 ${cardClass}`}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold">Security & Audit Feed</h2>
            <div className="flex items-center gap-1 rounded-lg p-0.5 border border-slate-800/80 bg-[#080C18]/70 text-[11px]">
              <button
                type="button"
                onClick={() => setEventFilter("all")}
                className={`px-2 py-0.5 rounded-md transition ${
                  eventFilter === "all"
                    ? "bg-indigo-600 text-white font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setEventFilter("alerts")}
                className={`px-2 py-0.5 rounded-md transition ${
                  eventFilter === "alerts"
                    ? "bg-rose-600 text-white font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Alerts
              </button>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>
              {eventFilter === "alerts"
                ? "No failed or denied security alerts in recent logs."
                : "No audit events logged yet."}
            </p>
          ) : (
            <div className={`divide-y text-xs max-h-72 overflow-y-auto ${dividerClass}`}>
              {filteredEvents.map((ev) => {
                const isOk = ev.status === "success";
                return (
                  <div
                    key={ev.id}
                    className="py-2.5 flex items-start justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {isOk ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium truncate">{ev.action}</p>
                        <p className={`text-[11px] truncate ${mutedText}`}>
                          {ev.actor_email || "system"} · {ev.ip_address || "internal"}
                          {ev.created_at ? ` · ${formatRelativeTime(ev.created_at)}` : ""}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase shrink-0 ${
                        isOk
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-rose-500/10 text-rose-400"
                      }`}
                    >
                      {ev.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Critical Quick Actions */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 space-y-4 ${
              dark
                ? "border-slate-700 bg-[#0E1426] text-slate-100"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-sm font-semibold">Confirm Critical Operation</h3>
            </div>
            <p className={`text-xs ${dark ? "text-slate-300" : "text-slate-600"}`}>
              You are opening <strong>{confirmAction.label}</strong>. All changes performed here are
              recorded in the immutable Super Admin audit trail.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-medium ${
                  dark
                    ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                    : "border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const target = confirmAction.targetModule;
                  setConfirmAction(null);
                  onNavigateModule(target);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}