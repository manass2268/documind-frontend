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
  Sparkles,
  ExternalLink,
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
  const [emailDomainFilter, setEmailDomainFilter] = useState("all"); // "all" | "institutional" | "personal"
  const [sortBy, setSortBy] = useState("roll_asc"); // "roll_asc" | "roll_desc" | "name_asc" | "newest"
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [selectedStudentId, setSelectedStudentId] = useState(initialSelectedStudentId);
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
      setSelectedStudentId(initialSelectedStudentId);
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
      if (sortBy === "name_asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "roll_desc") {
        return String(b.roll_number || "").localeCompare(String(a.roll_number || ""), undefined, {
          numeric: true,
        });
      }
      if (sortBy === "newest") {
        return Number(b.id || 0) - Number(a.id || 0);
      }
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

  const activeProfileIndex = useMemo(() => {
    if (selectedStudentId) {
      const idx = filteredAndSortedStudents.findIndex((s) => s.id === selectedStudentId);
      if (idx !== -1) return idx;
    }
    return filteredAndSortedStudents.length > 0 ? 0 : -1;
  }, [selectedStudentId, filteredAndSortedStudents]);

  const activeProfile =
    activeProfileIndex >= 0 ? filteredAndSortedStudents[activeProfileIndex] : null;

  const stepProfile = (delta) => {
    if (filteredAndSortedStudents.length === 0) return;
    const nextIdx =
      (activeProfileIndex + delta + filteredAndSortedStudents.length) %
      filteredAndSortedStudents.length;
    const nextStudent = filteredAndSortedStudents[nextIdx];
    setSelectedStudentId(nextStudent.id);
    const targetPage = Math.floor(nextIdx / pageSize) + 1;
    if (targetPage !== page) setPage(targetPage);
  };

  const allPageChecked =
    paginatedStudents.length > 0 &&
    paginatedStudents.every((st) => checkedIds.includes(st.id));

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
      {/* ENTERPRISE COMMAND & FILTER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, roll number, or email ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-500/10 outline-none transition"
            />
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-700">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="bg-transparent font-semibold outline-none cursor-pointer"
              >
                <option value="all">All Batches</option>
                {batchSummary.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.key}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Status: All</option>
              <option value="active">Status: Active</option>
              <option value="suspended">Status: Suspended</option>
            </select>

            <select
              value={emailDomainFilter}
              onChange={(e) => setEmailDomainFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Email: All Types</option>
              <option value="institutional">Institutional ID</option>
              <option value="personal">Personal Gmail</option>
            </select>

            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-700">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-semibold outline-none cursor-pointer"
              >
                <option value="roll_asc">Roll No. (Asc)</option>
                <option value="roll_desc">Roll No. (Desc)</option>
                <option value="name_asc">Name (A → Z)</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportSelectedCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer"
              title="Export filtered list to CSV"
            >
              <Download className="h-3.5 w-3.5 text-blue-600" />
              Export
            </button>

            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Sync directory"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* FLOATING BULK SELECTION ACTION STRIP */}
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

      {/* 2-COLUMN ENTERPRISE WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT (7/12): STRUCTURED ENTERPRISE ROSTER GRID */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          {/* Table Header Strip */}
          <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200/80 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSelectAllOnPage}
                className="text-slate-400 hover:text-blue-600 transition cursor-pointer"
                title="Select all on page"
              >
                {allPageChecked ? (
                  <CheckSquare className="h-4 w-4 text-[#1D4ED8]" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
              </button>
              <span>Student &amp; Email</span>
            </div>
            <div className="flex items-center gap-8 pr-2">
              <span className="hidden sm:inline">Roll &amp; Batch</span>
              <span>Status</span>
            </div>
          </div>

          {/* Roster Rows */}
          <div className="divide-y divide-slate-100">
            {paginatedStudents.length === 0 ? (
              <div className="py-16 text-center space-y-1">
                <p className="text-sm font-bold text-slate-700">No matching students found</p>
                <p className="text-xs text-slate-400">
                  {loading
                    ? "Syncing institutional database..."
                    : "Try clearing search terms or switching batch filters."}
                </p>
              </div>
            ) : (
              paginatedStudents.map((st, idx) => {
                const isSelected = activeProfile?.id === st.id;
                const isChecked = checkedIds.includes(st.id);
                const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];

                return (
                  <div
                    key={st.id}
                    onClick={() => setSelectedStudentId(st.id)}
                    className={`px-4 py-3.5 cursor-pointer transition flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-[#EFF6FF]/75 border-l-4 border-l-[#1D4ED8]"
                        : "hover:bg-slate-50/90 border-l-4 border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => toggleRowCheck(st.id, e)}
                        className="text-slate-400 hover:text-blue-600 shrink-0 cursor-pointer"
                      >
                        {isChecked ? (
                          <CheckSquare className="h-4 w-4 text-[#1D4ED8]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      <div
                        className={`h-10 w-10 rounded-xl border font-extrabold text-xs flex items-center justify-center shrink-0 ${avatarTone}`}
                      >
                        {getInitials(st.name)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-[13px] text-slate-900 truncate">{st.name}</p>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{st.email}</p>
                        <div className="flex sm:hidden flex-wrap items-center gap-1.5 mt-1.5 text-[10px]">
                          {st.roll_number && (
                            <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                              {st.roll_number}
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">
                            {st.course_name || "BCA"} ·{" "}
                            {st.batch && st.batch !== "—" ? st.batch : "2025-28"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <div className="hidden sm:flex flex-col items-end gap-1">
                        {st.roll_number && (
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                            {st.roll_number}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-blue-700">
                          {st.course_name || "BCA"}{" "}
                          {st.batch && st.batch !== "—" ? `· ${st.batch}` : "· 2025-28"}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-1 min-w-[78px]">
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
                        <span className="text-[10px] font-bold text-[#1D4ED8]">
                          {isSelected ? "Selected" : "Inspect →"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Enterprise Pagination Bar */}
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
                <option value={8}>8 rows</option>
                <option value={15}>15 rows</option>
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

        {/* RIGHT (5/12): EXECUTIVE STUDENT PROFILE INSPECTOR */}
        <div className="xl:col-span-5 xl:sticky xl:top-20 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          {!activeProfile ? (
            <div className="py-20 text-center text-xs text-slate-400">
              Select any student from the directory to inspect their record.
            </div>
          ) : (
            <>
              {/* Top Inspector Bar with Prev/Next Stepper */}
              <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200/80 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  <ShieldCheck className="h-4 w-4" />
                  Student Record Inspector
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-slate-400 mr-1">
                    {activeProfileIndex + 1} / {filteredAndSortedStudents.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepProfile(-1)}
                    title="Previous student"
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepProfile(1)}
                    title="Next student"
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Identity Hero Card */}
                <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF]/60 p-4 flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-sm">
                    {getInitials(activeProfile.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-slate-900 truncate">
                        {activeProfile.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{activeProfile.email}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          activeProfile.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {activeProfile.is_active ? "● Verified Active" : "● Access Suspended"}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-mono font-bold text-slate-600">
                        DB #{activeProfile.id}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Utility Bar */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(activeProfile.roll_number || activeProfile.id)}
                    className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedText === String(activeProfile.roll_number || activeProfile.id) ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    Copy Roll
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(activeProfile.email)}
                    className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedText === activeProfile.email ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    Copy Email
                  </button>

                  <a
                    href={`mailto:${activeProfile.email}`}
                    className="py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#1D4ED8] flex items-center justify-center gap-1.5 transition"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Email
                    <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                  </a>
                </div>

                {/* Structured Academic & Tenant Metadata */}
                <div className="rounded-2xl border border-slate-200/90 divide-y divide-slate-100 text-xs">
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-500 font-medium">
                      <Hash className="h-3.5 w-3.5 text-slate-400" /> University Roll No.
                    </span>
                    <span className="font-mono font-extrabold text-slate-900">
                      {activeProfile.roll_number || "Not Assigned"}
                    </span>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-500 font-medium">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> Account Type
                    </span>
                    <span className="font-bold text-slate-800">
                      {(activeProfile.email || "").endsWith("@student.documind.com")
                        ? "Auto-Provisioned Roll ID"
                        : "Personal Email ID"}
                    </span>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-500 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" /> Institution
                    </span>
                    <span className="font-extrabold text-slate-900">{collegeDisplayName}</span>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-500 font-medium">
                      <GraduationCap className="h-3.5 w-3.5 text-slate-400" /> Program / Course
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1D4ED8] font-bold">
                      {activeProfile.course_name || "BCA"}
                    </span>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-500 font-medium">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" /> Academic Session
                    </span>
                    <span className="font-bold text-slate-800">
                      {activeProfile.batch && activeProfile.batch !== "—"
                        ? activeProfile.batch
                        : "2025–28"}
                    </span>
                  </div>
                </div>

                {/* Primary Access Governance Button */}
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    disabled={togglingId === activeProfile.id}
                    onClick={() => onToggleStatus(activeProfile)}
                    className={`w-full py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer ${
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
                        Restore Student Access
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-center text-slate-400">
                    {activeProfile.is_active
                      ? "Suspending immediately revokes login and AI workspace access."
                      : "Restoring re-enables student login and course materials."}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}