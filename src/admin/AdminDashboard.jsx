import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UploadCloud,
  Search,
  LogOut,
  UserCheck,
  UserX,
  Bell,
  Settings,
  ChevronDown,
} from "lucide-react";
import UploadStudents from "../components/UploadStudents";
import AdminOverviewView from "./AdminOverviewView";
import AdminStudentsView from "./AdminStudentsView";
import AdminBatchesView from "./AdminBatchesView";
import AdminSettingsView from "./AdminSettingsView";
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
  return "Manas Singh";
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [adminUser, setAdminUser] = useState(null);
  const [adminFullName, setAdminFullName] = useState("Manas Singh");
  const [collegeInfo, setCollegeInfo] = useState({ id: null, name: "" });
  const [students, setStudents] = useState([]);

  // Sync active tab directly with URL path (/admin/dashboard, /admin/students, /admin/batches, /admin/settings)
  const activeTab = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.endsWith("/students")) return "students";
    if (path.endsWith("/batches")) return "batches";
    if (path.endsWith("/settings")) return "settings";
    return "dashboard";
  }, [location.pathname]);

  const setActiveTab = useCallback(
    (tab) => {
      const target = tab === "dashboard" ? "/admin/dashboard" : `/admin/${tab}`;
      if (location.pathname !== target) {
        navigate(target);
      }
    },
    [location.pathname, navigate]
  );

  // Shared Filter Handoffs
  const [lang, setLang] = useState("en");
  const [directoryBatchFilter, setDirectoryBatchFilter] = useState("all");
  const [directoryStatusFilter, setDirectoryStatusFilter] = useState("all");
  const [directorySelectedId, setDirectorySelectedId] = useState(null);

  // UI & Modals
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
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

  const recentStudents = useMemo(() => students.slice(0, 5), [students]);

  const handleExportCsv = () => {
    const headers = ["Roll Number", "Name", "Email", "Course", "Batch", "College", "Status"];
    const rows = students.map((s) =>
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

  const openStudentsWithFilter = ({ batch = "all", status = "all", studentId = null }) => {
    setDirectoryBatchFilter(batch);
    setDirectoryStatusFilter(status);
    setDirectorySelectedId(studentId);
    setActiveTab("students");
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

          {/* Welcome Banner */}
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
              onClick={() => openStudentsWithFilter({ status: "all" })}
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
              onClick={() => openStudentsWithFilter({ status: "active" })}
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
              onClick={() => openStudentsWithFilter({ status: "suspended" })}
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

          {/* SEPARATE PAGE VIEWS */}
          {activeTab === "dashboard" && (
            <AdminOverviewView
              collegeDisplayName={collegeDisplayName}
              adminFullName={adminFullName}
              stats={stats}
              batchSummary={batchSummary}
              recentStudents={recentStudents}
              loading={loading}
              onSelectBatch={(batchKey) => openStudentsWithFilter({ batch: batchKey })}
              onSelectStudent={(studentId) => openStudentsWithFilter({ studentId })}
              onNavigateTab={setActiveTab}
              onOpenUpload={() => setUploadOpen(true)}
              onExportCsv={handleExportCsv}
              onRefresh={() => loadStudents(adminUser)}
            />
          )}

          {activeTab === "students" && (
            <AdminStudentsView
              students={students}
              batchSummary={batchSummary}
              collegeDisplayName={collegeDisplayName}
              loading={loading}
              togglingId={togglingId}
              initialBatchFilter={directoryBatchFilter}
              initialStatusFilter={directoryStatusFilter}
              initialSelectedStudentId={directorySelectedId}
              onToggleStatus={handleToggleStudentStatus}
              onRefresh={() => loadStudents(adminUser)}
            />
          )}

          {activeTab === "batches" && (
            <AdminBatchesView
              collegeDisplayName={collegeDisplayName}
              batchSummary={batchSummary}
              onSelectBatch={(batchKey) => openStudentsWithFilter({ batch: batchKey })}
              onOpenUpload={() => setUploadOpen(true)}
            />
          )}

          {activeTab === "settings" && (
            <AdminSettingsView
              collegeInfo={collegeInfo}
              collegeDisplayName={collegeDisplayName}
              adminFullName={adminFullName}
              adminEmail={adminUser?.email}
            />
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