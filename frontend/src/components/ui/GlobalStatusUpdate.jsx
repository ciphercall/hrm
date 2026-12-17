import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import createAppAlert from "./createAppAlert";
import { toastDeviceSync } from "./deviceSyncToast";
import {
  statusUpdateError,
  escapeValidationMessage,
} from "./statusUpdateError";

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

// Services and allowed transitions come from the page; the interaction is shared.
export default function GlobalStatusUpdate({
  details,
  options = [],
  onUpdate,
  onSuccess,
  onOpen,
  title = "Update status",
  recordLabel,
  label,
  open: controlledOpen,
  setOpen: controlledSetOpen,
  hideTrigger = false,
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  const setOpen = controlledSetOpen ?? setLocalOpen;
  const running = useRef(false);
  const latest = useRef(null);
  latest.current = {
    details,
    options,
    onUpdate,
    onSuccess,
    onOpen,
    title,
    recordLabel,
    label,
    setOpen,
  };

  useEffect(() => {
    if (!open || running.current) return;
    running.current = true;
    const alert = createAppAlert();
    const run = async () => {
      try {
        let record = latest.current.details;
        if (latest.current.onOpen) {
          if (!record) {
            alert.fire({
              title: "Loading status…",
              allowOutsideClick: false,
              allowEscapeKey: false,
            });
            Swal.showLoading();
          }
          const loaded = await latest.current.onOpen();
          Swal.hideLoading();
          record = loaded === undefined ? latest.current.details : loaded;
        }
        if (record?.id == null)
          throw new Error("Unable to load this record. Please try again.");
        const config = latest.current;
        const current = normalize(record.status || config.label);
        const inputOptions = Object.fromEntries(
          config.options.map((option) => [option.value, option.label])
        );
        const currentLabel =
          config.options.find((option) => normalize(option.value) === current)
            ?.label ||
          record.status ||
          config.label ||
          "Not set";
        const name =
          (typeof config.recordLabel === "function"
            ? config.recordLabel(record)
            : config.recordLabel) || config.title;
        let selected = current;
        while (true) {
          const choice = await alert.fire({
            title: config.title,
            text: `${name} · Current status: ${currentLabel}`,
            input: "select",
            inputOptions,
            inputValue: selected,
            inputPlaceholder: "Choose a status",
            showCancelButton: true,
            confirmButtonText: "Continue",
            cancelButtonText: "Cancel",
            inputValidator: (value) =>
              !value
                ? "Please choose a status."
                : normalize(value) === current
                  ? "Choose a different status to update."
                  : undefined,
          });
          if (!choice.isConfirmed) break;
          selected = choice.value;
          const selectedLabel = inputOptions[selected];
          let updateResult;
          const confirmation = await alert.fire({
            icon: "question",
            title: "Confirm status update",
            text: `Change ${name} from ${currentLabel} to ${selectedLabel}?`,
            showCancelButton: true,
            showDenyButton: true,
            confirmButtonText: "Yes, update",
            cancelButtonText: "Cancel",
            denyButtonText: "Change selection",
            showLoaderOnConfirm: true,
            allowOutsideClick: () => !Swal.isLoading(),
            allowEscapeKey: () => !Swal.isLoading(),
            preConfirm: async () => {
              try {
                updateResult = await config.onUpdate(record.id, selected);
                return true;
              } catch (error) {
                Swal.showValidationMessage(
                  escapeValidationMessage(statusUpdateError(error))
                );
                return false;
              }
            },
          });
          if (confirmation.isDenied) continue;
          if (!confirmation.isConfirmed) break;

          // Approving or terminating an employee also adds/removes them on the
          // biometric devices. The API reports per device; toast it here so the
          // operator sees which terminal is offline instead of guessing.
          const deviceSync = toastDeviceSync(updateResult?.device_sync);

          let refreshed = true;
          try {
            await config.onSuccess?.();
          } catch {
            refreshed = false;
          }
          await alert.fire({
            icon: updateResult?.warning ? "warning" : "success",
            title: "Status updated",
            text: [
              updateResult?.warning ||
                (refreshed
                  ? `${name} is now ${selectedLabel}.`
                  : `Status changed to ${selectedLabel}. Refresh the list to see the change.`),
              deviceSync?.message,
            ]
              .filter(Boolean)
              .join(" — "),
            confirmButtonText: "Done",
          });
          break;
        }
      } catch (error) {
        await alert.fire({
          icon: "error",
          title: "Unable to update status",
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
      className="btn global-status-trigger"
      data-status={normalize(label || details?.status)}
      aria-label={`${title}: ${label || details?.status || "Not set"}`}
      onClick={() => setOpen(true)}
    >
      {label || details?.status || "Update status"}
    </button>
  );
}
