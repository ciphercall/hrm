import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Select from "@/components/ui/Select";
import DepartmentService from "@/services/DepartmentService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateDepartmentModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [depLocation, setDepLocation] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setName(details.name || "");
      setDepLocation(details.depLocation || "");
      setDescription(details.description || "");
      setStatus(details.status || "");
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
      payload.append("depLocation", depLocation);
      payload.append("description", description);
      payload.append("status", status);

      const svc = new DepartmentService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Department updated successfully";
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
      className="max-w-3xl"
      scrollContent
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Department"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
          <Textinput
            label="Department name"
            placeholder="Enter department name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Textinput
            label="Location"
            placeholder="Enter department location"
            type="text"
            value={depLocation}
            onChange={(e) => setDepLocation(e.target.value)}
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              placeholder="Enter department description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { label: "Approved", value: "approved" },
              { label: "Declined", value: "declined" },
            ]}
          />
        </div>
        {error && <Alert label={error} className="alert-danger my-2" />}
      </form>
    </UpdateModal>
  );
};

export default UpdateDepartmentModal;
