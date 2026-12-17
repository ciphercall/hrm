import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import MessDepositService from "@/services/MessDepositService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";

import Textarea from "@/components/ui/Textarea";
import DepartmentService from "@/services/DepartmentService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import MessDepositInfo from "./MessDepositInfo";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateMessDepositModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // Form state
  const [departmentId, setDepartmentId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [dAmount, setDAmount] = useState("");
  const [tDate, setTDate] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [trxType, setTrxType] = useState("deposit");

  // For reading only
  const [messDepositInfo, setMessDepositInfo] = useState(null);
  const [infoLoading, setInfoLoading] = useState(false);

  useEffect(() => {
    if (details) {
      setDepartmentId(details.department?.id || "");
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setTrxType(details.tType);
      setDAmount(Math.abs(details.dAmount) || "");
      setTDate(details.tDate || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setNote(details.note || "");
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
      payload.append("departmentId", departmentId);
      payload.append("employeeId", employee?.value);
      payload.append("sectorId", sector?.value);
      payload.append("tType", trxType);
      payload.append("dAmount", trxType === "deposit" ? dAmount : -1 * dAmount);
      payload.append("tDate", tDate);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new MessDepositService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "MessDeposit updated successfully";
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
      const empData = await new EmployeeService().getEmpList();
      const secData = await new SectorService().getSecList();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${
          !!Number(sec?.isFarm) ? "Farm" : "Not Farm"
        })`,
        value: sec?.id,
        code: sec?.sectorCode,
      }));
      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setDepartments(deps);
      setEmployees(emps);
      setSectors(secs);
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

  async function getMessDepositWithEmployeeId(employeeId) {
    setInfoLoading(true);
    try {
      const data = await new MessDepositService().getWithEmployeeId(employeeId);

      setMessDepositInfo(data);
    } catch (err) {
      console.log(err);
    }
    setInfoLoading(false);
  }

  useEffect(() => {
    getMessDepositWithEmployeeId(employee?.value);
  }, [employee]);

  return (
    <UpdateModal
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Mess Deposit"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="cols-span-1 sm:col-span-2">
            <MessDepositInfo data={messDepositInfo} loading={infoLoading} />
          </div>

          <div className="">
            <label className="form-label">Sector</label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              options={sectors}
              value={sector}
              onChange={setSector}
            />
          </div>

          <Select
            label="Department"
            placeholder="Select Department"
            options={departments}
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            required
          />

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
            label="Transaction Type"
            placeholder="Select Transaction Type"
            options={[
              {
                label: "Deposit",
                value: "deposit",
              },
              {
                label: "Withdraw",
                value: "withdraw",
              },
            ]}
            value={trxType}
            onChange={(e) => setTrxType(e.target.value)}
            required
          />
          <Textinput
            label={
              trxType === "deposit" ? "Deposit Amount" : "Withdrawal Amount"
            }
            placeholder={
              trxType === "deposit" ? "Deposit Amount" : "Withdrawal Amount"
            }
            type="text"
            value={dAmount}
            onChange={(e) => setDAmount(e.target.value)}
            required
          />
          <Textinput
            label="Transaction Date"
            placeholder="Transaction Date"
            type="date"
            value={tDate}
            onChange={(e) => setTDate(e.target.value)}
            required
          />
          <Textarea
            label="Note"
            placeholder="Note Details here"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateMessDepositModal;
