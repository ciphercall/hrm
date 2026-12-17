import { useState, useEffect } from "react";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import UpdateModal from "@/components/ui/UpdateModal";
import Flatpickr from "react-flatpickr";

import ContractualWorkerService from "@/services/ContractualWorkerService";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateWorker = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // Form state

  const [name, setWorkerName] = useState("");
  const [address, setAddress] = useState("");
  const [mobile, setMobile] = useState("");
  const [workerType, setWorkerType] = useState("");
  const [paymentCycle, setPaymentCycle] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [joinDate, setJoinDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [note, setNote] = useState("");
  const [referBy, setReferBy] = useState("");

  useEffect(() => {
    if (details) {
      setWorkerName(details.name || "");
      setAddress(details.address || "");
      setMobile(details.mobile || "");
      setWorkerType(details.workerType || "");
      setPaymentCycle(details.paymentCycle || "");
      setPaymentAmount(details.paymentAmount || "");
      setJoinDate(details.joinDate || "");
      setNote(details.note || "");
      setReferBy(details.referBy || "");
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
      payload.append("_method", "PATCH");
      payload.append("name", name);
      payload.append("address", address);
      payload.append("mobile", mobile);
      payload.append("workerType", workerType);
      payload.append("paymentCycle", paymentCycle);
      payload.append("paymentAmount", paymentAmount);
      payload.append("joinDate", dayjs(joinDate).format("YYYY-MM-DD"));
      payload.append("note", note);
      payload.append("referBy", referBy);
      payload.append("status", "pending");

      const svc = new ContractualWorkerService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Contractual worker updated successfully!";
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
    <UpdateModal
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Worker"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Textinput
              label="Name"
              placeholder="Enter Name here"
              type="text"
              value={name}
              onChange={(e) => setWorkerName(e.target.value)}
              required
            />

            <Textarea
              label="Address"
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Select
              className="my-4"
              value={paymentCycle}
              onChange={(e) => setPaymentCycle(e.target.value)}
              label="Payment Cycle"
              placeholder="Payment Cycle"
              options={["Monthly", "Bi-Weejly", "Weekly", "Other"].map(
                (item) => ({
                  value: item?.toLowerCase(),
                  label: item,
                })
              )}
            />
            <div>
              <label className="form-label">Joining Date</label>
              <Flatpickr
                value={joinDate}
                className="form-control py-2"
                onChange={(date) => setJoinDate(date)}
              />
            </div>
          </div>
          <div className="w-1/2">
            <Textinput
              label="Mobile"
              placeholder="Mobile"
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              required
            />
            <Select
              className="my-4"
              value={workerType}
              onChange={(e) => setWorkerType(e.target.value)}
              label="Select Worker Type"
              placeholder="Worker Type"
              options={[
                "Construction",
                "Plumbing",
                "Cleaning",
                "Woodwork",
                "Maintence",
                "Fertilizer Labour",
                "Painter",
              ].map((item) => ({ value: item?.toLowerCase(), label: item }))}
            />
            <Textinput
              label="Amount"
              placeholder="Amount"
              type="text"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              required
            />
            <Textinput
              label="Referred By"
              placeholder="Enter Name here"
              type="text"
              value={referBy}
              onChange={(e) => setReferBy(e.target.value)}
            />
            <Textarea
              label="Note"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateWorker;
