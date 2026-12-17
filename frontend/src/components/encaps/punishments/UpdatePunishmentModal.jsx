import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import EmployeeService from "@/services/EmployeeService";
import PunishmentService from "@/services/PunishmentService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdatePunishmentModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState("");
  const [punishmentType, setPunishmentType] = useState("");
  const [punishmentAmount, setPunishmentAmount] = useState("");
  const [offense, setOffense] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // IMPORTANT
  // Fill the fields/empty states with data from API
  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setDate(details.date || "");
      setPunishmentType(details.punishmentType || "");
      setPunishmentAmount(details.punishmentAmount || "");
      setOffense(details.offense || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
  }, [details, employees]);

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
      payload.append("employeeId", employee?.value);
      payload.append("date", date);
      payload.append("punishmentType", punishmentType);
      payload.append("punishmentAmount", punishmentAmount);
      payload.append("offense", offense);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new PunishmentService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Punishment updated successfully";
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
      const empData = await new EmployeeFacilityService().getLeaveEmpList();

      const emps = empData?.map((emp) => ({
        label: `(${emp?.empId})-${emp?.employeeName} (${emp?.sectorName})`,
        value: emp?.id,
        tLeave: emp?.tLeave,
      }));

      setEmployees(emps);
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
      className="max-w-5xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Punishment"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <div className="">
              <label className="form-label">Employee</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={employees}
                value={employee}
                onChange={setEmployee}
              />
            </div>
            <Select
              label="Punishment Type"
              placeholder="Select Punishment Type"
              options={[
                {
                  label: "Money",
                  value: "Money",
                },
                {
                  label: "Others",
                  value: "Others",
                },
              ]}
              value={punishmentType}
              onChange={(e) => setPunishmentType(e.target.value)}
              required
            />
            <Textarea
              label="Offense"
              placeholder="Offense Details here"
              value={offense}
              onChange={(e) => setOffense(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="Date"
              placeholder="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <Textinput
              label="Punishment Amount"
              placeholder="Enter Punishment Amount"
              type="text"
              value={punishmentAmount}
              onChange={(e) => setPunishmentAmount(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdatePunishmentModal;
