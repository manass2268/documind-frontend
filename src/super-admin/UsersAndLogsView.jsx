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
  ArrowUpDown,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Eye,
} from "lucide-react";
import UploadStudents from "../components/UploadStudents";
import * as saApiModule from "./saApi";

const PROD_BACKEND_URL = "https://documind-backend-84cf.onrender.com";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : PROD_BACKEND_URL)
).replace(/\/$/, "");

const GATEWAY_KEY =
  import.meta.env.VITE_SA_GATEWAY_KEY ||
  import.meta.env.VITE_SUPER_ADMIN_GATEWAY_KEY ||
  "";

function getCookie(name) {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : "";
}

function collectAuthTokens() {
  let sessionToken = "";
  let csrfToken =
    getCookie("sa_csrf_token") ||
    getCookie("csrf_token") ||
    "";

  const scanStorage = (store) => {
    if (!store) return;
    for (let i = 0; i < store.length; i += 1) {
      const k = store.key(i) || "";
      const v = store.getItem(k) || "";
      if (!v) continue;

      if (/csrf/i.test(k) && !csrfToken) {
        csrfToken = v.replace(/^"|"$/g, "");
      } else if (/(sa|super.?admin|session|auth|access).*token/i.test(k) && !sessionToken) {
        sessionToken = v.replace(/^"|"$/g, "");
      } else if (v.startsWith("{") && v.includes("token")) {
        try {
          const parsed = JSON.parse(v);
          sessionToken =
            sessionToken ||
            parsed.session_token ||
            parsed.sa_token ||
            parsed.access_token ||
            parsed.token ||
            "";
          csrfToken = csrfToken || parsed.csrf_token || "";
        } catch {
          // ignore non-JSON
        }
      }
    }
  };

  try {
    scanStorage(window.sessionStorage);
    scanStorage(window.localStorage);
  } catch {
    // ignore storage access issues
  }

  return { sessionToken, csrfToken };
}

async function directSuperAdminFetch(path, options = {}) {
  const { sessionToken, csrfToken } = collectAuthTokens();

  const headers = {
    "Content-Type": "application/json",
    ...(GATEWAY_KEY ? { "X-Admin-Gateway-Key": GATEWAY_KEY } : {}),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
    ...(sessionToken
      ? {
          Authorization: `Bearer ${sessionToken}`,
          "X-Session-Token": sessionToken,
        }
      : {}),
    ...(options.headers || {}),
  };

  const fullPath = path.startsWith("/api/super-admin")
    ? path
    : `/api/super-admin${path.startsWith("/") ? path : `/${path}`}`;

  const bases =
    API_BASE_URL === PROD_BACKEND_URL
      ? [PROD_BACKEND_URL]
      : [API_BASE_URL, PROD_BACKEND_URL];

  let lastError = null;
  for (const base of bases) {
    try {
      const res = await fetch(`${base}${fullPath}`, {
        credentials: "include",
        ...options,
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || data.message || `Server error (${res.status})`);
      }
      return data;
    } catch (err) {
      lastError = err;
      if (!/failed to fetch|networkerror/i.test(String(err?.message || ""))) {
        throw err;
      }
    }
  }
  throw lastError || new Error("Unable to reach backend server. Please check Render service status.");
}

async function saRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const bodyObj = options.body ? JSON.parse(options.body) : undefined;
  const cleanSubPath = path.replace(/^\/api\/super-admin/, "");

  const client = saApiModule.default || saApiModule;
  try {
    if (method === "GET" && typeof client.get === "function") return await client.get(cleanSubPath);
    if (method === "POST" && typeof client.post === "function") return await client.post(cleanSubPath, bodyObj);
    if (method === "PATCH" && typeof client.patch === "function") return await client.patch(cleanSubPath, bodyObj);
    if (typeof client.saFetch === "function") return await client.saFetch(cleanSubPath, options);
    if (typeof client.apiFetch === "function") return await client.apiFetch(cleanSubPath, options);
    if (typeof client.request === "function") return await client.request(cleanSubPath, options);
  } catch (err) {
    if (!/failed to fetch|networkerror/i.test(String(err?.message || ""))) {
      throw err;
    }
  }

  return directSuperAdminFetch(path, options);
}

