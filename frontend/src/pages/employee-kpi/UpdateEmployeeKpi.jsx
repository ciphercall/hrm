import dayjs from "dayjs";
import { useEffect, useState, Fragment } from "react";

// Components
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import { toast } from "react-toastify";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import { Tab } from "@headlessui/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Select2 from "react-select";

// Services
import EmployeeKpiService from "@/services/EmployeeKpiService";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateEmployeeKpi = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [details, setDetails] = useState(null);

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
  const [workExperienceOfficer, setWorkExperienceOfficer] = useState(""); //json
  const [workExperienceWorker, setWorkExperienceWorker] = useState(""); //json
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
    // And here
  }, [details, employees, sectors]);

  // UX state
  const [success, setSuccess] = useState("");
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState("");
  const [valMsgs, setValMsgs] = useState({});

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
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
      const msg = "Employee KPI updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/employee-kpi");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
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

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new EmployeeKpiService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }

  useEffect(() => {
    getOne(id);
    getSupplements();
  }, []);

  if (readLoading) return <Loading />;

  return (
    <div>
      <form
        className="text-base text-slate-600 dark:text-slate-300 my-2"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/employee-kpi">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 "
            />
          </Link>
        </div>
        <h4 className="my-2">Update Employee KPI</h4>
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
          </div>
        </div>
        <div className="flex justify-end my-2">
          <Button
            isLoading={uLoading}
            disabled={uLoading}
            text="Update"
            type="submit"
          />
        </div>
      </form>
    </div>
  );
};

export default UpdateEmployeeKpi;
