import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Mail,
  Hash,
  Building2,
  GraduationCap,
  Calendar,
  Copy,
  Check,
  UserX,
  UserCheck,
  ArrowUpDown,
  Download,
  Send,
  CheckSquare,
  Square,
  SlidersHorizontal,
  X,
  Eye,
} from "lucide-react";

function getInitials(name) {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_TONES = [
  "bg-blue-50 text-blue-700 border-blue-200/80",
  "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  "bg-amber-50 text-amber-700 border-amber-200/80",
  "bg-cyan-50 text-cyan-700 border-cyan-200/80",
];

export default function AdminStudentsView({
  students,
  batchSummary,
  collegeDisplayName,
  loading,
  togglingId,
  initialBatchFilter = "all",
  initialStatusFilter = "all",
  initialSelectedStudentId = null,
  onToggleStatus,
  onRefresh,
}) {
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState(initialBatchFilter);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [emailDomainFilter, setEmailDomainFilter] = useState("all");
  const [sortBy, setSortBy] = useState("roll_asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [drawerStudentId, setDrawerStudentId] = useState(initialSelectedStudentId);
  const [checkedIds, setCheckedIds] = useState([]);
  const [copiedText, setCopiedText] = useState("");
  const [bulkProcessing, setBulkProcessing] = useState(false);

  useEffect(() => {
    setBatchFilter(initialBatchFilter);
  }, [initialBatchFilter]);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (initialSelectedStudentId) {
      setDrawerStudentId(initialSelectedStudentId);
    }
  }, [initialSelectedStudentId]);

  const handleCopy = (val) => {
    if (!val) return;
    navigator.clipboard?.writeText(String(val));
    setCopiedText(String(val));
    setTimeout(() => setCopiedText(""), 1600);
  };

  const filteredAndSortedStudents = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = students.filter((st) => {
      const course = st.course_name || "BCA";
      const batch = st.batch && st.batch !== "—" ? st.batch : "2025-28";
      const batchLabel = `${course} · ${batch}`;
      const email = (st.email || "").toLowerCase();

      if (batchFilter !== "all" && batchLabel !== batchFilter) return false;
      if (statusFilter === "active" && !st.is_active) return false;
      if (statusFilter === "suspended" && st.is_active) return false;
      if (emailDomainFilter === "institutional" && !email.endsWith("@student.documind.com")) {
        return false;
      }
      if (emailDomainFilter === "personal" && email.endsWith("@student.documind.com")) {
        return false;
      }

      if (!q) return true;
      return (
        (st.name || "").toLowerCase().includes(q) ||
        email.includes(q) ||
        (st.roll_number || "").toLowerCase().includes(q) ||
        batchLabel.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "roll_desc") {
        return String(b.roll_number || "").localeCompare(String(a.roll_number || ""), undefined, {
          numeric: true,
        });
      }
      if (sortBy === "newest") return Number(b.id || 0) - Number(a.id || 0);
      return String(a.roll_number || "").localeCompare(String(b.roll_number || ""), undefined, {
        numeric: true,
      });
    });
  }, [students, batchFilter, statusFilter, emailDomainFilter, sortBy, search]);

  useEffect(() => {
    setPage(1);
    setCheckedIds([]);
  }, [search, batchFilter, statusFilter, emailDomainFilter, sortBy, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedStudents.length / pageSize));
  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAndSortedStudents.slice(start, start + pageSize);
  }, [filteredAndSortedStudents, page, pageSize]);

  const drawerIndex = useMemo(() => {
    if (!drawerStudentId) return -1;
    return filteredAndSortedStudents.findIndex((s) => s.id === drawerStudentId);
  }, [drawerStudentId, filteredAndSortedStudents]);

  const activeDrawerStudent = drawerIndex >= 0 ? filteredAndSortedStudents[drawerIndex] : null;

  const stepDrawer = (delta) => {
    if (filteredAndSortedStudents.length === 0) return;
    const nextIdx =
      (drawerIndex + delta + filteredAndSortedStudents.length) %
      filteredAndSortedStudents.length;
    setDrawerStudentId(filteredAndSortedStudents[nextIdx].id);
  };

  const allPageChecked =
    paginatedStudents.length > 0 && paginatedStudents.every((st) => checkedIds.includes(st.id));

  const toggleSelectAllOnPage = () => {
    if (allPageChecked) {
      const pageIds = new Set(paginatedStudents.map((s) => s.id));
      setCheckedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([...checkedIds, ...paginatedStudents.map((s) => s.id)]);
      setCheckedIds(Array.from(merged));
    }
  };

  const toggleRowCheck = (id, e) => {
    e.stopPropagation();
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportSelectedCsv = () => {
    const targetList =
      checkedIds.length > 0
        ? filteredAndSortedStudents.filter((s) => checkedIds.includes(s.id))
        : filteredAndSortedStudents;

    const headers = ["Roll Number", "Name", "Email", "Course", "Batch", "College", "Status"];
    const rows = targetList.map((s) =>
      [
        s.roll_number || "",
        `"${(s.name || "").replace(/"/g, '""')}"`,
        s.email || "",
        s.course_name || "BCA",
        s.batch || "2025-28",
        `"${(collegeDisplayName || "").replace(/"/g, '""')}"`,
        s.is_active ? "Active" : "Suspended",
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collegeDisplayName.replace(/\s+/g, "_")}_${
      checkedIds.length > 0 ? "Selected" : "Filtered"
    }_Students.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkStatus = async (targetActive) => {
    const targets = filteredAndSortedStudents.filter(
      (s) => checkedIds.includes(s.id) && s.is_active !== targetActive
    );
    if (targets.length === 0) return;
    setBulkProcessing(true);
    try {
      for (const st of targets) {
        await onToggleStatus(st);
      }
      setCheckedIds([]);
    } finally {
      setBulkProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* ENTERPRISE FILTER & BATCH PILLS BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Batch Quick Pills */}
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
            <button
              type="button"
              onClick={() => setBatchFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                batchFilter === "all"
                  ? "bg-[#1D4ED8] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Students ({students.length})
            </button>
            {batchSummary.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => setBatchFilter(b.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  batchFilter === b.key
                    ? "bg-[#1D4ED8] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {b.key} ({b.total})
              </button>
            ))}
          </div>

          {/* Search & Dropdown Controls */}
          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[260px]">
            <div className="relative flex-1 max-w-xs min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, roll no, or email..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-800 focus:bg-white focus:border-[#1D4ED8] outline-none"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-700">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-semibold outline-none cursor-pointer"
              >
                <option value="all">Status: All</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <select
              value={emailDomainFilter}
              onChange={(e) => setEmailDomainFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Email: All</option>
              <option value="institutional">Roll ID Email</option>
              <option value="personal">Personal Gmail</option>
            </select>

            <div className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-700">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-semibold outline-none cursor-pointer"
              >
                <option value="roll_asc">Roll No.</option>
                <option value="name_asc">Name A–Z</option>
                <option value="newest">Newest</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportSelectedCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-blue-600" />
              Export
            </button>

            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
              title="Sync directory"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Floating Bulk Action Bar */}
        {checkedIds.length > 0 && (
          <div className="rounded-xl bg-[#EFF6FF] border border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#1E3A8A]">
              <CheckSquare className="h-4 w-4 text-[#1D4ED8]" />
              <span>{checkedIds.length} students selected</span>
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                className="text-[11px] font-semibold text-blue-600 underline ml-2 cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportSelectedCsv}
                className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold hover:bg-blue-50 cursor-pointer"
              >
                Export Selected CSV
              </button>
              <button
                type="button"
                disabled={bulkProcessing}
                onClick={() => handleBulkStatus(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
              >
                Activate Selected
              </button>
              <button
                type="button"
                disabled={bulkProcessing}
                onClick={() => handleBulkStatus(false)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
              >
                Suspend Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FULL-WIDTH INSTITUTIONAL DATA TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-4 pr-2 w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAllOnPage}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {allPageChecked ? (
                      <CheckSquare className="h-4 w-4 text-[#1D4ED8]" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-3">Student &amp; Email</th>
                <th className="py-3.5 px-3">Roll Number</th>
                <th className="py-3.5 px-3">Program &amp; Batch</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    {loading
                      ? "Syncing institutional database..."
                      : "No students match your current filter."}
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((st, idx) => {
                  const isChecked = checkedIds.includes(st.id);
                  const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];

                  return (
                    <tr
                      key={st.id}
                      onClick={() => setDrawerStudentId(st.id)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition"
                    >
                      <td className="py-3.5 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => toggleRowCheck(st.id, e)}
                          className="text-slate-400 hover:text-blue-600 cursor-pointer"
                        >
                          {isChecked ? (
                            <CheckSquare className="h-4 w-4 text-[#1D4ED8]" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-9 w-9 rounded-xl border font-extrabold text-xs flex items-center justify-center shrink-0 ${avatarTone}`}
                          >
                            {getInitials(st.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[13px] text-slate-900 truncate">
                              {st.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{st.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          {st.roll_number || "—"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[11px]">
                          {st.course_name || "BCA"}{" "}
                          {st.batch && st.batch !== "—" ? `· ${st.batch}` : "· 2025-28"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            st.is_active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              : "bg-rose-50 text-rose-700 border border-rose-200/70"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              st.is_active ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {st.is_active ? "Active" : "Suspended"}
                        </span>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerStudentId(st.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-blue-600" />
                            Inspect
                          </button>

                          <button
                            type="button"
                            disabled={togglingId === st.id}
                            onClick={() => onToggleStatus(st)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              st.is_active
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {st.is_active ? "Suspend" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 border-t border-slate-200/80 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span>
              Showing{" "}
              <strong className="text-slate-900">
                {filteredAndSortedStudents.length === 0 ? 0 : (page - 1) * pageSize + 1}
              </strong>
              –
              <strong className="text-slate-900">
                {Math.min(page * pageSize, filteredAndSortedStudents.length)}
              </strong>{" "}
              of <strong className="text-slate-900">{filteredAndSortedStudents.length}</strong>
            </span>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value={12}>12 rows</option>
              <option value={25}>25 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2.5 font-bold text-slate-800">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* SLIDE-OVER STUDENT RECORD DRAWER */}
      {activeDrawerStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex justify-end"
          onClick={() => setDrawerStudentId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white border-l border-slate-200 p-6 overflow-y-auto space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                <ShieldCheck className="h-4 w-4" />
                Student Record · #{activeDrawerStudent.id}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepDrawer(-1)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                  title="Previous student"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepDrawer(1)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                  title="Next student"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerStudentId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 ml-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF]/70 p-4 flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-sm">
                {getInitials(activeDrawerStudent.name)}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-900 truncate">
                  {activeDrawerStudent.name}
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {activeDrawerStudent.email}
                </p>
                <span
                  className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    activeDrawerStudent.is_active
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {activeDrawerStudent.is_active ? "● Verified Active" : "● Access Suspended"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopy(activeDrawerStudent.roll_number || activeDrawerStudent.id)
                }
                className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedText ===
                String(activeDrawerStudent.roll_number || activeDrawerStudent.id) ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
                Copy Roll
              </button>

              <button
                type="button"
                onClick={() => handleCopy(activeDrawerStudent.email)}
                className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedText === activeDrawerStudent.email ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                )}
                Copy Email
              </button>

              <a
                href={`mailto:${activeDrawerStudent.email}`}
                className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#1D4ED8] flex items-center justify-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                Email
              </a>
            </div>

            <div className="rounded-2xl border border-slate-200/90 divide-y divide-slate-100 text-xs">
              <div className="p-3.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Hash className="h-3.5 w-3.5 text-slate-400" /> University Roll No.
                </span>
                <span className="font-mono font-extrabold text-slate-900">
                  {activeDrawerStudent.roll_number || "Not Assigned"}
                </span>
              </div>

              <div className="p-3.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" /> Institution
                </span>
                <span className="font-extrabold text-slate-900">{collegeDisplayName}</span>
              </div>

              <div className="p-3.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <GraduationCap className="h-3.5 w-3.5 text-slate-400" /> Program
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1D4ED8] font-bold">
                  {activeDrawerStudent.course_name || "BCA"}
                </span>
              </div>

              <div className="p-3.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" /> Academic Batch
                </span>
                <span className="font-bold text-slate-800">
                  {activeDrawerStudent.batch && activeDrawerStudent.batch !== "—"
                    ? activeDrawerStudent.batch
                    : "2025–28"}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={togglingId === activeDrawerStudent.id}
              onClick={() => onToggleStatus(activeDrawerStudent)}
              className={`w-full py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                activeDrawerStudent.is_active
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              {activeDrawerStudent.is_active ? (
                <>
                  <UserX className="h-4 w-4" />
                  Suspend Student Access
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  Restore Student Access
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}