import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import IncrementService from "@/services/IncrementService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import EmployeeService from "@/services/EmployeeService";
import CompanyService from "@/services/CompanyService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import DesignationService from "@/services/DesignationService";
import { getErrorMessage } from "@/lib/errorEnvelope";
const UpdateIncrementModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [designations, setDesignations] = useState([]);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [currDeg, setCurrDeg] = useState("");
  const [newDeg, setNewDeg] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [incTitle, setIncTitle] = useState("");
  const [incDate, setIncDate] = useState("");
  const [incNote, setIncNote] = useState("");
  const [currSalary, setCurrSalary] = useState("");
  const [serviceBill, setServiceBill] = useState("");
  const [jDate, setJoinDate] = useState("");
  const [incAmount, setIncAmount] = useState("");
  const [totalSalary, setTotalSalary] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setCurrDeg(details.currDeg || "");
      setNewDeg(details.designation?.id || "");
      setCompanyId(details.company?.id || "");
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setIncTitle(details.incTitle || "");
      setIncDate(details.incDate || "");
      setIncNote(details.incNote || "");
      setCurrSalary(details.currSalary || "");
      setServiceBill(details.serviceBill || "");
      setJoinDate(details.jDate || "");
      setIncAmount(details.incAmount || "");
      setTotalSalary(details.totalSalary || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
  }, [details, employees, sectors]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [changeLoading, setChangeLoading] = useState(false);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("employeeId", employee?.value);
      payload.append("currDeg", currDeg);
      payload.append("newDeg", newDeg);
      payload.append("companyId", companyId);
      payload.append("sectorId", sector?.value);
      payload.append("incTitle", incTitle);
      payload.append("incDate", incDate);
      payload.append("incNote", incNote);
      payload.append("currSalary", currSalary);
      payload.append("serviceBill", serviceBill);
      payload.append("jDate", jDate);
      payload.append("incAmount", incAmount);
      payload.append("totalSalary", totalSalary);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new IncrementService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Increment updated successfully";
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
      const comData = await new CompanyService().getAll();
      const secData = await new SectorService().getSecList();
      const degData = await new DesignationService().getAll();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${sec?.isFarm ? "Firm" : "Not Firm"})`,
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const degs = degData?.map((deg) => ({
        label: `${deg?.name}-${deg?.department?.name}`,
        value: deg?.id,
        depId: deg?.department?.id,
      }));

      setEmployees(emps);
      setCompanies(coms);
      setSectors(secs);
      setDesignations(degs);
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

  async function setCurrentInfo(employeeId) {
    setChangeLoading(true);
    try {
      const currEmp = await new EmployeeService().getOne(employeeId);

      setCurrDeg(
        `${currEmp?.facility?.designation?.name}-${currEmp?.facility?.designation?.department?.name}`
      );
      setNewDeg(currEmp?.facility?.designation?.id);
      setCompanyId(currEmp?.facility?.company?.id);
      setCurrSalary(currEmp?.facility?.sGross);
      setServiceBill(currEmp?.facility?.serviceBill);
      setJoinDate(currEmp?.facility?.jDate);
      const tempSec = {
        value: currEmp?.facility?.sector?.id,
        label: sectorLabel(currEmp?.facility?.sector),
        code: currEmp?.facility?.sector?.sectorCode,
      };

      setSector(tempSec);
    } catch (err) {
      console.log(err);
    }
    setChangeLoading(false);
  }

  useEffect(() => {
    setCurrentInfo(parseInt(employee?.value));
  }, [employee]);

  useEffect(() => {
    setTotalSalary(
      parseInt(currSalary ? currSalary : 0) +
        parseInt(incAmount ? incAmount : 0)
    );
  }, [incAmount]);

  return (
    <UpdateModal
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Increment"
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
              label="Current Designation"
              placeholder="Current Designation"
              type="text"
              value={currDeg}
              onChange={(e) => setCurrDeg(e.target.value)}
              required
            />
            <div className="my-2">
              <label className="form-label">Sector</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={sectors}
                value={sector}
                onChange={setSector}
              />
            </div>
            <Textinput
              label="Increment Amount"
              placeholder="Enter Increment Amount"
              type="text"
              value={incAmount}
              onChange={(e) => setIncAmount(e.target.value)}
              required
            />
            <Textinput
              label="Current Salary"
              placeholder="Current Salary"
              type="text"
              value={currSalary}
              onChange={(e) => setCurrSalary(e.target.value)}
              readonly
            />
            <Textinput
              label="New Salary"
              placeholder="New Salary"
              type="text"
              value={totalSalary}
              onChange={(e) => setTotalSalary(e.target.value)}
              required
            />
            <Textarea
              label="Increment Note"
              placeholder="Increment Note here"
              value={incNote}
              onChange={(e) => setIncNote(e.target.value)}
            />
          </div>
          <div className="w-1/2 my-2">
            <Select
              label="Company"
              placeholder="Company"
              options={companies}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
            />
            <Select
              label="New Designation"
              placeholder="New Designation"
              options={designations}
              value={newDeg}
              onChange={(e) => setNewDeg(e.target.value)}
            />
            <Textinput
              label="Increment Title"
              placeholder="Enter Increment Title"
              type="text"
              value={incTitle}
              onChange={(e) => setIncTitle(e.target.value)}
              required
            />
            <Textinput
              label="Increment Date"
              placeholder="Increment Date"
              type="date"
              value={incDate}
              onChange={(e) => setIncDate(e.target.value)}
              required
            />
            <Textinput
              label="Service Amount"
              placeholder="Service Amount"
              type="text"
              value={serviceBill}
              onChange={(e) => setServiceBill(e.target.value)}
            />
            <Textinput
              label="Join Date"
              placeholder="Join Date"
              type="date"
              value={jDate}
              onChange={(e) => setJoinDate(e.target.value)}
              readonly
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateIncrementModal;
