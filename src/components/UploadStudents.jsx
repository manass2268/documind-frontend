import React, { useEffect, useState } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import {
  Loader2,
  UploadCloud,
  FileText,
  CheckCircle,
  UserPlus,
  Trash2,
  Download,
  Building2,
  X,
  Plus,
  ClipboardPaste,
  Maximize2,
  Minimize2,
  AlertTriangle,
} from "lucide-react";
import * as XLSX from "xlsx";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://documind-backend-84cf.onrender.com")
).replace(/\/$/, "");

const PROTECTED_ADMIN_EMAILS = new Set([
  "manassingh1509@gmail.com",
  "mstechsolutionshub@gmail.com",
]);

function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === "StudentProvisioner");
  const secondaryApp = existing || initializeApp(auth.app.options, "StudentProvisioner");
  return getAuth(secondaryApp);
}

function sanitizeEmail(raw, fallbackRoll, activeAdminEmail = "") {
  const fallback = `${fallbackRoll.toLowerCase()}@student.documind.com`;
  if (!raw) return fallback;

  let cleaned = String(raw).replace(/\s+/g, "").toLowerCase();
  cleaned = cleaned.replace(/@gamil\.com$/, "@gmail.com");

  if (!cleaned.includes("@") || !cleaned.includes(".")) {
    return fallback;
  }

  if (
    PROTECTED_ADMIN_EMAILS.has(cleaned) ||
    (activeAdminEmail && cleaned === activeAdminEmail.trim().toLowerCase())
  ) {
    return fallback;
  }

  return cleaned;
}

function parseTabularRows(rawRows, defaultCourse, defaultBatch, activeAdminEmail = "") {
  if (!rawRows || rawRows.length === 0) return [];

  let headerRowIdx = -1;
  let rollIdx = -1;
  let nameIdx = -1;
  let emailIdx = -1;
  let courseIdx = -1;
  let batchIdx = -1;

  for (let r = 0; r < Math.min(rawRows.length, 10); r++) {
    const rowCells = (rawRows[r] || []).map((h) =>
      String(h || "").trim().toLowerCase()
    );
    const foundRoll = rowCells.findIndex(
      (h) =>
        h.includes("roll") ||
        h.includes("enrollment") ||
        h === "student id" ||
        h === "user id"
    );
    const foundName = rowCells.findIndex(
      (h) =>
        h === "name" ||
        h.includes("student name") ||
        h.includes("full name") ||
        h.includes("candidate")
    );

    if (foundRoll !== -1 || foundName !== -1) {
      headerRowIdx = r;
      rollIdx = foundRoll;
      nameIdx = foundName;
      emailIdx = rowCells.findIndex((h) => h.includes("mail"));
      courseIdx = rowCells.findIndex(
        (h) => h.includes("course") || h.includes("branch") || h.includes("program")
      );
      batchIdx = rowCells.findIndex(
        (h) => h.includes("batch") || h === "academic year"
      );
      break;
    }
  }

  const startRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;
  const parsed = [];

  for (let i = startRow; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || row.length === 0) continue;

    let rIdx = rollIdx;
    let nIdx = nameIdx;
    let eIdx = emailIdx;

    if (rIdx === -1 || nIdx === -1) {
      const c0 = String(row[0] || "").trim();
      const c1 = String(row[1] || "").trim();
      const c2 = String(row[2] || "").trim();
      const c3 = String(row[3] || "").trim();

      if (/^\d{1,3}$/.test(c0) && /^\d{6,}$/.test(c1)) {
        rIdx = 1;
        nIdx = 2;
        if (eIdx === -1 && c3.includes("@")) eIdx = 3;
      } else if (/^\d{6,}$/.test(c0) && c1) {
        rIdx = 0;
        nIdx = 1;
        if (eIdx === -1 && c2.includes("@")) eIdx = 2;
      } else if (c0 && c1) {
        rIdx = 0;
        nIdx = 1;
        if (eIdx === -1 && c2.includes("@")) eIdx = 2;
      } else {
        continue;
      }
    }

    const rollNo = String(row[rIdx] || "").trim();
    const name = String(row[nIdx] || "").trim();

    if (
      !rollNo ||
      !name ||
      rollNo.toLowerCase().includes("roll") ||
      rollNo.toLowerCase().includes("sr") ||
      name.toLowerCase() === "name" ||
      name.toLowerCase().includes("student name")
    ) {
      continue;
    }

    let rawEmail = eIdx !== -1 ? String(row[eIdx] || "").trim() : "";
    if (!rawEmail) {
      const candidateEmail = row.find(
        (cell, idx) => idx !== rIdx && idx !== nIdx && String(cell || "").includes("@")
      );
      if (candidateEmail) rawEmail = String(candidateEmail).trim();
    }

    const finalEmail = sanitizeEmail(rawEmail, rollNo, activeAdminEmail);

    const rowCourse =
      courseIdx !== -1 && String(row[courseIdx] || "").trim()
        ? String(row[courseIdx]).trim()
        : defaultCourse.trim();
    const rowBatch =
      batchIdx !== -1 && String(row[batchIdx] || "").trim()
        ? String(row[batchIdx]).trim()
        : defaultBatch.trim();

    parsed.push({
      rollNo,
      name,
      email: finalEmail,
      course: rowCourse,
      batchYear: rowBatch,
    });
  }

  return parsed;
}

