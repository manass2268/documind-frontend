import { useState, useMemo, useEffect, useRef } from "react";
import {
  Users,
  Search,
  RefreshCw,
  UserPlus,
  Upload,
  Download,
  Copy,
  Check,
  Shield,
  GraduationCap,
  Building2,
  UserCheck,
  UserX,
  Mail,
  Hash,
  Calendar,
  Activity,
  ChevronLeft,
  ChevronRight,
  FileText,
  CheckCircle2,
  XCircle,
  X,
  Sparkles,
  UserCog,
} from "lucide-react";
import UploadStudents from "../components/UploadStudents";
import * as saApiModule from "./saApi";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://documind-backend-84cf.onrender.com")
).replace(/\/$/, "");

const GATEWAY_KEY =
  import.meta.env.VITE_SA_GATEWAY_KEY ||
  import.meta.env.VITE_SUPER_ADMIN_GATEWAY_KEY ||
  "";

function getCookie(name) {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : "";
}

// Automatically uses saApi.js helper without duplicating /api/super-admin prefix
async function saRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const bodyObj = options.body ? JSON.parse(options.body) : undefined;
  const cleanSubPath = path.replace(/^\/api\/super-admin/, "");

  const client = saApiModule.default || saApiModule;
  if (method === "GET" && typeof client.get === "function") return client.get(cleanSubPath);
  if (method === "POST" && typeof client.post === "function") return client.post(cleanSubPath, bodyObj);
  if (method === "PATCH" && typeof client.patch === "function") return client.patch(cleanSubPath, bodyObj);
  if (typeof client.saFetch === "function") return client.saFetch(cleanSubPath, options);
  if (typeof client.apiFetch === "function") return client.apiFetch(cleanSubPath, options);
  if (typeof client.request === "function") return client.request(cleanSubPath, options);

  const csrfToken =
    getCookie("sa_csrf_token") ||
    getCookie("csrf_token") ||
    localStorage.getItem("sa_csrf_token") ||
    "";
  const bearerToken =
    localStorage.getItem("sa_token") ||
    localStorage.getItem("super_admin_token") ||
    localStorage.getItem("token") ||
    "";

  const headers = {
    "Content-Type": "application/json",
    ...(GATEWAY_KEY ? { "X-Admin-Gateway-Key": GATEWAY_KEY } : {}),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
    ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
    ...(options.headers || {}),
  };

  const fullPath = path.startsWith("/api/super-admin") ? path : `/api/super-admin${cleanSubPath}`;
  const res = await fetch(`${API_BASE_URL}${fullPath}`, {
    credentials: "include",
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || data.message || `Request failed (${res.status})`);
  }
  return data;
}

const ROLE_META = {
  super_admin: {
    label: "Super Admin",
    short: "Super Admins",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    avatar: "from-amber-500 to-orange-600",
  },
  admin: {
    label: "College Admin",
    short: "College Admins",
    badge: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
    avatar: "from-indigo-500 to-violet-600",
  },
  trainer: {
    label: "Trainer",
    short: "Trainers",
    badge: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    avatar: "from-cyan-500 to-blue-600",
  },
  learner: {
    label: "Learner",
    short: "Students",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    avatar: "from-emerald-500 to-teal-600",
  },
};

