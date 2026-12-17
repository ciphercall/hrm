import { useEffect, useRef } from "react";
import Swal from "sweetalert2";
import createAppAlert from "@/components/ui/createAppAlert";
import {
  escapeValidationMessage,
  statusUpdateError,
} from "@/components/ui/statusUpdateError";
import MessDepositService from "@/services/MessDepositService";
import { statuses } from "../../bazar/bazarFields";

// নির্বাচিত সব deposit-এর জন্য এক status নিয়ে একটি bulk request পাঠায়।
export default function MessDepositSelectionStatus({
  open,
  setOpen,
  rows,
  onComplete,
  onRefresh,
}) {
  const running = useRef(false);
  const latest = useRef(null);
  latest.current = { rows, setOpen, onComplete, onRefresh };

  useEffect(() => {
    if (!open || running.current) return;
    running.current = true;
    const alert = createAppAlert();

    const updateSelectedRows = async () => {
      let updatedIds = [];
      try {
        const { rows: selectedRows } = latest.current;
        if (!selectedRows.length) return;

        const inputOptions = Object.fromEntries(
          statuses.map((option) => [option.value, option.label])
        );
        const choice = await alert.fire({
          title: "Update selected status",
          text: `${selectedRows.length} deposits selected. Choose one status for all.`,
          input: "select",
          inputOptions,
          inputPlaceholder: "Choose a status",
          showCancelButton: true,
          confirmButtonText: "Continue",
          cancelButtonText: "Cancel",
          inputValidator: (value) =>
            value ? undefined : "Please choose a status.",
        });
        if (!choice.isConfirmed) return;

        const status = choice.value;
        const statusLabel = inputOptions[status];
        const updates = selectedRows.map((row) => ({ id: row.id, status }));
        const confirmation = await alert.fire({
          icon: "question",
          title: "Confirm status update",
          text: `Set all ${updates.length} selected deposits to ${statusLabel}?`,
          showCancelButton: true,
          confirmButtonText: "Update all",
          cancelButtonText: "Cancel",
          showLoaderOnConfirm: true,
          allowOutsideClick: () => !Swal.isLoading(),
          allowEscapeKey: () => !Swal.isLoading(),
          preConfirm: async () => {
            try {
              await new MessDepositService().updateStatusesBulk(updates);
              return true;
            } catch (error) {
              Swal.showValidationMessage(
                escapeValidationMessage(statusUpdateError(error))
              );
              return false;
            }
          },
        });
        if (!confirmation.isConfirmed) return;

        updatedIds = updates.map((item) => item.id);
        await alert.fire({
          icon: "success",
          title: "Status updates complete",
          text: `All ${updatedIds.length} selected deposits are now ${statusLabel}.`,
          confirmButtonText: "Done",
        });
      } catch (error) {
        await alert.fire({
          icon: "error",
          title: "Unable to update status",
          text: error.message || "Please try again.",
          confirmButtonText: "Close",
        });
      } finally {
        const config = latest.current;
        config.onComplete(updatedIds);
        if (updatedIds.length) config.onRefresh();
        config.setOpen(false);
        running.current = false;
      }
    };

    void updateSelectedRows();
  }, [open]);

  return null;
}
