import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, ShieldCheck, UserX, UserCheck } from "lucide-react";
import { saFetch } from "./saApi";

export function UsersDirectoryView({ dark }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "ALL") params.set("role", roleFilter);
      const res = await saFetch(`/users?${params.toString()}`);
      setUsers(res.users || []);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleActive = async (user) => {
    setTogglingId(user.id);
    try {
      const res = await saFetch(`/users/${user.id}/toggle-active`, {
        method: "PATCH",
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: res.is_active } : u))
      );
    } catch (err) {
      alert(err.message || "Action failed.");
    } finally {
      setTogglingId(null);
    }
  };

  const cardClass = dark
    ? "bg-[#0E1426] border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Platform Users Directory</h2>
          <p className="text-xs text-slate-400">
            Search, filter, and manage active status across all DocuMind roles
          </p>
        </div>
        <button
          onClick={fetchUsers}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className={`rounded-xl border p-4 ${cardClass}`}>
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, email, college, or course..."
              className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs focus:outline-none ${
                dark
                  ? "bg-[#080C18] border-slate-800 text-white"
                  : "bg-slate-50 border-slate-200 text-slate-900"
              }`}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-xs ${
              dark
                ? "bg-[#080C18] border-slate-800 text-slate-200"
                : "bg-slate-50 border-slate-200 text-slate-800"
            }`}
          >
            <option value="ALL">All Roles</option>
            <option value="super_admin">SUPER_ADMIN</option>
            <option value="college_admin">COLLEGE_ADMIN</option>
            <option value="trainer">TRAINER</option>
            <option value="learner">LEARNER</option>
          </select>
        </div>

        {error && <p className="text-xs text-rose-400 mb-3">{error}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3">User / Student</th>
                <th className="py-2.5 px-3">College &amp; Course / Batch</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-3">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-[11px] text-slate-400">{u.email}</p>
                  </td>
                  <td className="py-2.5 px-3">
                    {u.college_name || u.course_name || u.batch ? (
                      <div>
                        <p className="font-medium text-slate-200">
                          {u.college_name || "—"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {[u.course_name, u.batch ? `Batch ${u.batch}` : null]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-500">Platform Level</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-semibold uppercase text-[10px]">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        u.is_active
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {u.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {u.role === "super_admin" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                        Protected
                      </span>
                    ) : (
                      <button
                        disabled={togglingId === u.id}
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                          u.is_active
                            ? "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        }`}
                      >
                        {u.is_active ? (
                          <>
                            <UserX className="h-3 w-3" /> Suspend
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3 w-3" /> Activate
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AuditLogsView({ dark }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await saFetch("/audit-logs?limit=60");
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Security &amp; Audit Trail</h2>
          <p className="text-xs text-slate-400">
            Immutable log of all Super Admin logins, bootstraps, and administrative actions
          </p>
        </div>
        <button
          onClick={loadLogs}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div
        className={`rounded-xl border divide-y divide-slate-800/60 ${
          dark ? "bg-[#0E1426] border-slate-800" : "bg-white border-slate-200"
        }`}
      >
        {logs.map((ev) => (
          <div key={ev.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-slate-100">{ev.action}</p>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {ev.actor_email || "system"} · {ev.ip_address || "unknown IP"} · {ev.details}
              </p>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                ev.status === "success"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-rose-500/15 text-rose-400"
              }`}
            >
              {ev.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}