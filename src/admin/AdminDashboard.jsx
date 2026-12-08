import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Users,
  UploadCloud,
  Search,
  RefreshCw,
  LogOut,
  Building2,
  GraduationCap,
} from "lucide-react";
import UploadStudents from "../components/UploadStudents";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://documind-backend-84cf.onrender.com")
).replace(/\/$/, "");

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [collegeInfo, setCollegeInfo] = useState({ id: null, name: "" });
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadStudents = useCallback(async (email, queryText = "") => {
    if (!email) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ admin_email: email });
      if (queryText.trim()) params.set("search", queryText.trim());
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/students?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to fetch students.");
      setCollegeInfo({ id: data.college_id, name: data.college_name });
      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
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
      loadStudents(user.email, search);
    });
    return () => unsub();
  }, [navigate, loadStudents, search]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#0056D2] text-white flex items-center justify-center font-black">
            DM
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-none">
              DocuMind Institution Admin
            </h1>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5 text-[#0056D2]" />
              {collegeInfo.name || "Loading College..."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-medium text-slate-600">
            {adminUser?.email}
          </span>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-[#0056D2]" />
              Student Directory &amp; Batch Onboarding
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload full student Excel sheets or add students manually for {collegeInfo.name}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0056D2] hover:bg-[#0044A8] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" />
              Upload Students (Excel / Manual)
            </button>

            <button
              onClick={() => loadStudents(adminUser?.email, search)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students by name or email..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-[#0056D2] focus:outline-none"
              />
            </div>

            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#0056D2]" />
              Total Enrolled: <span className="text-slate-900">{students.length}</span>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-600 font-medium">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Roll Number</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Course &amp; Batch</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-semibold text-slate-900">{st.name}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{st.roll_number}</td>
                    <td className="py-3 px-3 text-slate-600">{st.email}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {st.course_name} {st.batch !== "—" ? `· Batch ${st.batch}` : ""}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          st.is_active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {st.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && students.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No students found yet. Click <strong>Upload Students (Excel / Manual)</strong> to onboard your first batch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <UploadStudents
        isModal={true}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => loadStudents(adminUser?.email, search)}
        dark={false}
        fixedCollegeId={collegeInfo.id}
        fixedCollegeName={collegeInfo.name}
        adminEmail={adminUser?.email}
      />
    </div>
  );
}