import Swal from "sweetalert2";
import createAppAlert from "./createAppAlert";

// Approval workflows keep their own allowed roles and API; this shares the confirmation UI.
export default async function confirmApprovalDecision({
  title,
  recordLabel,
  onUpdate,
  onSuccess,
  collectRemarks = true,
  confirmationText,
  confirmText = "Yes, confirm",
  successText = "The attendance request has been updated.",
}) {
  const alert = createAppAlert();
  const remarks = collectRemarks
    ? await alert.fire({
        title,
        text: recordLabel,
        input: "textarea",
        inputLabel: "Remarks (optional)",
        inputPlaceholder: "Add a reason or note",
        inputAttributes: { "aria-label": "Approval remarks" },
        showCancelButton: true,
        confirmButtonText: "Continue",
        cancelButtonText: "Cancel",
      })
    : { isConfirmed: true, value: "" };
  if (!remarks.isConfirmed) return false;
  const result = await alert.fire({
    icon: "question",
    title: "Confirm decision",
    text: confirmationText || `${title} for ${recordLabel}?`,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Cancel",
    showLoaderOnConfirm: true,
    allowOutsideClick: () => !Swal.isLoading(),
    allowEscapeKey: () => !Swal.isLoading(),
    preConfirm: async () => {
      try {
        await onUpdate(String(remarks.value || "").trim());
        return true;
      } catch (error) {
        Swal.showValidationMessage(
          Object.values(error?.response?.data?.errors || {})
            .flat()
            .find(Boolean) ||
            error?.response?.data?.message ||
            error?.message ||
            "Unable to save this decision. Please try again."
        );
        return false;
      }
    },
  });
  if (!result.isConfirmed) return false;
  let refreshed = true;
  try {
    await onSuccess?.();
  } catch {
    refreshed = false;
  }
  await alert.fire({
    icon: "success",
    title: "Decision saved",
    text: refreshed
      ? successText
      : "Decision saved. Refresh the list to see the latest status.",
    confirmButtonText: "Done",
  });
  return true;
}