function mergeUniqueStudents(existingList, incomingList) {
  const seenRolls = new Set(existingList.map((s) => s.rollNo.trim().toLowerCase()));
  const seenEmails = new Set(existingList.map((s) => s.email.trim().toLowerCase()));
  const merged = [...existingList];
  let skipped = 0;

  for (const item of incomingList) {
    const rKey = item.rollNo.trim().toLowerCase();
    const eKey = item.email.trim().toLowerCase();
    if (seenRolls.has(rKey) || seenEmails.has(eKey)) {
      skipped += 1;
      continue;
    }
    seenRolls.add(rKey);
    seenEmails.add(eKey);
    merged.push(item);
  }
  return { merged, skipped };
}

export default function UploadStudents({
  isModal = false,
  onClose = null,
  onSuccess = null,
  dark = true,
  colleges = [],
  fixedCollegeId = null,
  fixedCollegeName = "",
  adminEmail = "",
  customBackendUploadFn = null,
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("info"); // "info" | "success" | "warning"
  const [progress, setProgress] = useState(0);
  const [expandedView, setExpandedView] = useState(false);

  const [studentsData, setStudentsData] = useState([]);

  const [selectedCollegeId, setSelectedCollegeId] = useState(
    fixedCollegeId
      ? String(fixedCollegeId)
      : colleges.length === 1
      ? String(colleges[0].college_id)
      : ""
  );
  const [branch, setBranch] = useState("BCA");
  const [batchYear, setBatchYear] = useState("2025-28");

  const [manualRoll, setManualRoll] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [pasteText, setPasteText] = useState("");

  useEffect(() => {
    if (fixedCollegeId) {
      setSelectedCollegeId(String(fixedCollegeId));
    } else if (!selectedCollegeId && colleges.length === 1) {
      setSelectedCollegeId(String(colleges[0].college_id));
    }
  }, [fixedCollegeId, colleges]);

  const effectiveCollegeId = fixedCollegeId
    ? Number(fixedCollegeId)
    : selectedCollegeId
    ? Number(selectedCollegeId)
    : null;

  const activeAdmin = adminEmail || auth.currentUser?.email || "";
  const renderAsModal = Boolean(isModal || onClose);

  const handleDownloadSample = () => {
    const sample = [
      {
        "Roll No.": "2503511790001",
        Name: "Aarav Sharma",
        Email: "aarav.sharma@gmail.com",
        Course: branch || "BCA",
        "Batch Year": batchYear || "2025-28",
      },
      {
        "Roll No.": "2503511790002",
        Name: "Priya Verma",
        Email: "priya.verma@gmail.com",
        Course: branch || "BCA",
        "Batch Year": batchYear || "2025-28",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, `DocuMind_${branch}_${batchYear}_Template.xlsx`);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const parsedData = parseTabularRows(jsonData, branch, batchYear, activeAdmin);
        if (parsedData.length === 0) {
          setStatusType("warning");
          setStatus("No valid student rows found. Ensure Roll No. and Name columns exist.");
          return;
        }

        const { merged, skipped } = mergeUniqueStudents(studentsData, parsedData);
        setStudentsData(merged);
        setStatusType("success");
        setStatus(
          `Loaded ${parsedData.length - skipped} new students from Excel${
            skipped > 0 ? ` (${skipped} duplicates skipped)` : ""
          }. Review or edit below before uploading.`
        );
      } catch (err) {
        console.error(err);
        setStatusType("warning");
        setStatus("Error reading file. Please upload a valid Excel or CSV file.");
      }
    };
    reader.readAsArrayBuffer(file);
    event.target.value = "";
  };

  const processPastedText = (rawText) => {
    const clean = (rawText || "").trim();
    if (!clean) return;

    const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const grid = lines.map((line) => {
      if (line.includes("\t")) return line.split("\t").map((c) => c.trim());
      if (line.includes(",")) return line.split(",").map((c) => c.trim());
      const multiSpace = line.split(/\s{2,}/).map((c) => c.trim());
      if (multiSpace.length >= 2) return multiSpace;

      const match = line.match(/^(\d{4,})\s+(.+)$/);
      if (match) return [match[1], match[2].trim()];
      return [line.trim()];
    });

    const parsedData = parseTabularRows(grid, branch, batchYear, activeAdmin);
    if (parsedData.length === 0) {
      setStatusType("warning");
      setStatus(
        "Could not detect Roll No. & Name in pasted rows. Copy columns directly from Excel/Sheets and paste again."
      );
      return;
    }

    const { merged, skipped } = mergeUniqueStudents(studentsData, parsedData);
    setStudentsData(merged);
    setPasteText("");
    setStatusType("success");
    setStatus(
      `Added ${parsedData.length - skipped} pasted rows${
        skipped > 0 ? ` (${skipped} duplicates skipped)` : ""
      }. Edit any cell if needed, then click Upload All.`
    );
  };

  const handleAddManualStudent = (e) => {
    e.preventDefault();
    const cleanRoll = manualRoll.trim();
    const cleanName = manualName.trim();
    if (!cleanRoll || !cleanName) {
      setStatusType("warning");
      setStatus("Please enter both Roll Number and Student Name.");
      return;
    }

    const cleanEmail = sanitizeEmail(manualEmail, cleanRoll, activeAdmin);
    const { merged, skipped } = mergeUniqueStudents(studentsData, [
      {
        rollNo: cleanRoll,
        name: cleanName,
        email: cleanEmail,
        course: branch.trim(),
        batchYear: batchYear.trim(),
      },
    ]);

    if (skipped > 0) {
      setStatusType("warning");
      setStatus(`Roll No. "${cleanRoll}" or email "${cleanEmail}" is already in the list.`);
      return;
    }

    setStudentsData(merged);
    setManualRoll("");
    setManualName("");
    setManualEmail("");
    setStatusType("success");
    setStatus(`Added "${cleanName}" (${cleanRoll}) to the preview list.`);
  };

  const handleEditRow = (index, field, value) => {
    setStudentsData((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveRow = (index) => {
    setStudentsData((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplyCourseBatchToAll = () => {
    setStudentsData((prev) =>
      prev.map((item) => ({
        ...item,
        course: branch.trim() || item.course,
        batchYear: batchYear.trim() || item.batchYear,
      }))
    );
    setStatusType("success");
    setStatus(`Applied ${branch} (${batchYear}) to all ${studentsData.length} rows.`);
  };

  const handleBulkUpload = async () => {
    if (studentsData.length === 0) {
      alert("Please upload an Excel file, paste rows, or add a student manually first.");
      return;
    }

    if (!effectiveCollegeId && colleges.length > 0) {
      alert("Please select a target College first so students are mapped under that college.");
      return;
    }

    setLoading(true);
    setStatusType("info");
    setStatus(`Starting upload for ${studentsData.length} students...`);
    setProgress(0);

    const secondaryAuth = getSecondaryAuth();
    const backendPayload = [];

    for (let i = 0; i < studentsData.length; i++) {
      const student = studentsData[i];
      const rowCourse = (student.course || branch || "BCA").trim();
      const rowBatch = (student.batchYear || batchYear || "2025-28").trim();
      const courseBatch = `${rowCourse}(${rowBatch})`;
      const email = sanitizeEmail(student.email, student.rollNo, activeAdmin);
      const defaultPassword = "stu12345";

      try {
        setStatus(`Provisioning (${i + 1}/${studentsData.length}): ${student.name} (${student.rollNo})`);

        try {
          await createUserWithEmailAndPassword(secondaryAuth, email, defaultPassword);
          await signOut(secondaryAuth).catch(() => {});
        } catch (authErr) {
          if (authErr?.code !== "auth/email-already-in-use") {
            console.warn(`Auth note for ${student.rollNo}:`, authErr.message);
          }
        }

        await setDoc(
          doc(db, "students", courseBatch, "enrolled_list", student.rollNo),
          {
            name: student.name.trim(),
            rollNumber: student.rollNo.trim(),
            email,
            branch: rowCourse,
            batchYear: rowBatch,
            collegeId: effectiveCollegeId || null,
            role: "learner",
            createdAt: new Date(),
          },
          { merge: true }
        );

        backendPayload.push({
          name: student.name.trim(),
          roll_number: student.rollNo.trim(),
          email,
          course_name: rowCourse,
          batch: rowBatch,
          college_id: effectiveCollegeId || null,
        });

        setProgress(i + 1);
      } catch (error) {
        console.error(`Error with ${student.rollNo}:`, error.message);
        setProgress(i + 1);
      }
    }

    try {
      setStatus("Syncing batch with Neon PostgreSQL institutional database...");
      if (customBackendUploadFn) {
        await customBackendUploadFn({
          college_id: effectiveCollegeId,
          students: backendPayload,
        });
      } else {
        const res = await fetch(`${API_BASE_URL}/api/auth/admin/students/bulk-upload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            admin_email: activeAdmin,
            students: backendPayload,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || "PostgreSQL sync warning");
        }
      }
      setStatusType("success");
      setStatus(
        `All ${studentsData.length} Students Uploaded to ${branch}(${batchYear}) Successfully!`
      );
      setStudentsData([]);
      if (onSuccess) onSuccess();
    } catch (pgErr) {
      setStatusType("warning");
      setStatus(
        `Saved to Firebase, but PostgreSQL sync reported: ${pgErr.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  const cardSurface = dark
    ? "bg-[#0E1426] border-slate-700/80 text-slate-100"
    : "bg-white border-gray-200 text-[#0F172A]";

  const inputSurface = dark
    ? "bg-[#080C18] border-slate-800 text-white focus:border-indigo-500 transition-colors"
    : "bg-gray-50 border-gray-200 text-gray-800 focus:border-blue-500 transition-colors";

  const containerSizeClass = expandedView
    ? "w-[98vw] max-w-[1440px]"
    : "w-[96vw] max-w-6xl";

  const content = (
    <div
      className={`rounded-2xl shadow-2xl border transition-all duration-300 flex flex-col ${containerSizeClass} ${cardSurface}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header */}
      <div className="px-6 py-4 border-b border-slate-700/25 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">
            Bulk Upload, Copy-Paste &amp; Manual Entry — Students
          </h2>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            Upload Excel, paste copied rows directly from Excel/Sheets (Ctrl+V), or add manually — edit any cell live before publishing
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {renderAsModal && (
            <button
              type="button"
              onClick={() => setExpandedView((v) => !v)}
              title={expandedView ? "Compact Width" : "Expand Full Width"}
              className="p-2 rounded-xl border border-slate-700/40 text-slate-400 hover:text-indigo-400 hover:bg-slate-800/30 transition"
            >
              {expandedView ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}
          {renderAsModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-700/40 text-slate-400 hover:text-rose-500 hover:bg-slate-800/30 transition"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="p-6 space-y-5">
        {/* College + Course + Batch Year Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Building2 size={12} /> Target College *
            </label>
            {fixedCollegeId ? (
              <div
                className={`px-3 py-2.5 rounded-xl border text-[13px] font-bold ${
                  dark
                    ? "bg-indigo-950/50 border-indigo-500/30 text-indigo-300"
                    : "bg-blue-50 border-blue-200 text-blue-800"
                }`}
              >
                {fixedCollegeName || `College #${fixedCollegeId}`}
              </div>
            ) : (
              <select
                value={selectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                className={`w-full border rounded-xl px-3 py-2.5 text-[13px] font-bold outline-none ${inputSurface}`}
              >
                <option value="">-- Select Target College --</option>
                {colleges.map((c) => (
                  <option key={c.college_id} value={c.college_id}>
                    {c.college_name} ({c.college_code})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
              Course
            </label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="e.g. BCA"
              className={`w-full border rounded-xl px-3 py-2.5 text-[13px] font-bold outline-none ${inputSurface}`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
              Batch Year
            </label>
            <input
              type="text"
              value={batchYear}
              onChange={(e) => setBatchYear(e.target.value)}
              placeholder="e.g. 2025-28"
              className={`w-full border rounded-xl px-3 py-2.5 text-[13px] font-bold outline-none ${inputSurface}`}
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={handleApplyCourseBatchToAll}
              disabled={studentsData.length === 0}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 text-indigo-400 text-[12px] font-bold disabled:opacity-40 transition cursor-pointer"
            >
              Apply to All
            </button>
          </div>
        </div>

        {/* 3 Input Modes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 1. Excel Upload */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                1. Excel / CSV File
              </span>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-500 hover:underline"
              >
                <Download size={12} /> Sample .xlsx
              </button>
            </div>
            <label
              className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all group text-center h-full min-h-[104px] ${
                dark
                  ? "border-slate-700 bg-[#080C18]/60 hover:border-indigo-500"
                  : "border-blue-200 bg-blue-50/50 hover:bg-blue-50"
              }`}
            >
              <UploadCloud
                size={24}
                className="text-blue-500 mb-1.5 group-hover:scale-110 transition-transform"
              />
              <span className="text-[12px] font-bold text-blue-500">
                Upload .xlsx / .csv
              </span>
              <span className="text-[10px] text-slate-400 mt-0.5">
                Auto-detects Roll No., Name &amp; Email
              </span>
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
                disabled={loading}
              />
            </label>
          </div>

          {/* 2. Bulk Copy-Paste */}
          <div
            className={`lg:col-span-4 rounded-xl border p-3.5 flex flex-col justify-between ${
              dark ? "bg-[#080C18]/60 border-slate-800" : "bg-gray-50/80 border-gray-200"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <ClipboardPaste size={13} className="text-emerald-500" />
                2. Paste Rows (Ctrl+V)
              </span>
              {pasteText.trim() && (
                <button
                  type="button"
                  onClick={() => processPastedText(pasteText)}
                  className="text-[11px] font-bold text-emerald-500 hover:underline"
                >
                  Parse Now
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData("text");
                if (pasted) {
                  e.preventDefault();
                  processPastedText(pasted);
                }
              }}
              placeholder="Copy rows (Roll No., Name, Email) from Excel/Sheets and press Ctrl+V here..."
              className={`w-full rounded-lg border px-2.5 py-2 text-[11px] font-mono outline-none resize-none ${inputSurface}`}
            />
          </div>

          {/* 3. Manual Entry */}
          <form
            onSubmit={handleAddManualStudent}
            className={`lg:col-span-4 rounded-xl border p-3.5 flex flex-col justify-between ${
              dark ? "bg-[#080C18]/60 border-slate-800" : "bg-gray-50/80 border-gray-200"
            }`}
          >
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <UserPlus size={13} className="text-blue-500" />
              3. Single Manual Entry
            </span>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={manualRoll}
                  onChange={(e) => setManualRoll(e.target.value)}
                  placeholder="Roll No. *"
                  className={`border rounded-lg px-2.5 py-2 text-[12px] font-semibold outline-none ${inputSurface}`}
                />
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Full Name *"
                  className={`border rounded-lg px-2.5 py-2 text-[12px] font-semibold outline-none ${inputSurface}`}
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  placeholder="Email (auto if blank)"
                  className={`flex-1 border rounded-lg px-2.5 py-2 text-[12px] font-semibold outline-none ${inputSurface}`}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[12px] font-bold shrink-0 transition cursor-pointer"
                >
                  <Plus size={13} /> Add
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Live Editable Preview Table */}
        {studentsData.length > 0 && (
          <div
            className={`rounded-xl border overflow-hidden ${
              dark ? "border-slate-800 bg-[#080C18]/60" : "border-gray-200 bg-white"
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-700/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle size={16} className="text-emerald-500" />
                <span className="text-xs font-bold">
                  Live Preview List ({studentsData.length} Students) — Click any cell to edit
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStudentsData([])}
                className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
              >
                Clear All
              </button>
            </div>

            <div className="max-h-[340px] overflow-auto scroll-smooth">
              <table className="w-full min-w-[880px] text-left text-xs border-collapse">
                <thead
                  className={`sticky top-0 z-10 text-[11px] uppercase ${
                    dark ? "bg-[#0E1426] text-slate-400" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <tr>
                    <th className="py-2.5 px-3 w-12">#</th>
                    <th className="py-2.5 px-2 min-w-[155px]">Roll No.</th>
                    <th className="py-2.5 px-2 min-w-[220px]">Student Name</th>
                    <th className="py-2.5 px-2 min-w-[280px]">Email</th>
                    <th className="py-2.5 px-2 min-w-[95px]">Course</th>
                    <th className="py-2.5 px-2 min-w-[110px]">Batch Year</th>
                    <th className="py-2.5 px-2 w-12 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30">
                  {studentsData.map((st, idx) => (
                    <tr
                      key={idx}
                      className={dark ? "hover:bg-slate-800/25" : "hover:bg-blue-50/40"}
                    >
                      <td className="py-1.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={st.rollNo}
                          onChange={(e) => handleEditRow(idx, "rollNo", e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-xs outline-none ${inputSurface}`}
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={st.name}
                          onChange={(e) => handleEditRow(idx, "name", e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 font-semibold text-xs outline-none ${inputSurface}`}
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="email"
                          value={st.email}
                          onChange={(e) => handleEditRow(idx, "email", e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={st.course}
                          onChange={(e) => handleEditRow(idx, "course", e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 font-semibold text-xs outline-none ${inputSurface}`}
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={st.batchYear}
                          onChange={(e) => handleEditRow(idx, "batchYear", e.target.value)}
                          className={`w-full rounded-lg border px-2.5 py-1.5 font-semibold text-xs outline-none ${inputSurface}`}
                        />
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Delete Row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Progress & Status */}
        {(status || progress > 0) && (
          <div className="border-t border-slate-700/20 pt-4">
            {loading && (
              <div className="w-full bg-gray-200/30 rounded-full h-2.5 mb-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      studentsData.length > 0 ? (progress / studentsData.length) * 100 : 0
                    }%`,
                  }}
                />
              </div>
            )}
            <div
              className={`flex items-center justify-center gap-2 text-[13px] font-bold text-center leading-snug ${
                statusType === "success"
                  ? "text-emerald-400"
                  : statusType === "warning"
                  ? "text-amber-400"
                  : ""
              }`}
            >
              {statusType === "warning" && <AlertTriangle size={15} />}
              <span>{status}</span>
            </div>
            {loading && (
              <p className="text-[11px] font-medium text-slate-400 mt-1 text-center">
                {progress} of {studentsData.length} completed
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer Submit Bar */}
      <div className="px-6 py-4 border-t border-slate-700/25 flex items-center justify-end gap-3">
        {renderAsModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-600/40 text-xs font-bold hover:bg-slate-800/30 transition cursor-pointer"
          >
            Close
          </button>
        )}
        <button
          onClick={handleBulkUpload}
          disabled={loading || studentsData.length === 0}
          className="px-6 py-2.5 bg-[#1E3A8A] hover:bg-[#1E40AF] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md cursor-pointer"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
          {loading
            ? `Uploading (${progress}/${studentsData.length})...`
            : `Upload All ${studentsData.length > 0 ? `(${studentsData.length} Students)` : ""}`}
        </button>
      </div>
    </div>
  );

  if (renderAsModal) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs overflow-y-auto scroll-smooth p-4 sm:p-6 flex items-start justify-center"
        onClick={onClose}
      >
        <div className="my-auto flex justify-center w-full">{content}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#F4F7FE] p-4 sm:p-6 font-sans">
      {content}
    </div>
  );
}