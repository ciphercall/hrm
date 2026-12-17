import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import UserService from "@/services/UserService";
import { credentialDownloadPairs } from "../userOnboardFields";
import "../AddUser.css";

const messageFrom = (error) =>
  error?.response?.data?.message ||
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .join(" ") ||
  "Something went wrong. Please try again.";

export default function UserCredentialsModal({
  open,
  onClose,
  payload: providedPayload = null,
  userId = null,
}) {
  const [payload, setPayload] = useState(providedPayload);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { printRef, printView, printFrame } = usePrintView({
    title: "Attendance app credentials",
    signatures: [],
  });

  useEffect(() => {
    if (!open) return undefined;

    if (providedPayload) {
      setPayload(providedPayload);
      setError("");
      return undefined;
    }

    if (!userId) return undefined;

    let active = true;
    setLoading(true);
    setError("");

    new UserService()
      .credentials(userId)
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(messageFrom(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, userId, providedPayload]);

  const downloads = credentialDownloadPairs(payload);
  const employee = payload?.employee;

  const handlePrint = async () => {
    if (!payload) {
      toast.error("Credentials are not ready yet.");
      return;
    }

    await printView();
  };

  return (
    <>
      <Modal
        activeModal={open}
        setActiveModal={onClose}
        onClose={onClose}
        hideTrigger
        centered
        title="User credentials"
        className="max-w-2xl"
        footerContent={
          <div className="add-user-modal-footer" data-print-hidden>
            <button
              type="button"
              className="add-user-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className="add-user-primary"
              onClick={handlePrint}
              disabled={loading || !payload}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </div>
        }
      >
        {loading && (
          <div className="add-user-modal-state">
            <span className="user-form-spinner" />
            Loading credentials…
          </div>
        )}

        {error && !loading && (
          <div className="add-user-modal-state is-error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && payload && (
          <section className="add-user-credentials" ref={printRef}>
            <header className="add-user-credentials-heading">
              <div>
                <span>HRM attendance app</span>
                <h3>Your sign-in details</h3>
              </div>
              {payload.app?.version && (
                <small>App version {payload.app.version}</small>
              )}
            </header>

            <dl className="add-user-credentials-grid">
              <div>
                <dt>Name</dt>
                <dd>{payload.name || "—"}</dd>
              </div>
              <div>
                <dt>Employee ID</dt>
                <dd>{employee?.code || employee?.id || "—"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd className="add-user-strong">{payload.email}</dd>
              </div>
              <div>
                <dt>Password</dt>
                <dd className="add-user-password">
                  {payload.password || "Not stored — reset the password"}
                </dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{payload.role?.name || "Not assigned"}</dd>
              </div>
              <div>
                <dt>Mobile app access</dt>
                <dd>{payload.mobile_app_access ? "Enabled" : "Disabled"}</dd>
              </div>
            </dl>

            {(payload.warnings || []).length > 0 && (
              <ul className="add-user-warnings">
                {payload.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}

            <div className="add-user-qr-section">
              <h4>Download the attendance app</h4>
              <p>
                Scan the QR code that matches the phone, then install the
                downloaded file. Both codes always download the current
                version.
              </p>
              <div className="add-user-qr-grid">
                {downloads.map((download) => (
                  <figure className="add-user-qr" key={download.key}>
                    <div className="add-user-qr-image">
                      <QRCode value={download.url} size={140} />
                    </div>
                    <figcaption>
                      <strong>{download.label}</strong>
                      <span>{download.file}</span>
                      <small>{download.url}</small>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <footer className="add-user-credentials-note">
              <Icon icon="heroicons:information-circle" />
              <span>
                Keep this sheet. The same popup can be opened and printed again
                from the Users page at any time.
              </span>
            </footer>
          </section>
        )}
      </Modal>
      {printFrame}
    </>
  );
}
