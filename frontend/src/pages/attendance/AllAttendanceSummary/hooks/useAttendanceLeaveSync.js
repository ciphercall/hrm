import { useRef, useState } from "react";
import Swal from "sweetalert2";
import createAppAlert from "@/components/ui/createAppAlert";
import AttendanceService from "@/services/AttendanceService";
import { dateLabel } from "../../attendanceFields";
import { requestParams } from "../../totalSummaryFields";

// Filtered attendance থেকে leave sync-এর confirmation ও API lifecycle সামলায়।
export default function useAttendanceLeaveSync({
  report,
  sectors,
  canSync,
  loading,
  refresh,
}) {
  const [syncing, setSyncing] = useState(false);
  const running = useRef(false);

  async function syncLeave() {
    if (running.current || loading || !canSync) return;
    const filters = { ...report.filters };
    const alert = createAppAlert();

    if (!filters.sector) {
      await alert.fire({
        icon: "info",
        title: "Select a sector",
        text: "Search with a sector before syncing leave.",
        confirmButtonText: "Close",
      });
      return;
    }

    running.current = true;
    setSyncing(true);
    try {
      // Sync endpoint-এ pagination ও শুধু report দেখানোর search parameter পাঠায় না।
      const payload = requestParams(filters);
      for (const key of [
        "page",
        "limit",
        "include_records",
        "search",
        "absent_deduction",
      ])
        delete payload[key];

      const result = await alert.fire({
        icon: "question",
        title: "Confirm leave sync",
        text: `Sync leave for ${sectors.find((row) => row.value === filters.sector)?.label || filters.sector}, ${dateLabel(filters.start)} to ${dateLabel(filters.end)}?`,
        showCancelButton: true,
        confirmButtonText: "Yes, sync leave",
        cancelButtonText: "Cancel",
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            return await new AttendanceService().syncTLeaveFromAttendance(
              payload
            );
          } catch (error) {
            Swal.showValidationMessage(
              error?.response?.data?.message ||
                error.message ||
                "Unable to sync leave. Please retry."
            );
            return false;
          }
        },
      });

      if (result.isConfirmed) {
        refresh();
        await alert.fire({
          icon: "success",
          title: "Leave synced",
          text: result.value?.message || "Leave sync completed successfully.",
          confirmButtonText: "Done",
        });
      }
    } finally {
      running.current = false;
      setSyncing(false);
    }
  }

  return { syncing, syncLeave };
}
