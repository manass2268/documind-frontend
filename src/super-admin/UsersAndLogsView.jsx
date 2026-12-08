import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ShieldCheck,
  UserX,
  UserCheck,
  UserPlus,
  UploadCloud,
  X,
} from "lucide-react";
import { saFetch } from "./saApi";
import UploadStudents from "../components/UploadStudents";

export function UsersDirectoryView({ dark }) {
  const [users, setUsers] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  // Create Admin / User Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [collegeMode, setCollegeMode] = useState("existing");
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "admin",
    college_id: "",
    college_name: "",
    college_code: "",
  });

  // Upload Students (Excel + Manual) Modal State
  const [studentUploadOpen, setStudentUploadOpen] = useState(false);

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

  const fetchColleges = useCallback(async () => {
    try {
      const res = await saFetch("/colleges");
      setColleges(res.colleges || []);
    } catch {
      // Ignore if empty
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchColleges();
  }, [fetchColleges]);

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

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        college_id:
          collegeMode === "existing" && form.college_id
            ? Number(form.college_id)
            : null,
        college_name:
          collegeMode === "new" ? form.college_name.trim() : null,
        college_code:
          collegeMode === "new" ? form.college_code.trim().toUpperCase() : null,
      };

      await saFetch("/users/create", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setCreateOpen(false);
      setForm({
        name: "",
        email: "",
        role: "admin",
        college_id: "",
        college_name: "",
        college_code: "",
      });
      fetchUsers();
      fetchColleges();
    } catch (err) {
      setCreateError(err.message || "Failed to create admin.");
    } finally {
      setCreating(false);
    }
  };

  const cardClass = dark
    ? "bg-[#0E1426] border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Platform Users &amp; Student Onboarding</h2>
          <p className="text-xs text-slate-400">
            Create College Admins, bulk-upload student batches (Excel / Manual), and manage access across all DocuMind roles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setStudentUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Upload Students (Excel / Manual)
          </button>

          <button
            onClick={() => {
              setCreateError("");
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Admin / User
          </button>

          <button
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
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
            <option value="admin">COLLEGE_ADMIN</option>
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
                      {u.role === "admin" ? "COLLEGE_ADMIN" : u.role}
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

      {/* Create Admin / User Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0E1426] text-slate-100 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-semibold">Create College Admin / User</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Provision a new College Admin or Trainer linked to an institution
                </p>
              </div>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Dr. R.K. Sharma"
                  className="w-full rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="admin@college.edu.in"
                  className="w-full rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="admin">COLLEGE_ADMIN (Institution Admin)</option>
                  <option value="trainer">TRAINER (Faculty)</option>
                  <option value="learner">LEARNER (Student)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-medium">College Assignment</label>
                  <div className="flex gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCollegeMode("existing")}
                      className={
                        collegeMode === "existing"
                          ? "text-indigo-400 font-semibold"
                          : "text-slate-400"
                      }
                    >
                      Existing College
                    </button>
                    <span className="text-slate-600">|</span>
                    <button
                      type="button"
                      onClick={() => setCollegeMode("new")}
                      className={
                        collegeMode === "new"
                          ? "text-indigo-400 font-semibold"
                          : "text-slate-400"
                      }
                    >
                      + New College
                    </button>
                  </div>
                </div>

                {collegeMode === "existing" ? (
                  <select
                    value={form.college_id}
                    onChange={(e) => setForm({ ...form, college_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">-- Select College --</option>
                    {colleges.map((c) => (
                      <option key={c.college_id} value={c.college_id}>
                        {c.college_name} ({c.college_code})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={form.college_name}
                      onChange={(e) => setForm({ ...form, college_name: e.target.value })}
                      placeholder="College Name (e.g. KIOT Kanpur)"
                      className="col-span-2 rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.college_code}
                      onChange={(e) => setForm({ ...form, college_code: e.target.value })}
                      placeholder="Code (KIOT)"
                      className="col-span-1 rounded-lg border border-slate-800 bg-[#080C18] px-3 py-2 text-white uppercase focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold"
                >
                  {creating ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Students Modal (Excel + Live Editable Preview + Manual Entry) */}
      {studentUploadOpen && (
        <UploadStudents
          isModal={true}
          onClose={() => setStudentUploadOpen(false)}
          onSuccess={() => fetchUsers()}
          dark={dark}
          colleges={colleges}
          customBackendUploadFn={(payload) =>
            saFetch("/students/bulk-upload", {
              method: "POST",
              body: JSON.stringify(payload),
            })
          }
        />
      )}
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