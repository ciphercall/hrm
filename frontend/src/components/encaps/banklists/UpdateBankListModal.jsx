import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import Select2 from "react-select";
import BankListService from "@/services/BankListService";
import EmployeeService from "@/services/EmployeeService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateBankListModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankBranch, setBankBranch] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [routingNo, setRoutingNo] = useState("");
  const [crBy, setCrBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setBankName(details.bankName || "");
      setBankBranch(details.bankBranch || "");
      setAccountHolder(details.accountHolder || "");
      setAccountNo(details.accountNo || "");
      setRoutingNo(details.routingNo || "");
      setCrBy(details.crBy || "");
      setNote(details.note || "");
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
      payload.append("bankName", bankName);
      payload.append("bankBranch", bankBranch);
      payload.append("accountHolder", accountHolder);
      payload.append("accountNo", accountNo);
      payload.append("routingNo", routingNo);
      payload.append("crBy", crBy);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new BankListService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Bank List updated successfully";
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
      title="Update Bank List"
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
            <Textinput
              label="Bank Name"
              placeholder="Enter Bank Name here"
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
            />
            <Textinput
              label="Account Holder"
              placeholder="Enter Account Holder"
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              required
            />
            <Textarea
              label="Note"
              placeholder="Note Details here"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="Bank Branch"
              placeholder="Enter Bank Branch"
              type="text"
              value={bankBranch}
              onChange={(e) => setBankBranch(e.target.value)}
              required
            />
            <Textinput
              label="Account No"
              placeholder="Enter Account No"
              type="text"
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
              required
            />
            <Textinput
              label="Routing No"
              placeholder="Enter Routing No"
              type="text"
              value={routingNo}
              onChange={(e) => setRoutingNo(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateBankListModal;