function extractStudentMeta(user) {
  const email = user?.email || "";
  const localPart = email.split("@")[0] || "";
  const rollFromEmail = /^\d{8,15}$/.test(localPart) ? localPart : null;
  const rollNo = user?.roll_number || user?.roll_no || rollFromEmail || null;

  let batch = user?.batch || null;
  if (!batch && (user?.role === "learner" || rollNo)) {
    batch = "2025–28";
  }

  const course = user?.course_name || (user?.role === "learner" ? "BCA" : null);
  return { rollNo, batch, course };
}

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UsersAndLogsView({
  mode = "users",
  users: initialUsers,
  colleges: initialColleges,
  logs: initialLogs,
  onRefresh,
  dark = true,
}) {
  const [users, setUsers] = useState(initialUsers || []);
  const [colleges, setColleges] = useState(initialColleges || []);
  const [logs, setLogs] = useState(initialLogs || []);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [togglingId, setTogglingId] = useState(null);
  const hasFetchedRef = useRef(false);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Active Profile Inspector + Modals
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedText, setCopiedText] = useState("");

  // Create User / Admin Form State
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    role: "admin",
    college_id: "",
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    if (Array.isArray(initialUsers) && initialUsers.length > 0) {
      setUsers(initialUsers);
    }
  }, [initialUsers]);

  useEffect(() => {
    if (Array.isArray(initialColleges) && initialColleges.length > 0) {
      setColleges(initialColleges);
    }
  }, [initialColleges]);

  useEffect(() => {
    if (Array.isArray(initialLogs) && initialLogs.length > 0) {
      setLogs(initialLogs);
    }
  }, [initialLogs]);

  const fetchDirectoryData = async (forceParentRefresh = false) => {
    setLoading(true);
    setFetchError("");
    try {
      const [uRes, cRes, lRes] = await Promise.allSettled([
        saRequest("/api/super-admin/users"),
        saRequest("/api/super-admin/colleges"),
        saRequest("/api/super-admin/audit-logs"),
      ]);

      if (uRes.status === "fulfilled") {
        const list = Array.isArray(uRes.value) ? uRes.value : uRes.value?.users || [];
        setUsers(list);
        if (cRes.status === "fulfilled") {
          const cList = Array.isArray(cRes.value) ? cRes.value : cRes.value?.colleges || [];
          setColleges(cList);
        }
        if (lRes.status === "fulfilled") {
          const lList = Array.isArray(lRes.value) ? lRes.value : lRes.value?.logs || [];
          setLogs(lList);
        }
      } else {
        // Fallback to main Super Admin overview payload if individual routes aren't mounted yet
        const overview = await saRequest("/api/super-admin/overview");
        setUsers(overview?.users || overview?.recent_registrations || []);
        setColleges(overview?.colleges || []);
        setLogs(overview?.recent_events || overview?.logs || []);
      }

      if (forceParentRefresh && onRefresh) {
        onRefresh();
      }
    } catch (err) {
      setFetchError(err?.message || "Failed to load directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    if (!initialUsers || initialUsers.length === 0) {
      fetchDirectoryData(false);
    }
  }, []);

  const collegeMap = useMemo(() => {
    const map = {};
    colleges.forEach((c) => {
      map[c.college_id] = c.college_name;
    });
    return map;
  }, [colleges]);

  const roleCounts = useMemo(() => {
    const counts = { all: users.length, learner: 0, admin: 0, trainer: 0, super_admin: 0 };
    users.forEach((u) => {
      if (counts[u.role] !== undefined) counts[u.role] += 1;
    });
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (collegeFilter !== "all" && String(u.college_id || "") !== String(collegeFilter)) {
        return false;
      }
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "suspended" && u.is_active) return false;

      if (!q) return true;
      const meta = extractStudentMeta(u);
      const cName = (u.college_name || collegeMap[u.college_id] || "").toLowerCase();
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        cName.includes(q) ||
        (meta.rollNo || "").toLowerCase().includes(q) ||
        (meta.course || "").toLowerCase().includes(q) ||
        (meta.batch || "").toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, collegeFilter, statusFilter, search, collegeMap]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, collegeFilter, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, page, pageSize]);

  const activeProfile = useMemo(() => {
    if (selectedUserId) {
      const found = users.find((u) => u.id === selectedUserId);
      if (found) return found;
    }
    return paginatedUsers[0] || filteredUsers[0] || null;
  }, [selectedUserId, users, paginatedUsers, filteredUsers]);

  const activeProfileLogs = useMemo(() => {
    if (!activeProfile) return [];
    const targetEmail = (activeProfile.email || "").toLowerCase();
    return logs
      .filter((ev) => (ev.actor_email || "").toLowerCase() === targetEmail)
      .slice(0, 5);
  }, [activeProfile, logs]);

  const handleCopy = (val) => {
    if (!val) return;
    navigator.clipboard?.writeText(String(val));
    setCopiedText(String(val));
    setTimeout(() => setCopiedText(""), 1600);
  };

  const handleToggleStatus = async (user) => {
    if (!user || user.role === "super_admin") return;
    setTogglingId(user.id);
    try {
      const nextStatus = !user.is_active;
      await saRequest(`/api/super-admin/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextStatus }),
      });
      setUsers((prev) =>
        prev.map((item) => (item.id === user.id ? { ...item, is_active: nextStatus } : item))
      );
    } catch (err) {
      alert(err?.message || "Failed to update user status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      await saRequest("/api/super-admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: createForm.name.trim(),
          email: createForm.email.trim().toLowerCase(),
          role: createForm.role,
          college_id: createForm.college_id ? Number(createForm.college_id) : null,
        }),
      });
      setShowCreateModal(false);
      setCreateForm({ name: "", email: "", role: "admin", college_id: "" });
      await fetchDirectoryData(true);
    } catch (err) {
      setCreateError(err?.message || "Failed to create account.");
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ["ID", "Name", "Email", "Roll No", "Role", "College", "Course", "Batch", "Status"];
    const rows = filteredUsers.map((u) => {
      const meta = extractStudentMeta(u);
      const cName = u.college_name || collegeMap[u.college_id] || "Platform";
      return [
        u.id,
        `"${(u.name || "").replace(/"/g, '""')}"`,
        u.email,
        meta.rollNo || "",
        u.role,
        `"${cName.replace(/"/g, '""')}"`,
        meta.course || "",
        meta.batch || "",
        u.is_active ? "Active" : "Suspended",
      ].join(",");
    });
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `documind_users_${roleFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardClass = dark
    ? "bg-[#0E1426]/95 border-slate-800/90 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const mutedText = dark ? "text-slate-400" : "text-slate-500";
  const dividerClass = dark ? "divide-slate-800/70" : "divide-slate-200/80";

  if (mode === "logs") {
    return (
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-400" />
              Immutable Security & Audit Trail
            </h2>
            <p className={`text-xs ${mutedText}`}>
              Cryptographically logged authentication, role mutations, and tenant actions
            </p>
          </div>
          <button
            onClick={() => fetchDirectoryData(true)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium ${
              dark
                ? "border-slate-700 bg-[#080C18] hover:bg-slate-800 text-slate-200"
                : "border-slate-300 bg-slate-50 text-slate-700"
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Logs
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${dark ? "border-slate-800" : "border-slate-200"} ${mutedText}`}>
                <th className="py-2.5 px-3 font-medium">Action</th>
                <th className="py-2.5 px-3 font-medium">Actor</th>
                <th className="py-2.5 px-3 font-medium">IP / Source</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dividerClass}`}>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`py-8 text-center ${mutedText}`}>
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 px-3 font-medium">{ev.action}</td>
                    <td className={`py-2.5 px-3 ${mutedText}`}>{ev.actor_email || "system"}</td>
                    <td className={`py-2.5 px-3 ${mutedText}`}>{ev.ip_address || "internal"}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase ${
                          ev.status === "success"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400"
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className={`py-2.5 px-3 ${mutedText}`}>
                      {ev.created_at ? new Date(ev.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      key: "all",
      label: "All Directory Accounts",
      count: roleCounts.all,
      icon: Users,
      accent: "text-indigo-400 bg-indigo-500/10",
    },
    {
      key: "learner",
      label: "Enrolled Students",
      count: roleCounts.learner,
      icon: GraduationCap,
      accent: "text-emerald-400 bg-emerald-500/10",
    },
    {
      key: "admin",
      label: "College Admins",
      count: roleCounts.admin,
      icon: Building2,
      accent: "text-blue-400 bg-blue-500/10",
    },
    {
      key: "trainer",
      label: "Faculty / Trainers",
      count: roleCounts.trainer,
      icon: UserCog,
      accent: "text-cyan-400 bg-cyan-500/10",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardClass}`}>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Platform Users & Student Directory
          </h1>
          <p className={`text-xs mt-1 ${mutedText}`}>
            Browse students by batch, inspect full profiles on the right, or bulk-onboard new classes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Students
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Admin / User
          </button>
          <button
            onClick={handleExportCsv}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition ${
              dark
                ? "border-slate-700 bg-[#080C18] hover:bg-slate-800 text-slate-200"
                : "border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700"
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => fetchDirectoryData(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition ${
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

      {fetchError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200 flex items-center justify-between gap-2">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => fetchDirectoryData(true)}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Clean Role Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {summaryCards.map((item) => {
          const Icon = item.icon;
          const active = roleFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setRoleFilter(item.key)}
              className={`rounded-2xl border p-4 text-left transition flex items-center justify-between ${
                active
                  ? "bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/40"
                  : `${cardClass} hover:border-slate-700`
              }`}
            >
              <div>
                <p className={`text-xs font-medium ${active ? "text-indigo-300" : mutedText}`}>
                  {item.label}
                </p>
                <p className="text-2xl font-bold mt-1">{item.count}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${item.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7/12): Search + Compact Paginated List */}
        <div className="xl:col-span-7 space-y-4">
          <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center gap-2.5 ${cardClass}`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className={`h-4 w-4 absolute left-3 top-2.5 ${mutedText}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, roll no, email..."
                className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none transition ${
                  dark
                    ? "bg-[#080C18] border-slate-800 focus:border-indigo-500 text-slate-100"
                    : "bg-slate-50 border-slate-300 focus:border-indigo-500 text-slate-900"
                }`}
              />
            </div>

            <select
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                dark
                  ? "bg-[#080C18] border-slate-800 text-slate-200"
                  : "bg-slate-50 border-slate-300 text-slate-800"
              }`}
            >
              <option value="all">All Colleges</option>
              {colleges.map((c) => (
                <option key={c.college_id} value={c.college_id}>
                  {c.college_name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                dark
                  ? "bg-[#080C18] border-slate-800 text-slate-200"
                  : "bg-slate-50 border-slate-300 text-slate-800"
              }`}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className={`px-2.5 py-2 rounded-xl border text-xs outline-none ${
                dark
                  ? "bg-[#080C18] border-slate-800 text-slate-200"
                  : "bg-slate-50 border-slate-300 text-slate-800"
              }`}
            >
              <option value={8}>8 / page</option>
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
            </select>
          </div>

          <div className={`rounded-2xl border overflow-hidden ${cardClass}`}>
            <div className={`divide-y ${dividerClass}`}>
              {paginatedUsers.length === 0 ? (
                <div className={`py-12 text-center text-xs ${mutedText}`}>
                  No users match your search or filters.
                </div>
              ) : (
                paginatedUsers.map((u) => {
                  const meta = extractStudentMeta(u);
                  const roleInfo = ROLE_META[u.role] || {
                    label: u.role,
                    badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
                    avatar: "from-slate-600 to-slate-700",
                  };
                  const collegeLabel =
                    u.college_name ||
                    (u.college_id ? collegeMap[u.college_id] || `College #${u.college_id}` : "Platform Global");
                  const isSelected = activeProfile?.id === u.id;

                  return (
                    <div
                      key={u.id}
                      onClick={() => setSelectedUserId(u.id)}
                      className={`p-4 cursor-pointer transition flex items-center justify-between gap-3 ${
                        isSelected
                          ? dark
                            ? "bg-indigo-600/15 border-l-4 border-l-indigo-500"
                            : "bg-indigo-50 border-l-4 border-l-indigo-600"
                          : dark
                          ? "hover:bg-slate-800/40"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`h-10 w-10 rounded-xl bg-gradient-to-br ${roleInfo.avatar} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs`}
                        >
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-[13px] truncate">{u.name}</p>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase ${roleInfo.badge}`}
                            >
                              {roleInfo.label}
                            </span>
                          </div>
                          <p className={`text-xs truncate mt-0.5 ${mutedText}`}>{u.email}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                            <span className={`font-medium ${mutedText}`}>{collegeLabel}</span>
                            {meta.course && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 font-medium">
                                {meta.course} {meta.batch ? `· ${meta.batch}` : ""}
                              </span>
                            )}
                            {meta.rollNo && (
                              <span
                                className={`font-mono px-2 py-0.5 rounded-md border ${
                                  dark
                                    ? "bg-[#080C18] border-slate-700 text-slate-300"
                                    : "bg-slate-100 border-slate-300 text-slate-700"
                                }`}
                              >
                                {meta.rollNo}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            u.is_active ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.is_active ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          {u.is_active ? "Active" : "Suspended"}
                        </span>
                        <span className="text-[11px] text-indigo-400 font-medium">
                          {isSelected ? "Viewing Profile →" : "View Profile"}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div
              className={`px-4 py-3 border-t flex items-center justify-between gap-3 text-xs ${
                dark ? "border-slate-800 bg-[#080C18]/60" : "border-slate-200 bg-slate-50"
              }`}
            >
              <span className={mutedText}>
                Showing{" "}
                <strong className={dark ? "text-slate-200" : "text-slate-800"}>
                  {filteredUsers.length === 0 ? 0 : (page - 1) * pageSize + 1}
                </strong>
                –
                <strong className={dark ? "text-slate-200" : "text-slate-800"}>
                  {Math.min(page * pageSize, filteredUsers.length)}
                </strong>{" "}
                of{" "}
                <strong className={dark ? "text-slate-200" : "text-slate-800"}>
                  {filteredUsers.length}
                </strong>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`p-1.5 rounded-lg border disabled:opacity-40 ${
                    dark ? "border-slate-700 hover:bg-slate-800" : "border-slate-300 hover:bg-white"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-medium">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={`p-1.5 rounded-lg border disabled:opacity-40 ${
                    dark ? "border-slate-700 hover:bg-slate-800" : "border-slate-300 hover:bg-white"
                  }`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): STICKY USER PROFILE INSPECTOR CARD */}
        <div className={`xl:col-span-5 xl:sticky xl:top-4 rounded-2xl border p-5 space-y-5 ${cardClass}`}>
          {!activeProfile ? (
            <div className={`py-16 text-center text-xs ${mutedText}`}>
              Select any student or admin from the list to view their profile.
            </div>
          ) : (() => {
            const meta = extractStudentMeta(activeProfile);
            const roleInfo = ROLE_META[activeProfile.role] || {
              label: activeProfile.role,
              badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
              avatar: "from-indigo-500 to-purple-600",
            };
            const collegeName =
              activeProfile.college_name ||
              (activeProfile.college_id
                ? collegeMap[activeProfile.college_id] || `College #${activeProfile.college_id}`
                : "Platform Global");

            return (
              <>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    User Profile Card
                  </span>
                  <span className={`text-[11px] font-mono ${mutedText}`}>
                    DB ID #{activeProfile.id}
                  </span>
                </div>

                {/* Profile Header */}
                <div
                  className={`rounded-2xl border p-4 flex items-center gap-4 ${
                    dark ? "bg-[#080C18]/90 border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div
                    className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${roleInfo.avatar} text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-md`}
                  >
                    {getInitials(activeProfile.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold truncate">{activeProfile.name}</h2>
                    <p className={`text-xs truncate mt-0.5 ${mutedText}`}>{activeProfile.email}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold uppercase ${roleInfo.badge}`}
                      >
                        {roleInfo.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          activeProfile.is_active
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {activeProfile.is_active ? "Active Account" : "Suspended"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Detailed Profile Fields */}
                <div
                  className={`rounded-2xl border divide-y text-xs ${
                    dark
                      ? "bg-[#080C18]/60 border-slate-800 divide-slate-800/80"
                      : "bg-white border-slate-200 divide-slate-200"
                  }`}
                >
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-2 ${mutedText}`}>
                      <Mail className="h-3.5 w-3.5" /> Email Address
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-medium truncate max-w-[200px]">
                        {activeProfile.email}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeProfile.email)}
                        className={`p-1 rounded hover:bg-slate-700/40 ${mutedText}`}
                        title="Copy email"
                      >
                        {copiedText === activeProfile.email ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {meta.rollNo && (
                    <div className="p-3.5 flex items-center justify-between">
                      <span className={`flex items-center gap-2 ${mutedText}`}>
                        <Hash className="h-3.5 w-3.5" /> University Roll No.
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold">{meta.rollNo}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(meta.rollNo)}
                          className={`p-1 rounded hover:bg-slate-700/40 ${mutedText}`}
                          title="Copy roll number"
                        >
                          {copiedText === meta.rollNo ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="p-3.5 flex items-center justify-between">
                    <span className={`flex items-center gap-2 ${mutedText}`}>
                      <Building2 className="h-3.5 w-3.5" /> Institution
                    </span>
                    <span className="font-semibold">{collegeName}</span>
                  </div>

                  {meta.course && (
                    <div className="p-3.5 flex items-center justify-between">
                      <span className={`flex items-center gap-2 ${mutedText}`}>
                        <GraduationCap className="h-3.5 w-3.5" /> Course / Program
                      </span>
                      <span className="font-medium">{meta.course}</span>
                    </div>
                  )}

                  {meta.batch && (
                    <div className="p-3.5 flex items-center justify-between">
                      <span className={`flex items-center gap-2 ${mutedText}`}>
                        <Calendar className="h-3.5 w-3.5" /> Academic Batch
                      </span>
                      <span className="font-medium">{meta.batch}</span>
                    </div>
                  )}

                  <div className="p-3.5 flex items-center justify-between">
                    <span className={`flex items-center gap-2 ${mutedText}`}>
                      <Shield className="h-3.5 w-3.5" /> Auth Sync
                    </span>
                    <span className="font-medium">
                      {activeProfile.firebase_uid ? "Firebase + Neon DB" : "Neon PostgreSQL"}
                    </span>
                  </div>
                </div>

                {/* Account Activity Preview */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-indigo-400" />
                    Recent Account Activity
                  </h4>
                  {activeProfileLogs.length === 0 ? (
                    <p
                      className={`text-xs rounded-xl border p-3 ${
                        dark
                          ? "bg-[#080C18]/60 border-slate-800 text-slate-400"
                          : "bg-slate-50 border-slate-200 text-slate-500"
                      }`}
                    >
                      No recent login or security events logged for this user.
                    </p>
                  ) : (
                    <div
                      className={`rounded-xl border divide-y text-xs ${
                        dark
                          ? "bg-[#080C18]/60 border-slate-800 divide-slate-800"
                          : "bg-slate-50 border-slate-200 divide-slate-200"
                      }`}
                    >
                      {activeProfileLogs.map((ev) => (
                        <div key={ev.id} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {ev.status === "success" ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                            )}
                            <span className="truncate font-medium">{ev.action}</span>
                          </div>
                          <span className={`text-[10px] shrink-0 ${mutedText}`}>
                            {ev.created_at ? new Date(ev.created_at).toLocaleDateString() : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Access Control Button */}
                {activeProfile.role !== "super_admin" && (
                  <button
                    type="button"
                    disabled={togglingId === activeProfile.id}
                    onClick={() => handleToggleStatus(activeProfile)}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                      activeProfile.is_active
                        ? "bg-rose-600 hover:bg-rose-500 text-white"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white"
                    }`}
                  >
                    {activeProfile.is_active ? (
                      <>
                        <UserX className="h-4 w-4" />
                        Suspend User Access
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-4 w-4" />
                        Activate User Access
                      </>
                    )}
                  </button>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {/* BULK UPLOAD STUDENTS MODAL */}
      {showUploadModal && (
        <UploadStudents
          colleges={colleges}
          dark={dark}
          isModal={true}
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            fetchDirectoryData(true);
          }}
        />
      )}

      {/* CREATE ADMIN / USER MODAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleCreateUser}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${
              dark
                ? "bg-[#0E1426] border-slate-700 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Create College Admin / User</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-lg p-2.5">
                {createError}
              </p>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Full Name</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="e.g. Dr. R.K. Sharma"
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${
                    dark
                      ? "bg-[#080C18] border-slate-700 text-slate-100"
                      : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Email Address</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="admin@college.edu.in"
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${
                    dark
                      ? "bg-[#080C18] border-slate-700 text-slate-100"
                      : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${
                      dark
                        ? "bg-[#080C18] border-slate-700 text-slate-100"
                        : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value="admin">College Admin</option>
                    <option value="trainer">Trainer</option>
                    <option value="learner">Learner</option>
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Assign College</label>
                  <select
                    value={createForm.college_id}
                    onChange={(e) => setCreateForm({ ...createForm, college_id: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${
                      dark
                        ? "bg-[#080C18] border-slate-700 text-slate-100"
                        : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value="">Select College...</option>
                    {colleges.map((c) => (
                      <option key={c.college_id} value={c.college_id}>
                        {c.college_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium ${
                  dark
                    ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                    : "border-slate-300 text-slate-700"
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                {creating ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function UsersDirectoryView(props) {
  return <UsersAndLogsView mode="users" {...props} />;
}

export function AuditLogsView(props) {
  return <UsersAndLogsView mode="logs" {...props} />;
}