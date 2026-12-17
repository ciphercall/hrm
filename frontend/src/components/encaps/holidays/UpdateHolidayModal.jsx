import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import HolidayService from "@/services/HolidayService";
import DepartmentService from "@/services/DepartmentService";

// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateHolidayModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [departments, setDepartments] = useState([]);

  // Form state
  const [holidayName, setHolidayName] = useState("");
  const [holidayType, setHolidayType] = useState("");
  const [depHoliday, setDepHoliday] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setHolidayName(details.holidayName || "");
      setHolidayType(details.holidayType || "");
      setDepHoliday(details.department?.id || "");
      setStartDate(details.startDate || "");
      setEndDate(details.endDate || "");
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
      payload.append("holidayName", holidayName);
      payload.append("holidayType", holidayType);
      payload.append("depHoliday", depHoliday);
      payload.append("startDate", startDate);
      payload.append("endDate", endDate);
      payload.append("description", description);
      payload.append("status", status);

      const svc = new HolidayService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Holiday updated successfully";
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
  // Helper data
  async function getSupplements() {
    try {
      const depData = await new DepartmentService().getAll();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setDepartments(deps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Holiday"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Textinput
              label="Holiday Name"
              placeholder="Enter Holiday Name"
              type="text"
              value={holidayName}
              onChange={(e) => setHolidayName(e.target.value)}
              required
            />
            <Select
              label="Department Holiday"
              placeholder="Select Department Holiday"
              options={departments}
              value={depHoliday}
              onChange={(e) => setDepHoliday(e.target.value)}
            />
            <Textinput
              label="End Date"
              placeholder="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>
          <div className="w-1/2">
            <Select
              label="Holiday Type"
              placeholder="Select Holiday Type"
              options={[
                {
                  label: "Eid",
                  value: "Eid",
                },
                {
                  label: "Govt",
                  value: "Govt",
                },
                {
                  label: "Weekly",
                  value: "Weekly",
                },
                {
                  label: "Company",
                  value: "Company",
                },
                {
                  label: "Other",
                  value: "Other",
                },
              ]}
              value={holidayType}
              onChange={(e) => setHolidayType(e.target.value)}
            />
            <Textinput
              label="Start Date"
              placeholder="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Textarea
              label="Description"
              placeholder="Description Details here"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateHolidayModal;
