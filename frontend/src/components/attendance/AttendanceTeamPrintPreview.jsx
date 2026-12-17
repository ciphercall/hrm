import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import { toast } from "react-toastify";

function safeFileSlug(value) {
  return String(value ?? "report").replace(/[^\w.-]+/g, "_");
}

/** Stable fingerprint so PDF rebuild runs only when table rows meaningfully change. */
function employeesFingerprint(list) {
  if (!list?.length) return "";
  return list.map((e) => e.employeeId).join(",");
}

/**
 * PDF preview overlay with progress during chunked PDF build, download, and print (new tab).
 */
export default function AttendanceTeamPrintPreview({
  open,
  onClose,
  mode,
  employees,
  sectorLabel,
  dateFrom,
  dateTo,
  officeStart,
  toleranceMinutes,
  paginationNote,
  loading = false,
}) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const blobRef = useRef(null);

  const isFull = mode === "full";

  const empKey = useMemo(() => employeesFingerprint(employees), [employees]);

  useEffect(() => {
    if (!open || !employees?.length || loading) {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      blobRef.current = null;
      setGenerating(false);
      setProgress({ done: 0, total: 0 });
      return undefined;
    }

    let cancelled = false;

    const printedAt = dayjs().format("MMM D, YYYY HH:mm");
    const metaBase = {
      title: "Attendance details",
      sectorLabel,
      dateFrom,
      dateTo,
      officeStart,
      toleranceMinutes,
      printedAt,
      paginationNote,
    };

    setGenerating(true);
    setProgress({ done: 0, total: employees.length });
    setBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    (async () => {
      try {
        const { buildTeamAttendancePdfBlob } =
          await import("@/components/attendance/teamAttendancePdfBuild");
        if (cancelled) return;
        const blob = await buildTeamAttendancePdfBlob({
          mode,
          employees,
          metaBase,
          onProgress: (done, total) => {
            if (!cancelled) setProgress({ done, total });
          },
        });
        if (cancelled || !blob) return;
        blobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
      } catch (e) {
        if (!cancelled) {
          console.error(e);
          toast.error("Could not build PDF preview.");
        }
      } finally {
        if (!cancelled) setGenerating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    open,
    loading,
    mode,
    empKey,
    employees?.length,
    sectorLabel,
    dateFrom,
    dateTo,
    officeStart,
    toleranceMinutes,
    paginationNote,
  ]);

  const ready = Boolean(blobUrl && blobRef.current && !generating);

  const handleDownload = async () => {
    const blob = blobRef.current;
    if (!blob || generating) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `team-attendance-${safeFileSlug(mode)}-${safeFileSlug(dateFrom)}.pdf`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = async () => {
    const blob = blobRef.current;
    if (!blob || generating) return;
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      URL.revokeObjectURL(url);
      toast.warning("Enable pop-ups to print.");
      return;
    }
    const finish = () => {
      setTimeout(() => {
        try {
          win.print();
        } finally {
          setTimeout(() => {
            win.close();
            URL.revokeObjectURL(url);
          }, 400);
        }
      }, 400);
    };
    if (win.document?.readyState === "complete") {
      finish();
    } else {
      win.onload = finish;
    }
  };

  if (!open) return null;

  const pct =
    progress.total > 0
      ? Math.min(100, Math.round((100 * progress.done) / progress.total))
      : 0;

  return (
    <div className="print-team-overlay fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
      <div className="print-team-sheet my-4 w-full max-w-6xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-600 dark:bg-slate-900">
        <div className="print-team-toolbar mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
              PDF viewer
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              Team attendance — {isFull ? "full detail" : "summary only"}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Sector: {sectorLabel ?? "All"} | {dateFrom} – {dateTo} | Office
              start: {officeStart ?? "—"} | Tolerance: {toleranceMinutes ?? "—"}{" "}
              min
            </p>
            {loading ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Waiting for data…
              </p>
            ) : paginationNote ? (
              <p className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                {paginationNote}
              </p>
            ) : null}

            {generating && (
              <div className="mt-4 max-w-md">
                <div className="mb-1 flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Building PDF</span>
                  <span>
                    {progress.done} / {progress.total} employees
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-[width] duration-150 ease-out dark:bg-indigo-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="btn-success btn-sm"
              onClick={handleDownload}
              disabled={!ready || loading}
              text="Download PDF"
              icon="heroicons:arrow-down-tray"
            />
            <Button
              type="button"
              className="btn-success btn-sm"
              onClick={handlePrint}
              disabled={!ready || loading}
              text="Print"
              icon="heroicons:printer"
            />
            <Button
              type="button"
              className="btn-dark btn-sm"
              onClick={onClose}
              text="Close"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-gray-700 shadow-2xl">
          {loading || !employees?.length ? (
            <div
              className="flex items-center justify-center text-sm text-slate-500 dark:text-slate-400"
              style={{ minHeight: "780px", backgroundColor: "#2e2e2e" }}
            >
              {loading ? "Loading…" : "No rows to preview."}
            </div>
          ) : generating && !blobUrl ? (
            <div
              className="flex flex-col items-center justify-center gap-3 text-sm text-slate-400"
              style={{ minHeight: "780px", backgroundColor: "#2e2e2e" }}
            >
              <span>Rendering PDF…</span>
              <span className="text-xs">
                {progress.done} / {progress.total} employees processed
              </span>
            </div>
          ) : blobUrl ? (
            <iframe
              title="Attendance PDF preview"
              src={blobUrl}
              className="w-full border-0 bg-[#525252]"
              style={{ height: "780px" }}
            />
          ) : (
            <div
              className="flex items-center justify-center text-sm text-slate-500"
              style={{ minHeight: "780px", backgroundColor: "#2e2e2e" }}
            >
              Could not load preview.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
