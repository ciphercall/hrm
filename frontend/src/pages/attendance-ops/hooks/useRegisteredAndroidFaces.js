import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import RegisteredAndroidFaceService from "@/services/RegisteredAndroidFaceService";
import confirmApprovalDecision from "@/components/ui/confirmApprovalDecision";
import {
  defaults,
  filterFaces,
  mergeBiometrics,
  employeeName,
  deviceName,
  fingerprintCredentialId,
} from "../androidFaceFields";

const service = new RegisteredAndroidFaceService();
const REVOKE_REASON = "Revoked from the registered biometrics console";

// Android face list-এর records, filter, error ও selected detail state সামলায়।
export default function useRegisteredAndroidFaces() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(defaults);
  const [print, setPrint] = useState(false);
  const [selected, setSelected] = useState(null);
  const controller = useRef(null);
  const mounted = useRef(false);
  const actionRunning = useRef(false);
  const reduced = useReducedMotion();

  // registry থেকে data আনে, আগের অনুরোধ বাতিল করে এবং নির্বাচিত record sync রাখে।
  const load = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    try {
      // biometrics endpoint optional: fail হলে face list আগের মতোই দেখায়।
      const [faces, biometrics] = await Promise.all([
        service.list({ signal: request.signal }),
        service
          .getRegisteredBiometrics({ signal: request.signal })
          .catch(() => []),
      ]);
      if (!request.signal.aborted) {
        const data = mergeBiometrics(faces, biometrics);
        setRows(data);
        setSelected((current) =>
          current ? data.find((row) => row.id === current.id) || null : null
        );
        return true;
      }
    } catch (cause) {
      if (!request.signal.aborted)
        setError(
          (Object.values(cause?.response?.data?.errors || {})
            .flat()
            .find(Boolean) ||
            cause?.response?.data?.message ||
            cause?.message ||
            "Unable to load Android face registrations.") +
            " Displayed records have been kept."
        );
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (mounted.current) setLoading(false);
      }
    }
    return false;
  }, []);

  // page lifecycle অনুযায়ী list fetch করে এবং unmount-এ request বন্ধ করে।
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, [load]);

  // details view-তে যাওয়ার সময় row বেছে নিয়ে viewport উপরে আনে।
  const view = (row) => {
    setSelected(row);
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  };

  // Confirm করার পর fingerprint credential revoke করে list refresh করে।
  const revokeFingerprint = useCallback(
    async (row) => {
      const credentialId = fingerprintCredentialId(row);
      if (credentialId == null || actionRunning.current) return;
      actionRunning.current = true;
      setBusy(true);
      const employee = employeeName(row);
      const device = deviceName(row);
      try {
        await confirmApprovalDecision({
          title: "Revoke fingerprint credential",
          recordLabel: `${employee} · ${device}`,
          confirmText: "Yes, revoke",
          confirmationText: `Revoke the fingerprint credential of ${employee} on ${device}? Biometric sign-in and check-in stop working until the device enrols again.`,
          successText: "The fingerprint credential has been revoked.",
          onUpdate: (reason) =>
            service.revokeBiometric(credentialId, reason || REVOKE_REASON),
          onSuccess: async () => {
            if (!(await load())) throw Error("Refresh failed");
          },
        });
      } finally {
        actionRunning.current = false;
        if (mounted.current) setBusy(false);
      }
    },
    [load]
  );

  return {
    rows,
    loading,
    busy,
    error,
    setError,
    draft,
    setDraft,
    query,
    setQuery,
    print,
    setPrint,
    selected,
    setSelected,
    reduced,
    load,
    view,
    revokeFingerprint,
    filtered: filterFaces(rows, query),
  };
}
