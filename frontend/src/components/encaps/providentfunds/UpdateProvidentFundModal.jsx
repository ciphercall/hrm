import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import ProvidentFundService from "@/services/ProvidentFundService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";

import Textarea from "@/components/ui/Textarea";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateProvidentFundModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [doj, setDoj] = useState("");
  const [startDate, setStartDate] = useState("");
  const [addDate, setAddDate] = useState("");
  const [basicSalary, setBasicSalary] = useState("");
  const [grossSalary, setGrossSalary] = useState("");
  const [percentPf, setPercentPf] = useState("");
  const [wDraw, setWDraw] = useState("");
  const [crBy, setCrBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setDoj(details.doj || "");
      setStartDate(details.startDate || "");
      setAddDate(details.addDate || "");
      setBasicSalary(details.basicSalary || "");
      setGrossSalary(details.grossSalary || "");
      setPercentPf(details.percentPf || "");
      setWDraw(details.wDraw || "");
      setCrBy(details.crBy || "");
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
      payload.append("doj", doj);
      payload.append("startDate", startDate);
      payload.append("addDate", addDate);
      payload.append("basicSalary", basicSalary);
      payload.append("grossSalary", grossSalary);
      payload.append("percentPf", percentPf);
      payload.append("wDraw", wDraw);
      payload.append("crBy", crBy);
      payload.append("status", status);

      const svc = new ProvidentFundService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Provident Fund updated successfully";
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
      const empData = await new EmployeeService().getEmpList();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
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
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Provident Fund"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <div className="my-2">
              <label className="form-label">Employee</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={employees}
                value={employee}
                onChange={setEmployee}
              />
            </div>
            <Textinput
              label="Start Date"
              placeholder="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Textinput
              label="Basic Salary"
              placeholder="Basic Salary"
              type="text"
              value={basicSalary}
              onChange={(e) => setBasicSalary(e.target.value)}
              required
            />
            <Textinput
              label="Percent Pf"
              placeholder="Percent Pf"
              type="text"
              value={percentPf}
              onChange={(e) => setPercentPf(e.target.value)}
              required
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="Date of Joining"
              placeholder="Date of Joining"
              type="date"
              value={doj}
              onChange={(e) => setDoj(e.target.value)}
              required
            />
            <Textinput
              label="Add Date"
              placeholder="Add Date"
              type="date"
              value={addDate}
              onChange={(e) => setAddDate(e.target.value)}
              required
            />
            <Textinput
              label="Gross Salary"
              placeholder="Gross Salary"
              type="text"
              value={grossSalary}
              onChange={(e) => setGrossSalary(e.target.value)}
              required
            />
            <Textinput
              label="WithDraw"
              placeholder="WDraw"
              type="date"
              value={wDraw}
              onChange={(e) => setWDraw(e.target.value)}
              required
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateProvidentFundModal;
