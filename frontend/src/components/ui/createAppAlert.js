import Swal from "sweetalert2";
import "./GlobalStatusUpdate.css";

export default function createAppAlert() {
  const dark =
    document.documentElement.classList.contains("dark") ||
    document.body.classList.contains("dark");
  return Swal.mixin({
    background: dark
      ? "linear-gradient(135deg, rgba(15, 36, 40, 0.97), rgba(24, 35, 51, 0.97) 55%, rgba(33, 27, 49, 0.97))"
      : "linear-gradient(135deg, rgba(248, 250, 252, 0.97), rgba(241, 245, 249, 0.97) 65%, rgba(240, 253, 250, 0.97))",
    color: dark ? "#f1f5f9" : "#1e293b",
    confirmButtonColor: "#0f766e",
    cancelButtonColor: dark ? "#334155" : "#64748b",
    denyButtonColor: dark ? "#475569" : "#64748b",
    customClass: {
      container: "global-status-alert",
      popup: "global-status-popup",
    },
    returnFocus: true,
  });
}
