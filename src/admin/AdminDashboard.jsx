import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  UploadCloud,
  Search,
  RefreshCw,
  LogOut,
  Building2,
  Download,
  Copy,
  Check,
  UserCheck,
  UserX,
  Mail,
  Hash,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Bell,
  Settings,
  Sparkles,
  FileSpreadsheet,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  ArrowUpRight,
  Clock,
  Layers,
} from "lucide-react";
import UploadStudents from "../components/UploadStudents";
import ashokaLogo from "../assets/ashoka.png";
import documindLogo from "../assets/logo.png";
import IndiaLogo from "../assets/India Logo.png";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://documind-backend-84cf.onrender.com")
).replace(/\/$/, "");

function getInitials(name) {
  if (!name) return "MS";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function resolveHumanAdminName(firebaseUser, apiAdminName, firestoreName) {
  const candidates = [firestoreName, apiAdminName, firebaseUser?.displayName];
  for (const cand of candidates) {
    if (cand && typeof cand === "string" && cand.trim() && !cand.includes("@")) {
      return cand.trim();
    }
  }
  const email = (firebaseUser?.email || "").toLowerCase();
  if (email === "mstechsolutionshub@gmail.com" || email === "manassingh1509@gmail.com") {
    return "Manas Singh";
  }
  return "Manas Singh";
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [adminFullName, setAdminFullName] = useState("Manas Singh");
  const [collegeInfo, setCollegeInfo] = useState({ id: null, name: "" });
  const [students, setStudents] = useState([]);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" | "students" | "batches" | "settings"
  const [lang, setLang] = useState("en");
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // UI & Modals
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [copiedText, setCopiedText] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  const loadStudents = useCallback(async (userObj) => {
    const email = userObj?.email;
    if (!email) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ admin_email: email });
      const [apiRes, userSnap] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/api/auth/admin/students?${params.toString()}`),
        userObj?.uid ? getDoc(doc(db, "users", userObj.uid)) : Promise.resolve(null),
      ]);

      let firestoreName = "";
      if (userSnap.status === "fulfilled" && userSnap.value?.exists?.()) {
        firestoreName = userSnap.value.data()?.name || userSnap.value.data()?.fullName || "";
      }

      if (apiRes.status === "fulfilled") {
        const res = apiRes.value;
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to fetch students.");

        setCollegeInfo({
          id: data.college_id,
          name: data.college_name || "KIOT Kanpur",
        });
        setStudents(data.students || []);
        setAdminFullName(resolveHumanAdminName(userObj, data.admin_name, firestoreName));
      } else {
        throw apiRes.reason || new Error("Unable to connect to institutional server.");
      }
    } catch (err) {
      setError(err.message);
      setAdminFullName(resolveHumanAdminName(userObj, "", ""));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user?.email) {
        navigate("/login");
        return;
      }
      setAdminUser(user);
      loadStudents(user);
    });
    return () => unsub();
  }, [navigate, loadStudents]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const handleCopy = (val) => {
    if (!val) return;
    navigator.clipboard?.writeText(String(val));
    setCopiedText(String(val));
    setTimeout(() => setCopiedText(""), 1600);
  };

  const handleToggleStudentStatus = async (student) => {
    if (!student || !adminUser?.email) return;
    setTogglingId(student.id);
    try {
      const nextStatus = !student.is_active;
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/students/${student.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_email: adminUser.email,
          is_active: nextStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Failed to update student status.");
      setStudents((prev) =>
        prev.map((s) => (s.id === student.id ? { ...s, is_active: nextStatus } : s))
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const batchSummary = useMemo(() => {
    const map = {};
    students.forEach((s) => {
      const course = s.course_name || "BCA";
      const batch = s.batch && s.batch !== "—" ? s.batch : "2025-28";
      const key = `${course} · ${batch}`;
      if (!map[key]) {
        map[key] = { key, course, batch, total: 0, active: 0 };
      }
      map[key].total += 1;
      if (s.is_active) map[key].active += 1;
    });
    return Object.values(map);
  }, [students]);

  const stats = useMemo(() => {
    const total = students.length;
    const active = students.filter((s) => s.is_active).length;
    const suspended = total - active;
    return { total, active, suspended, batches: batchSummary.length };
  }, [students, batchSummary]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      const course = st.course_name || "BCA";
      const batch = st.batch && st.batch !== "—" ? st.batch : "2025-28";
      const batchLabel = `${course} · ${batch}`;

      if (batchFilter !== "all" && batchLabel !== batchFilter) return false;
      if (statusFilter === "active" && !st.is_active) return false;
      if (statusFilter === "suspended" && st.is_active) return false;

      if (!q) return true;
      return (
        (st.name || "").toLowerCase().includes(q) ||
        (st.email || "").toLowerCase().includes(q) ||
        (st.roll_number || "").toLowerCase().includes(q) ||
        batchLabel.toLowerCase().includes(q)
      );
    });
  }, [students, batchFilter, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [search, batchFilter, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, page, pageSize]);

  const activeProfile = useMemo(() => {
    if (selectedStudentId) {
      const found = students.find((s) => s.id === selectedStudentId);
      if (found) return found;
    }
    return paginatedStudents[0] || filteredStudents[0] || null;
  }, [selectedStudentId, students, paginatedStudents, filteredStudents]);

  const recentStudents = useMemo(() => {
    return [...students].slice(0, 5);
  }, [students]);

  const handleExportCsv = () => {
    const headers = ["Roll Number", "Name", "Email", "Course", "Batch", "College", "Status"];
    const rows = filteredStudents.map((s) =>
      [
        s.roll_number || "",
        `"${(s.name || "").replace(/"/g, '""')}"`,
        s.email || "",
        s.course_name || "BCA",
        s.batch || "2025-28",
        `"${(collegeInfo.name || "").replace(/"/g, '""')}"`,
        s.is_active ? "Active" : "Suspended",
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(collegeInfo.name || "Institution").replace(/\s+/g, "_")}_Students.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const collegeDisplayName = collegeInfo.name || "KIOT Kanpur";
  const displayUpperName = adminFullName.toUpperCase();

  const navItems = [
    {
      id: "dashboard",
      label: lang === "hi" ? "डैशबोर्ड" : "Dashboard",
      icon: LayoutDashboard,
    },
    {
      id: "students",
      label: lang === "hi" ? "छात्र निर्देशिका" : "Students Directory",
      icon: Users,
      badge: stats.total,
    },
    {
      id: "batches",
      label: lang === "hi" ? "कोर्स और बैच" : "Courses & Batches",
      icon: BookOpen,
      badge: stats.batches,
    },
    {
      id: "settings",
      label: lang === "hi" ? "संस्थान सेटिंग्स" : "Institution Settings",
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-800 flex flex-col font-sans">
      {/* 1. Top Government of India Utility Strip */}
      <div className="bg-[#F8FAFC] border-b border-gray-200 text-[10px] sm:text-[12px] font-medium py-1.5 px-4 sm:px-8 flex justify-between items-center text-slate-600 shrink-0 z-50">
        <div className="flex items-center gap-2">
          <img src={IndiaLogo} alt="Government of India" className="h-4 md:h-5 object-contain" />
          <span>
            <span className="hidden sm:inline">
              Government of India <span className="mx-2 text-slate-300">|</span>
            </span>
            भारत सरकार
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`cursor-pointer ${
              lang === "en" ? "font-bold text-slate-900" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            English
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={`cursor-pointer ${
              lang === "hi" ? "font-bold text-slate-900" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* 2. Institutional Brand Header */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5 pr-4 border-r border-slate-200">
            <img
              src={ashokaLogo}
              alt="Satyameva Jayate"
              className="h-8 sm:h-10 md:h-11 object-contain"
            />
            <div className="hidden md:block leading-tight">
              <p className="text-[11px] font-bold text-slate-900">Ministry of Statistics &amp;</p>
              <p className="text-[11px] font-bold text-slate-900">Programme Implementation</p>
              <p className="text-[10px] text-slate-500">Government of India</p>
            </div>
          </div>

          {/* DocuMind Brand Logo */}
          <div
            onClick={() => setActiveTab("dashboard")}
            className="flex items-center gap-3 cursor-pointer"
          >
            <img src={documindLogo} alt="DocuMind" className="w-9 h-9 object-contain" />
            <div className="leading-tight">
              <h1 className="text-[16px] font-black text-blue-900">DocuMind</h1>
              <p className="text-[11px] text-gray-500 font-medium">Learn • Understand • Grow</p>
            </div>
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            title="Search students"
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 transition cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => loadStudents(adminUser)}
            title="Sync live institutional roster"
            className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 transition cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            <span className="h-2 w-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
          </button>

          {/* Actual Admin Name & College Role Pill */}
          <div className="relative pl-2 border-l border-slate-200">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((o) => !o)}
              className="flex items-center gap-2.5 cursor-pointer py-1 px-1.5 rounded-xl hover:bg-slate-50 transition"
            >
              <div className="h-9 w-9 rounded-full bg-[#1E3A8A] text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                {getInitials(adminFullName)}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-extrabold text-slate-900 tracking-wide">
                  {displayUpperName}
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  {collegeDisplayName} Admin
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
            </button>

            {profileMenuOpen && (
              <div
                onMouseLeave={() => setProfileMenuOpen(false)}
                className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-slate-200 shadow-lg p-3 z-50 space-y-2 text-xs"
              >
                <div className="px-2 py-1.5 border-b border-slate-100">
                  <p className="font-bold text-slate-900">{adminFullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{adminUser?.email}</p>
                  <p className="text-[10px] font-semibold text-blue-700 mt-1">
                    {collegeDisplayName} · College Admin
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setActiveTab("settings");
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-2"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Institution Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 3. Body Shell: Left Sidebar + Main Workspace */}
      <div className="flex-1 flex">
        {/* Left Navigation Sidebar */}
        <aside className="w-60 bg-white border-r border-slate-200 hidden lg:flex flex-col justify-between py-5 px-3 shrink-0">
          <div className="space-y-1">
            <div className="px-3 pb-3 mb-2 border-b border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Institution Console
              </p>
              <p className="text-xs font-extrabold text-slate-800 truncate mt-0.5">
                {collegeDisplayName}
              </p>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? "text-[#1D4ED8]" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition cursor-pointer"
            >
              <UploadCloud className="h-4 w-4 text-slate-400" />
              <span>{lang === "hi" ? "छात्र अपलोड करें" : "Bulk Student Upload"}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-1">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>{lang === "hi" ? "लॉगआउट" : "Logout"}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Canvas */}
        <main className="flex-1 p-5 sm:p-7 max-w-[1380px] mx-auto w-full space-y-6">
          {/* Mobile Tab Bar */}
          <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 ${
                  activeTab === item.id
                    ? "bg-[#1D4ED8] text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Welcome Banner with Actual College Name + Admin */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {lang === "hi"
                  ? `वापसी पर स्वागत है, ${collegeDisplayName} एडमिन! 👋`
                  : `Welcome back, ${collegeDisplayName} Admin! 👋`}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {lang === "hi"
                  ? `${collegeDisplayName} के छात्र बैच, नामांकन स्थिति और प्रशासनिक नियंत्रण।`
                  : `Manage enrolled student batches, access control, and academic records for ${collegeDisplayName}.`}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-800">{formattedDate}</p>
                <p className="text-[11px] font-semibold text-blue-700 mt-0.5">
                  {collegeDisplayName} • Admin Portal
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-semibold">
                <span className="h-2 w-2 rounded-full bg-[#6366F1]" />
                Live Connected
              </span>
            </div>
          </div>

          {/* 4 Pastel-Icon KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => {
                setStatusFilter("all");
                setActiveTab("students");
              }}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-blue-300 transition cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="h-5 w-5" />
                </div>
                <span className="text-2xl font-extrabold text-slate-900">{stats.total}</span>
              </div>
              <p className="text-xs font-semibold text-slate-600 mt-4">Total Enrolled Students</p>
            </div>

            <div
              onClick={() => {
                setStatusFilter("active");
                setActiveTab("students");
              }}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-emerald-300 transition cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <UserCheck className="h-5 w-5" />
                </div>
                <span className="text-2xl font-extrabold text-slate-900">{stats.active}</span>
              </div>
              <p className="text-xs font-semibold text-slate-600 mt-4">Active Accounts</p>
            </div>

            <div
              onClick={() => setActiveTab("batches")}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-amber-300 transition cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <BookOpen className="h-5 w-5" />
                </div>
                <span className="text-2xl font-extrabold text-slate-900">{stats.batches}</span>
              </div>
              <p className="text-xs font-semibold text-slate-600 mt-4">Course Batches</p>
            </div>

            <div
              onClick={() => {
                setStatusFilter("suspended");
                setActiveTab("students");
              }}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-purple-300 transition cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <UserX className="h-5 w-5" />
                </div>
                <span className="text-2xl font-extrabold text-slate-900">{stats.suspended}</span>
              </div>
              <p className="text-xs font-semibold text-slate-600 mt-4">Suspended Access</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* TAB 1: CLEAN EXECUTIVE DASHBOARD OVERVIEW */}
          {activeTab === "dashboard" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 4 Cols: Course & Batch Distribution */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-blue-600" />
                      Batch Enrollment Health
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("batches")}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  {batchSummary.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">
                      No batches onboarded yet.
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {batchSummary.map((b) => {
                        const pct = b.total > 0 ? Math.round((b.active / b.total) * 100) : 0;
                        return (
                          <div
                            key={b.key}
                            onClick={() => {
                              setBatchFilter(b.key);
                              setActiveTab("students");
                            }}
                            className="p-3.5 rounded-xl border border-slate-100 bg-[#F8FAFC] hover:border-blue-300 cursor-pointer transition space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-extrabold text-slate-900">
                                {b.course} · Batch {b.batch}
                              </p>
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                {pct}% Active
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full bg-[#1D4ED8] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {b.active} of {b.total} students active
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Institution</span>
                    <span className="font-bold text-slate-900">{collegeDisplayName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Admin Controller</span>
                    <span className="font-semibold text-slate-800">{adminFullName}</span>
                  </div>
                </div>
              </div>

              {/* Center 5 Cols: Recent Enrolled Students Preview */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      Recent Enrolled Students
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("students")}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Open Directory ({stats.total})
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {recentStudents.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">
                      No students enrolled yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {recentStudents.map((st) => (
                        <div
                          key={st.id}
                          onClick={() => {
                            setSelectedStudentId(st.id);
                            setActiveTab("students");
                          }}
                          className="py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50 px-2 rounded-xl cursor-pointer transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#1D4ED8] font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(st.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{st.name}</p>
                              <p className="text-[11px] text-slate-500 font-mono truncate">
                                {st.roll_number || st.email}
                              </p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0">
                            {st.course_name || "BCA"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("students")}
                  className="w-full py-2.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100/80 text-[#1D4ED8] text-xs font-bold transition cursor-pointer"
                >
                  Inspect All {stats.total} Student Profiles →
                </button>
              </div>

              {/* Right 3 Cols: Admin Control Actions */}
              <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  Admin Controls
                </h3>

                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition cursor-pointer"
                >
                  <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <UploadCloud className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Onboard Students</p>
                    <p className="text-[11px] text-slate-500">Excel, Paste or Manual</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition cursor-pointer"
                >
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Export Roster CSV</p>
                    <p className="text-[11px] text-slate-500">Download full batch</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loadStudents(adminUser)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition cursor-pointer"
                >
                  <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Sync Database</p>
                    <p className="text-[11px] text-slate-500">Refresh Neon &amp; Auth</p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: DEDICATED 2-PANEL STUDENT DIRECTORY + PROFILE INSPECTOR */}
          {activeTab === "students" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* LEFT (7/12): Search, Filter & Paginated List */}
              <div className="xl:col-span-7 space-y-3.5">
                <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search student name, roll no, or email..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-blue-500 outline-none"
                    />
                  </div>

                  <select
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none"
                  >
                    <option value="all">All Batches</option>
                    {batchSummary.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.key}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>

                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none"
                  >
                    <option value={8}>8 / page</option>
                    <option value={15}>15 / page</option>
                    <option value={30}>30 / page</option>
                  </select>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                  <div className="divide-y divide-slate-100">
                    {paginatedStudents.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        {loading
                          ? "Loading enrolled students..."
                          : "No students match your current filter."}
                      </div>
                    ) : (
                      paginatedStudents.map((st) => {
                        const isSelected = activeProfile?.id === st.id;
                        return (
                          <div
                            key={st.id}
                            onClick={() => setSelectedStudentId(st.id)}
                            className={`p-4 cursor-pointer transition flex items-center justify-between gap-3 ${
                              isSelected
                                ? "bg-[#EFF6FF]/80 border-l-4 border-l-[#1D4ED8]"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#1D4ED8] border border-blue-100 font-bold text-xs flex items-center justify-center shrink-0">
                                {getInitials(st.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-[13px] text-slate-900 truncate">
                                  {st.name}
                                </p>
                                <p className="text-xs text-slate-500 truncate mt-0.5">{st.email}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                                  {st.roll_number && (
                                    <span className="font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                                      {st.roll_number}
                                    </span>
                                  )}
                                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                                    {st.course_name || "BCA"}{" "}
                                    {st.batch && st.batch !== "—" ? `· ${st.batch}` : "· 2025-28"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  st.is_active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    st.is_active ? "bg-emerald-500" : "bg-rose-500"
                                  }`}
                                />
                                {st.is_active ? "Active" : "Suspended"}
                              </span>
                              <span className="text-[11px] text-blue-600 font-semibold">
                                {isSelected ? "Viewing Profile →" : "View Profile"}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Pagination Footer */}
                  <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Showing{" "}
                      <strong className="text-slate-800">
                        {filteredStudents.length === 0 ? 0 : (page - 1) * pageSize + 1}
                      </strong>
                      –
                      <strong className="text-slate-800">
                        {Math.min(page * pageSize, filteredStudents.length)}
                      </strong>{" "}
                      of <strong className="text-slate-800">{filteredStudents.length}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="px-2 font-semibold text-slate-700">
                        {page} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT (5/12): STICKY STUDENT PROFILE CARD */}
              <div className="xl:col-span-5 xl:sticky xl:top-20 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
                {!activeProfile ? (
                  <div className="py-16 text-center text-xs text-slate-400">
                    Select any student from the directory to view their profile.
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600">
                        <ShieldCheck className="h-4 w-4" />
                        Student Profile Card
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        ID #{activeProfile.id}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-[#1E3A8A] text-white font-bold text-lg flex items-center justify-center shrink-0">
                        {getInitials(activeProfile.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-extrabold text-slate-900 truncate">
                          {activeProfile.name}
                        </h3>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {activeProfile.email}
                        </p>
                        <span
                          className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            activeProfile.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {activeProfile.is_active ? "Active Student" : "Suspended"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100 text-xs">
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Mail className="h-3.5 w-3.5" /> Email
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-slate-800 truncate max-w-[190px]">
                            {activeProfile.email}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(activeProfile.email)}
                            className="p-1 rounded hover:bg-slate-100 text-slate-400"
                          >
                            {copiedText === activeProfile.email ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Hash className="h-3.5 w-3.5" /> Roll Number
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-800">
                            {activeProfile.roll_number || "—"}
                          </span>
                          {activeProfile.roll_number && (
                            <button
                              type="button"
                              onClick={() => handleCopy(activeProfile.roll_number)}
                              className="p-1 rounded hover:bg-slate-100 text-slate-400"
                            >
                              {copiedText === activeProfile.roll_number ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Building2 className="h-3.5 w-3.5" /> Institution
                        </span>
                        <span className="font-bold text-slate-900">{collegeDisplayName}</span>
                      </div>

                      <div className="p-3.5 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-500">
                          <GraduationCap className="h-3.5 w-3.5" /> Course
                        </span>
                        <span className="font-semibold text-slate-800">
                          {activeProfile.course_name || "BCA"}
                        </span>
                      </div>

                      <div className="p-3.5 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Calendar className="h-3.5 w-3.5" /> Batch
                        </span>
                        <span className="font-semibold text-slate-800">
                          {activeProfile.batch && activeProfile.batch !== "—"
                            ? activeProfile.batch
                            : "2025–28"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={togglingId === activeProfile.id}
                      onClick={() => handleToggleStudentStatus(activeProfile)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        activeProfile.is_active
                          ? "bg-rose-600 hover:bg-rose-700 text-white"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }`}
                    >
                      {activeProfile.is_active ? (
                        <>
                          <UserX className="h-4 w-4" />
                          Suspend Student Access
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-4 w-4" />
                          Activate Student Access
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: COURSES & BATCHES */}
          {activeTab === "batches" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {collegeDisplayName} — Courses &amp; Academic Batches
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any batch card to filter and manage its enrolled students
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <UploadCloud className="h-4 w-4" />
                  Onboard New Batch
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {batchSummary.map((b) => {
                  const pct = b.total > 0 ? Math.round((b.active / b.total) * 100) : 0;
                  return (
                    <div
                      key={b.key}
                      onClick={() => {
                        setBatchFilter(b.key);
                        setActiveTab("students");
                      }}
                      className="p-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:border-blue-400 hover:bg-white cursor-pointer transition space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D4ED8] text-xs font-extrabold">
                          {b.course}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700">
                          {pct}% Active
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          Academic Batch {b.batch}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {collegeDisplayName}
                        </p>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs font-bold text-blue-600 pt-1">
                        {b.active} / {b.total} Students Active →
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: INSTITUTION SETTINGS */}
          {activeTab === "settings" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs max-w-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Institution Profile &amp; Governance Settings
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    Verified tenant configuration for {collegeDisplayName}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                  Active Tenant
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Institution Name</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {collegeDisplayName}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Tenant ID</p>
                  <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">
                    #{collegeInfo.id || 1}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Assigned Admin Name</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">{adminFullName}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Admin Login Email</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">
                    {adminUser?.email}
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* BULK UPLOAD MODAL */}
      {uploadOpen && (
        <UploadStudents
          isModal={true}
          onClose={() => setUploadOpen(false)}
          onSuccess={() => loadStudents(adminUser)}
          dark={false}
          fixedCollegeId={collegeInfo.id}
          fixedCollegeName={collegeDisplayName}
          adminEmail={adminUser?.email}
        />
      )}
    </div>
  );
}