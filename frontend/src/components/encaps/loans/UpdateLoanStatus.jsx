import { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import LoanService from "@/services/LoanService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/components/ui/StatusUpdateDialog";
import dayjs from "dayjs";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateLoanStatus = ({ details, onSuccess, onOpen, label }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [status, setStatus] = useState("");
  const [loanApproveDate, setLoanApproveDate] = useState(
    dayjs().format("YYYY-MM-DD")
  );

  useEffect(() => {
    if (details) {
      setStatus(details.status || "");
      setLoanApproveDate(
        details.loanApproveDate || dayjs().format("YYYY-MM-DD")
      );
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("status", status);
      payload.append("loanApproveDate", loanApproveDate);

      const svc = new LoanService();
      const data = await svc.updateStatus(details?.id, payload);

      setOpen(false);
      const msg = "Status updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading}
      title="Loan Status Update"
      label={label}
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Select
          label={"Status"}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Ongoing", value: "ongoing" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-4"
        />
        <Textinput
          label="Loan Approve Date"
          placeholder="Loan Approve  Date"
          type="date"
          value={loanApproveDate}
          onChange={(e) => setLoanApproveDate(e.target.value)}
        />
      </form>
    </StatusUpdateModal>
  );
};

export default UpdateLoanStatus;
