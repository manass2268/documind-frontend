import { useState } from "react";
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
} from "lucide-react";
import { QUICK_ACTIONS } from "./navigation";

function formatBytes(bytes) {
  if (bytes == null) return "N/A";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(sec) {
  if (!sec && sec !== 0) return "N/A";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function CommandCenterView({ data, loading, error, onRefresh, onNavigateModule, dark }) {
  const [confirmAction, setConfirmAction] = useState(null);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={`h-28 rounded-xl border ${
              dark ? "bg-[#0E1426] border-slate-800" : "bg-white border-slate-200"
            }`}
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-5 text-sm text-rose-200 flex items-center justify-between">
        <span>Failed to load live platform telemetry: {error}</span>
        <button
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const health = data?.health || {};
  const cardClass = dark
    ? "bg-[#0E1426] border-slate-800/90 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const mutedText = dark ? "text-slate-400" : "text-slate-500";

  const statCards = [
    {
      label: "Total Registered Users",
      value: kpis.total_users ?? 0,
      sub: `${kpis.active_users ?? 0} active · +${kpis.new_users_7d ?? 0} this week`,
      icon: Users,
      accent: "text-indigo-400 bg-indigo-500/10",
    },
    {
      label: "Tenant Colleges",
      value: kpis.total_colleges ?? 0,
      sub: `${kpis.active_colleges ?? 0} active institutions`,
      icon: Building2,
      accent: "text-blue-400 bg-blue-500/10",
    },
    {
      label: "Students & Trainers",
      value: `${kpis.total_students ?? 0} / ${kpis.total_trainers ?? 0}`,
      sub: `${kpis.total_courses ?? 0} courses · ${kpis.total_subjects ?? 0} subjects`,
      icon: GraduationCap,
      accent: "text-purple-400 bg-purple-500/10",
    },
    {
      label: "PostgreSQL Storage",
      value: formatBytes(kpis.db_size_bytes),
      sub: `Latency ${health.database_latency_ms ?? 0} ms`,
      icon: Database,
      accent: "text-emerald-400 bg-emerald-500/10",
    },
    {
      label: "Active Admin Sessions",
      value: kpis.active_admin_sessions ?? 0,
      sub: "HTTP-only + CSRF protected",
      icon: Activity,
      accent: "text-sky-400 bg-sky-500/10",
    },
    {
      label: "Security Alerts (24h)",
      value: kpis.security_alerts_24h ?? 0,
      sub: "Failed or denied auth attempts",
      icon: ShieldAlert,
      accent: kpis.security_alerts_24h > 0 ? "text-rose-400 bg-rose-500/10" : "text-slate-400 bg-slate-500/10",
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
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Command Center</h1>
          <p className={`text-xs ${mutedText}`}>
            Live platform telemetry · Last synced{" "}
            {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "just now"}
          </p>
        </div>
        <button
          onClick={onRefresh}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
            dark
              ? "border-slate-700 bg-[#0E1426] hover:bg-slate-800 text-slate-200"
              : "border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
          }`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Live Data
        </button>
      </div>

      {/* Infrastructure Health Strip */}
      <div className={`rounded-xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${cardClass}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Backend API</p>
            <p className="text-sm font-semibold mt-0.5 capitalize">{health.api_status || "unknown"}</p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Supabase DB</p>
            <p className="text-sm font-semibold mt-0.5 capitalize">
              {health.database_status || "unknown"} ({health.database_latency_ms ?? 0}ms)
            </p>
          </div>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health.database_status === "connected" ? "bg-emerald-400" : "bg-rose-400"
            }`}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>AI / RAG Engine</p>
            <p className="text-sm font-semibold mt-0.5">{health.ai_engine_status || "ready"}</p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
        </div>
        <div>
          <p className={`text-[11px] uppercase tracking-wider ${mutedText}`}>Process Uptime</p>
          <p className="text-sm font-semibold mt-0.5">{formatUptime(health.uptime_seconds)}</p>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`rounded-xl border p-4 ${cardClass}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className={`text-xs font-medium ${mutedText}`}>{card.label}</p>
                  <p className="text-2xl font-semibold mt-1.5 tracking-tight">{card.value}</p>
                  <p className={`text-xs mt-1 ${mutedText}`}>{card.sub}</p>
                </div>
                <div className={`p-2.5 rounded-lg ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className={`rounded-xl border p-4 ${cardClass}`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold">Quick Actions</h2>
          <span className={`text-xs ${mutedText}`}>Press Ctrl+K for full command palette</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium text-left transition ${
                action.critical
                  ? "border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/15 text-amber-300"
                  : dark
                  ? "border-slate-800 bg-[#080C18] hover:border-indigo-500/50 text-slate-200"
                  : "border-slate-200 bg-slate-50 hover:border-indigo-400 text-slate-800"
              }`}
            >
              <span className="truncate">{action.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>
          ))}
        </div>
      </div>

      {/* Role Distribution + Registered Colleges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-xl border p-4 ${cardClass}`}>
          <h2 className="text-sm font-semibold mb-3">Users by Role</h2>
          {Object.keys(data?.role_breakdown || {}).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No users recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(data.role_breakdown).map(([role, count]) => {
                const total = kpis.total_users || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={role}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium uppercase tracking-wide">{role}</span>
                      <span className={mutedText}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`rounded-xl border p-4 ${cardClass}`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Registered Colleges (Multi-Tenant Scope)</h2>
            <BookOpen className={`h-4 w-4 ${mutedText}`} />
          </div>
          {(data?.colleges || []).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>
              No colleges provisioned yet. Create a college in Phase 4 (Admins & Roles) to generate an auto college_id.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 text-xs">
              {data.colleges.map((c) => (
                <div key={c.college_id} className="py-2 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{c.college_name}</p>
                    <p className={mutedText}>
                      ID #{c.college_id} {c.college_code ? `· ${c.college_code}` : ""}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      c.is_active
                        ? "bg-emerald-500/10 text-emerald-400"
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
        <div className={`rounded-xl border p-4 ${cardClass}`}>
          <h2 className="text-sm font-semibold mb-3">Recent User Registrations</h2>
          {(data?.recent_registrations || []).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No registrations found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b border-slate-800 ${mutedText}`}>
                    <th className="pb-2 font-medium">User</th>
                    <th className="pb-2 font-medium">Role</th>
                    <th className="pb-2 font-medium">College</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.recent_registrations.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2">
                        <p className="font-medium">{u.name}</p>
                        <p className={mutedText}>{u.email}</p>
                      </td>
                      <td className="py-2 uppercase text-[11px]">{u.role}</td>
                      <td className="py-2">{u.college_id ? `#${u.college_id}` : "Platform"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`rounded-xl border p-4 ${cardClass}`}>
          <h2 className="text-sm font-semibold mb-3">Recent Security & Audit Events</h2>
          {(data?.recent_events || []).length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No audit events logged yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {data.recent_events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-2 border-b border-slate-800/60 pb-2 last:border-none"
                >
                  <div>
                    <p className="font-medium">{ev.action}</p>
                    <p className={mutedText}>
                      {ev.actor_email || "system"} · {ev.ip_address || "internal"}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      ev.status === "success"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Critical Quick Actions */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-[#0E1426] p-5 text-slate-100 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-sm font-semibold">Confirm Critical Operation</h3>
            </div>
            <p className="text-xs text-slate-300">
              You are opening <strong>{confirmAction.label}</strong>. All changes performed here are recorded in the immutable Super Admin audit trail.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const target = confirmAction.targetModule;
                  setConfirmAction(null);
                  onNavigateModule(target);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white"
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