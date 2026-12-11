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
} from "lucide-react";

function getInitials(name) {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedStudentId, setSelectedStudentId] = useState(initialSelectedStudentId);
  const [copiedText, setCopiedText] = useState("");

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

  return (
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

          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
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
                        <p className="font-bold text-[13px] text-slate-900 truncate">{st.name}</p>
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
              <span className="text-[11px] font-mono text-slate-400">ID #{activeProfile.id}</span>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-[#1E3A8A] text-white font-bold text-lg flex items-center justify-center shrink-0">
                {getInitials(activeProfile.name)}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-900 truncate">
                  {activeProfile.name}
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">{activeProfile.email}</p>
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
              onClick={() => onToggleStatus(activeProfile)}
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
  );
}