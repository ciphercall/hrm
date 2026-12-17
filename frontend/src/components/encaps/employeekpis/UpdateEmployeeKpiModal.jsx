import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import EmployeeKpiService from "@/services/EmployeeKpiService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateEmployeeKpiModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [kpiPerson, setKpiPerson] = useState("");
  const [selectMonth, setSelectMonth] = useState("");
  const [workExperienceOfficer, setWorkExperienceOfficer] = useState("");
  const [workExperienceWorker, setWorkExperienceWorker] = useState("");
  const [totalEmpXp, setTotalEmpXp] = useState("");
  const [totalWorkerXp, setTotalWorkerXp] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setKpiPerson(details.kpiPerson || "");
      setSelectMonth(details.selectMonth || "");
      setWorkExperienceOfficer(details.workExperienceOfficer || "");
      setWorkExperienceWorker(details.workExperienceWorker || "");
      setTotalEmpXp(details.totalEmpXp || "");
      setTotalWorkerXp(details.totalWorkerXp || "");
      setNote(details.note || "");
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

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("employeeId", employee?.value);
      payload.append("sectorId", sector?.value);
      payload.append("kpiPerson", kpiPerson);
      payload.append("selectMonth", selectMonth);
      payload.append("workExperienceOfficer", workExperienceOfficer);
      payload.append("workExperienceWorker", workExperienceWorker);
      payload.append("totalEmpXp", totalEmpXp);
      payload.append("totalWorkerXp", totalWorkerXp);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new EmployeeKpiService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "EmployeeKPI updated successfully";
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
      const empData = await new EmployeeService().getAll();
      const secData = await new SectorService().getAll();

      const optEmployees = employees?.map((item) => ({
        label: item?.first_name,
        value: item?.id,
      }));

      const optSectors = sectors?.map((item) => ({
        label: sectorLabel(item),
        value: item?.id,
        code: item?.sectorCode,
      }));

      const emps = empData?.map((emp) => ({
        label: emp?.first_name,
        value: emp?.id,
      }));

      const secList = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      setEmployees(optEmployees);
      setEmployees(emps);
      setSectors(optSectors);
      setSectors(secList);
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
      title="Update"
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
              label="KPI Person"
              placeholder="KPI Person"
              type="text"
              value={kpiPerson}
              onChange={(e) => setKpiPerson(e.target.value)}
            />
            <Textinput
              label="Work Experience Officer"
              placeholder="Work Experience Officer"
              type="text"
              value={workExperienceOfficer}
              onChange={(e) => setWorkExperienceOfficer(e.target.value)}
            />
            <Textinput
              label="Total Employee Experience"
              placeholder="Total Employee Experience"
              type="text"
              value={totalEmpXp}
              onChange={(e) => setTotalEmpXp(e.target.value)}
            />
            <Textarea
              label="Note"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="w-1/2">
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
              label="Select Month"
              placeholder="Select Month"
              type="date"
              value={selectMonth}
              onChange={(e) => setSelectMonth(e.target.value)}
            />
            <Textinput
              label="Work Experience Worker"
              placeholder="Work Experience Worker"
              type="text"
              value={workExperienceWorker}
              onChange={(e) => setWorkExperienceWorker(e.target.value)}
            />
            <Textinput
              label="Total Worker Experience"
              placeholder="Total Worker Experience"
              type="text"
              value={totalWorkerXp}
              onChange={(e) => setTotalWorkerXp(e.target.value)}
            />
            <Select
              label={"Status"}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { label: "Approved", value: "approved" },
                { label: "Declined", value: "declined" },
                { label: "Pending", value: "pending" },
              ]}
              className="my-4"
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateEmployeeKpiModal;