const ROLE_META = {
  super_admin: {
    label: "Super Admin",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    avatar: "from-amber-500 to-orange-600",
  },
  admin: {
    label: "College Admin",
    badge: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
    avatar: "from-indigo-500 to-violet-600",
  },
  trainer: {
    label: "Trainer",
    badge: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    avatar: "from-cyan-500 to-blue-600",
  },
  learner: {
    label: "Student",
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
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const hasFetchedRef = useRef(false);
  const loadingRef = useRef(false);

  // Filters, Sorting & Pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("roll_asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection, Slide-Over Drawer & Modals
  const [drawerUserId, setDrawerUserId] = useState(null);
  const [checkedIds, setCheckedIds] = useState([]);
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
    if (Array.isArray(initialUsers) && initialUsers.length > 0) setUsers(initialUsers);
  }, [initialUsers]);

  useEffect(() => {
    if (Array.isArray(initialColleges) && initialColleges.length > 0) setColleges(initialColleges);
  }, [initialColleges]);

  useEffect(() => {
    if (Array.isArray(initialLogs) && initialLogs.length > 0) setLogs(initialLogs);
  }, [initialLogs]);

  const fetchDirectoryData = async (forceParentRefresh = false, silent = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    if (!silent) {
      setLoading(true);
      setFetchError("");
    }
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
        const overview = await saRequest("/api/super-admin/overview");
        setUsers(overview?.users || overview?.recent_registrations || []);
        setColleges(overview?.colleges || []);
        setLogs(overview?.recent_events || overview?.logs || []);
      }

      if (forceParentRefresh && onRefresh) onRefresh();
    } catch (err) {
      if (!silent) {
        setFetchError(err?.message || "Failed to load directory.");
      }
    } finally {
      loadingRef.current = false;
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    if (!initialUsers || initialUsers.length === 0) {
      fetchDirectoryData(false, false);
    }
  }, []);

  // Real-time auto-sync every 8s when tab is active + on window focus
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && !loadingRef.current) {
        fetchDirectoryData(false, true);
      }
    }, 8000);

    const onFocus = () => {
      if (!loadingRef.current) {
        fetchDirectoryData(false, true);
      }
    };
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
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
    const list = users.filter((u) => {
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

    return [...list].sort((a, b) => {
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "newest") return Number(b.id || 0) - Number(a.id || 0);
      const rA = extractStudentMeta(a).rollNo || "";
      const rB = extractStudentMeta(b).rollNo || "";
      return String(rA).localeCompare(String(rB), undefined, { numeric: true });
    });
  }, [users, roleFilter, collegeFilter, statusFilter, sortBy, search, collegeMap]);

  useEffect(() => {
    setPage(1);
    setCheckedIds([]);
  }, [search, roleFilter, collegeFilter, statusFilter, sortBy, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, page, pageSize]);

  const activeDrawerUser = useMemo(() => {
    if (!drawerUserId) return null;
    return users.find((u) => u.id === drawerUserId) || null;
  }, [drawerUserId, users]);

  const activeProfileLogs = useMemo(() => {
    if (!activeDrawerUser) return [];
    const targetEmail = (activeDrawerUser.email || "").toLowerCase();
    return logs
      .filter((ev) => (ev.actor_email || "").toLowerCase() === targetEmail)
      .slice(0, 6);
  }, [activeDrawerUser, logs]);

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
      const res = await saRequest(`/api/super-admin/users/${user.id}/toggle-active`, {
        method: "PATCH",
      });
      const nextStatus = typeof res?.is_active === "boolean" ? res.is_active : !user.is_active;
      setUsers((prev) =>
        prev.map((item) => (item.id === user.id ? { ...item, is_active: nextStatus } : item))
      );
    } catch (err) {
      alert(err?.message || "Failed to update user status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleBulkStatus = async (targetActive) => {
    const targets = filteredUsers.filter(
      (u) =>
        checkedIds.includes(u.id) &&
        u.role !== "super_admin" &&
        u.is_active !== targetActive
    );
    if (targets.length === 0) return;
    setBulkProcessing(true);
    try {
      for (const u of targets) {
        await saRequest(`/api/super-admin/users/${u.id}/toggle-active`, {
          method: "PATCH",
        });
      }
      const targetIdSet = new Set(targets.map((t) => t.id));
      setUsers((prev) =>
        prev.map((item) =>
          targetIdSet.has(item.id) ? { ...item, is_active: targetActive } : item
        )
      );
      setCheckedIds([]);
    } catch (err) {
      alert(err?.message || "Bulk status update failed.");
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      await saRequest("/api/super-admin/users/create", {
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
      await fetchDirectoryData(true, false);
    } catch (err) {
      setCreateError(err?.message || "Failed to create account.");
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = () => {
    const exportList =
      checkedIds.length > 0
        ? filteredUsers.filter((u) => checkedIds.includes(u.id))
        : filteredUsers;

    const headers = ["ID", "Name", "Email", "Roll No", "Role", "College", "Course", "Batch", "Status"];
    const rows = exportList.map((u) => {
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
    a.download = `documind_directory_${roleFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allPageChecked =
    paginatedUsers.length > 0 && paginatedUsers.every((u) => checkedIds.includes(u.id));

  const toggleSelectAllOnPage = () => {
    if (allPageChecked) {
      const pageSet = new Set(paginatedUsers.map((u) => u.id));
      setCheckedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set([...checkedIds, ...paginatedUsers.map((u) => u.id)]);
      setCheckedIds(Array.from(merged));
    }
  };

  const toggleRowCheck = (id, e) => {
    e.stopPropagation();
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const cardClass = dark
    ? "bg-[#0E1426]/95 border-slate-800/90 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const subSurface = dark ? "bg-[#080C18] border-slate-800" : "bg-slate-50 border-slate-200";
  const mutedText = dark ? "text-slate-400" : "text-slate-500";
  const dividerClass = dark ? "divide-slate-800/70" : "divide-slate-200/80";

  if (mode === "logs") {
    return (
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-400" />
              Immutable Security &amp; Audit Trail
            </h2>
            <p className={`text-xs ${mutedText}`}>
              Cryptographically logged authentication, role mutations, and tenant actions
            </p>
          </div>
          <button
            onClick={() => fetchDirectoryData(true, false)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium ${subSurface}`}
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

  const roleTabs = [
    { key: "all", label: "All Accounts", count: roleCounts.all, icon: Users },
    { key: "learner", label: "Students", count: roleCounts.learner, icon: GraduationCap },
    { key: "admin", label: "College Admins", count: roleCounts.admin, icon: Building2 },
    { key: "trainer", label: "Trainers", count: roleCounts.trainer, icon: UserCog },
  ];

  return (
    <div className="space-y-4">
      {/* Top Executive Header */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${cardClass}`}>
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">
            Global Identity &amp; Access Directory
          </h1>
          <p className={`text-xs mt-0.5 ${mutedText}`}>
            Centralized user governance across tenants — live sync active every 8s
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Bulk Upload Students
          </button>
          <button
            onClick={() => {
              setCreateError("");
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Provision User
          </button>
          <button
            onClick={handleExportCsv}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${subSurface}`}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => fetchDirectoryData(true, false)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${subSurface}`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Sync
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200 flex items-center justify-between gap-2">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => fetchDirectoryData(true, false)}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Segmented Role Tabs + Search & Filter Toolbar */}
      <div className={`rounded-2xl border p-3.5 space-y-3 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Role Segmented Tabs */}
          <div className={`inline-flex flex-wrap p-1 rounded-xl border ${subSurface}`}>
            {roleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = roleFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoleFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs"
                      : `${mutedText} hover:text-slate-200`
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : dark
                        ? "bg-slate-800 text-slate-300"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[260px]">
            <div className="relative flex-1 max-w-xs min-w-[180px]">
              <Search className={`h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, roll no, email..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs outline-none ${subSurface}`}
              />
            </div>

            <div className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs ${subSurface}`}>
              <SlidersHorizontal className={`h-3.5 w-3.5 ${mutedText}`} />
              <select
                value={collegeFilter}
                onChange={(e) => setCollegeFilter(e.target.value)}
                className="bg-transparent outline-none cursor-pointer"
              >
                <option value="all">All Institutions</option>
                {colleges.map((c) => (
                  <option key={c.college_id} value={c.college_id}>
                    {c.college_name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none cursor-pointer ${subSurface}`}
            >
              <option value="all">Status: All</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <div className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs ${subSurface}`}>
              <ArrowUpDown className={`h-3.5 w-3.5 ${mutedText}`} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent outline-none cursor-pointer"
              >
                <option value="roll_asc">Roll No.</option>
                <option value="name_asc">Name A–Z</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Floating Bulk Action Strip */}
        {checkedIds.length > 0 && (
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-600/15 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-indigo-300">
              <CheckSquare className="h-4 w-4" />
              <span>{checkedIds.length} accounts selected</span>
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                className="underline text-[11px] ml-2 cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
              >
                Export Selected
              </button>
              <button
                type="button"
                disabled={bulkProcessing}
                onClick={() => handleBulkStatus(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                Activate Selected
              </button>
              <button
                type="button"
                disabled={bulkProcessing}
                onClick={() => handleBulkStatus(false)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Suspend Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Aligned 6-Column Enterprise Data Table */}
      <div className={`rounded-2xl border overflow-hidden ${cardClass}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className={`border-b text-[11px] font-bold uppercase tracking-wider whitespace-nowrap ${
                  dark
                    ? "bg-[#080C18]/90 border-slate-800 text-slate-400"
                    : "bg-slate-50 border-slate-200 text-slate-500"
                }`}
              >
                <th className="py-3 pl-4 pr-2 w-9">
                  <button
                    type="button"
                    onClick={toggleSelectAllOnPage}
                    className="text-slate-400 hover:text-indigo-400 cursor-pointer"
                  >
                    {allPageChecked ? (
                      <CheckSquare className="h-4 w-4 text-indigo-400" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3">User &amp; Identity</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Institution &amp; Batch</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dividerClass}`}>
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`py-14 text-center ${mutedText}`}>
                    No accounts match your current filters.
                  </td>
                </tr>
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
                    (u.college_id
                      ? collegeMap[u.college_id] || `College #${u.college_id}`
                      : "Platform Global");
                  const isChecked = checkedIds.includes(u.id);

                  return (
                    <tr
                      key={u.id}
                      onClick={() => setDrawerUserId(u.id)}
                      className={`cursor-pointer transition ${
                        dark ? "hover:bg-slate-800/45" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 w-9" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => toggleRowCheck(u.id, e)}
                          className="text-slate-400 hover:text-indigo-400 cursor-pointer"
                        >
                          {isChecked ? (
                            <CheckSquare className="h-4 w-4 text-indigo-400" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-3 max-w-[270px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-9 w-9 rounded-xl bg-gradient-to-br ${roleInfo.avatar} text-white font-bold text-xs flex items-center justify-center shrink-0`}
                          >
                            {getInitials(u.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[13px] truncate">{u.name}</p>
                              {meta.rollNo && (
                                <span
                                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${
                                    dark
                                      ? "bg-[#080C18] border-slate-700 text-slate-300"
                                      : "bg-slate-100 border-slate-200 text-slate-700"
                                  }`}
                                >
                                  {meta.rollNo}
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] truncate ${mutedText}`}>{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md border text-[10px] font-bold uppercase whitespace-nowrap ${roleInfo.badge}`}
                        >
                          {roleInfo.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-semibold">{collegeLabel}</p>
                        {meta.course && (
                          <p className={`text-[11px] ${mutedText}`}>
                            {meta.course} {meta.batch ? `· ${meta.batch}` : ""}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                            u.is_active
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.is_active ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          {u.is_active ? "Active" : "Suspended"}
                        </span>
                      </td>

                      <td
                        className="py-3 pl-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerUserId(u.id)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${subSurface}`}
                          >
                            <Eye className="h-3.5 w-3.5 text-indigo-400" />
                            Inspect
                          </button>

                          {u.role !== "super_admin" && (
                            <button
                              type="button"
                              disabled={togglingId === u.id}
                              onClick={() => handleToggleStatus(u)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                                u.is_active
                                  ? "bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                                  : "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                              }`}
                            >
                              {u.is_active ? "Suspend" : "Activate"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div
          className={`px-4 py-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
            dark ? "border-slate-800 bg-[#080C18]/70" : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center gap-3">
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

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className={`px-2 py-1 rounded-lg border text-[11px] outline-none ${subSurface}`}
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${subSurface}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${subSurface}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* SLIDE-OVER PROFILE & SECURITY DRAWER */}
      {activeDrawerUser && (() => {
        const meta = extractStudentMeta(activeDrawerUser);
        const roleInfo = ROLE_META[activeDrawerUser.role] || {
          label: activeDrawerUser.role,
          badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
          avatar: "from-indigo-500 to-purple-600",
        };
        const collegeName =
          activeDrawerUser.college_name ||
          (activeDrawerUser.college_id
            ? collegeMap[activeDrawerUser.college_id] || `College #${activeDrawerUser.college_id}`
            : "Platform Global");

        return (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
            onClick={() => setDrawerUserId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md h-full border-l p-6 overflow-y-auto space-y-5 shadow-2xl ${cardClass}`}
            >
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-400">
                  <Sparkles className="h-4 w-4" />
                  Identity Inspector · #{activeDrawerUser.id}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerUserId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className={`rounded-2xl border p-4 flex items-center gap-4 ${subSurface}`}>
                <div
                  className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${roleInfo.avatar} text-white font-bold text-xl flex items-center justify-center shrink-0`}
                >
                  {getInitials(activeDrawerUser.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold truncate">{activeDrawerUser.name}</h2>
                  <p className={`text-xs truncate mt-0.5 ${mutedText}`}>{activeDrawerUser.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${roleInfo.badge}`}
                    >
                      {roleInfo.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        activeDrawerUser.is_active
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {activeDrawerUser.is_active ? "Active" : "Suspended"}
                    </span>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border divide-y text-xs ${subSurface} ${dividerClass}`}>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className={`flex items-center gap-2 ${mutedText}`}>
                    <Mail className="h-3.5 w-3.5" /> Email
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-medium truncate max-w-[200px]">
                      {activeDrawerUser.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeDrawerUser.email)}
                      className={`p-1 rounded hover:bg-slate-700/40 ${mutedText}`}
                    >
                      {copiedText === activeDrawerUser.email ? (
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
                      <Hash className="h-3.5 w-3.5" /> Roll No.
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold">{meta.rollNo}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(meta.rollNo)}
                        className={`p-1 rounded hover:bg-slate-700/40 ${mutedText}`}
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
                      <GraduationCap className="h-3.5 w-3.5" /> Program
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
                    <Shield className="h-3.5 w-3.5" /> Auth Provider
                  </span>
                  <span className="font-medium">
                    {activeDrawerUser.firebase_uid ? "Firebase + Neon DB" : "Neon PostgreSQL"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-indigo-400" />
                  Recent Security Events
                </h4>
                {activeProfileLogs.length === 0 ? (
                  <p className={`text-xs rounded-xl border p-3 ${subSurface} ${mutedText}`}>
                    No recent login or security events logged for this account.
                  </p>
                ) : (
                  <div className={`rounded-xl border divide-y text-xs ${subSurface} ${dividerClass}`}>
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

              {activeDrawerUser.role !== "super_admin" && (
                <button
                  type="button"
                  disabled={togglingId === activeDrawerUser.id}
                  onClick={() => handleToggleStatus(activeDrawerUser)}
                  className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    activeDrawerUser.is_active
                      ? "bg-rose-600 hover:bg-rose-500 text-white"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {activeDrawerUser.is_active ? (
                    <>
                      <UserX className="h-4 w-4" />
                      Suspend Account Access
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Activate Account Access
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* BULK UPLOAD STUDENTS MODAL */}
      {showUploadModal && (
        <UploadStudents
          colleges={colleges}
          dark={dark}
          isModal={true}
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => fetchDirectoryData(true, false)}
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
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${cardClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Provision College Admin / User</h3>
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
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${subSurface}`}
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
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${subSurface}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${subSurface}`}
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
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${subSurface}`}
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
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium ${subSurface}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {creating ? "Provisioning..." : "Create Account"}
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
