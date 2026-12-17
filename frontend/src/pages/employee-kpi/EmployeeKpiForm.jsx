import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
//import dayjs from 'dayjs';
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";

// Services
import EmployeeKpiService from "@/services/EmployeeKpiService";
import { Link, useNavigate } from "react-router-dom";
import Alert from "@/components/ui/Alert";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const EmployeeKpiForm = () => {
  // Supplementary states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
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

  const navigate = useNavigate();

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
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

      const data = await new EmployeeKpiService().create(payload);

      const msg = "Employee Kpi added!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/employee-kpi");

      setEmployeeId("");
      setSectorId("");
      setKpiPerson("");
      setSelectMonth("");
      setWorkExperienceOfficer("");
      setWorkExperienceWorker("");
      setTotalEmpXp("");
      setTotalWorkerXp("");
      setNote("");
      setCrBy("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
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
    getSupplements();
  }, []);

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleCreate}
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
      <h4 className="my-2">Add Employee KPI</h4>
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
      {success ? (
        <Alert label={success} className="alert-success my-2" />
      ) : null}
      {error ? <Alert label={error} className="alert-danger my-2" /> : null}

      <div className="flex justify-end">
        <Button className="my-2 btn-primary" type="submit" isLoading={loading}>
          Create
        </Button>
      </div>
    </form>
  );
};

export default EmployeeKpiForm;
