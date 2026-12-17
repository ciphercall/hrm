import { useRef } from "react";
import LeaveService from "@/services/LeaveService";

// Bulk status request-এ selection snapshot ধরে partial failure-এ failed id-গুলো রাখে।
export default function useLeaveBulkUpdate(selected, setSelected, refresh) {
  const selectedRef = useRef(selected);
  // Latest selection async update callback-এ stale closure এড়াতে রাখে।
  selectedRef.current = selected;
  // Selected leaves status update করে, ব্যর্থ row-গুলো retry-এর জন্য নির্বাচিত রাখে।
  return async function bulkUpdate(_, status) {
    const ids = [...selectedRef.current];
    const results = await Promise.allSettled(
      ids.map((id) => new LeaveService().updateStatus(id, status))
    );
    const failed = ids.filter(
      (id, index) => results[index].status === "rejected"
    );
    selectedRef.current = failed;
    setSelected(failed);
    refresh();
    if (failed.length)
      throw Error(
        `${ids.length - failed.length} updated; ${failed.length} failed. Close this dialog and retry the remaining selected leaves.`
      );
  };
}
