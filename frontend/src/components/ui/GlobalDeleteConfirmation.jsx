import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import Icon from "./Icon";
import createAppAlert from "./createAppAlert";

export default function GlobalDeleteConfirmation({
  id,
  name = "this record",
  onDelete,
  onSuccess,
  title = "Delete record",
  open: controlledOpen,
  setOpen: controlledSetOpen,
  hideTrigger = false,
  actionLabel = "Delete",
  description,
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  const setOpen = controlledSetOpen ?? setLocalOpen;
  const running = useRef(false);
  const latest = useRef(null);
  latest.current = {
    id,
    name,
    onDelete,
    onSuccess,
    title,
    setOpen,
    actionLabel,
    description,
  };

  useEffect(() => {
    if (!open || running.current) return;
    running.current = true;
    const config = latest.current;
    const alert = createAppAlert();
    const run = async () => {
      try {
        if (config.id == null)
          throw new Error(
            "Unable to find this record. Please refresh the page."
          );
        const result = await alert.fire({
          icon: "warning",
          title: config.title,
          text:
            config.description ||
            `Delete ${config.name}? This action cannot be undone.`,
          showCancelButton: true,
          confirmButtonText: `Yes, ${config.actionLabel.toLowerCase()}`,
          cancelButtonText: "Cancel",
          confirmButtonColor: "#be123c",
          focusCancel: true,
          showLoaderOnConfirm: true,
          allowOutsideClick: () => !Swal.isLoading(),
          allowEscapeKey: () => !Swal.isLoading(),
          preConfirm: async () => {
            try {
              await config.onDelete(config.id);
              return true;
            } catch (error) {
              Swal.showValidationMessage(
                error?.response?.data?.message ||
                  `Unable to ${config.actionLabel.toLowerCase()} this record. Please try again.`
              );
              return false;
            }
          },
        });
        if (!result.isConfirmed) return;
        let refreshed = true;
        try {
          await config.onSuccess?.();
        } catch {
          refreshed = false;
        }
        await alert.fire({
          icon: "success",
          title:
            config.actionLabel === "Delete"
              ? "Deleted successfully"
              : `${config.actionLabel} successful`,
          text: refreshed
            ? `${config.name} has been ${config.actionLabel === "Delete" ? "deleted" : "deactivated"}.`
            : "The action succeeded. Refresh the list to see the change.",
          confirmButtonText: "Done",
        });
      } catch (error) {
        await alert.fire({
          icon: "error",
          title: `Unable to ${config.actionLabel.toLowerCase()}`,
          text: error.message || "Please try again.",
          confirmButtonText: "Close",
        });
      } finally {
        latest.current.setOpen(false);
        running.current = false;
      }
    };
    void run();
  }, [open]);

  return hideTrigger ? null : (
    <button
      type="button"
      className="action-btn bg-danger-600"
      aria-label={`Delete ${name}`}
      onClick={() => setOpen(true)}
    >
      <Icon icon="heroicons:trash" />
    </button>
  );
}
