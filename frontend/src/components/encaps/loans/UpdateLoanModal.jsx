import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import LoanService from "@/services/LoanService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateLoanModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employee, setEmployee] = useState(null);
  const [employees, setEmployees] = useState([]);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [loanAddDate, setLoanAddDate] = useState("");
  const [loanApproveDate, setLoanApproveDate] = useState("");
  const [loanType, setLoanType] = useState("");
  const [amount, setAmount] = useState("");
  const [interestPercentage, setInterestPercentage] = useState("");
  const [installmentCount, setInstallmentCount] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentType, setInstallmentType] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setLoanAddDate(details.loanAddDate || "");
      setLoanApproveDate(details.loanApproveDate || "");
      setLoanType(details.loanType || "");
      setAmount(details.amount || "");
      setInterestPercentage(details.interestPercentage || "");
      setInstallmentCount(details.installmentCount || "");
      setDeadlineDate(details.deadlineDate || "");
      setInstallmentAmount(details.installmentAmount || "");
      setInstallmentType(details.installmentType || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details, employees]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  function calcInsAmount(insCount = 1, amount = 0, perc = 0) {
    let res = Number(amount) + (Number(amount) * Number(perc)) / 100;

    console.log(res);
    return parseInt(res / insCount);
  }

  useEffect(() => {
    setInstallmentAmount(
      calcInsAmount(installmentCount, amount, interestPercentage)
    );
  }, [installmentCount, amount, interestPercentage]);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("employeeId", employee?.value);
      payload.append("loanAddDate", loanAddDate);
      payload.append("loanApproveDate", loanApproveDate);
      payload.append("loanType", loanType);
      payload.append("amount", amount);
      payload.append("interestPercentage", interestPercentage);
      payload.append("installmentCount", installmentCount);
      payload.append("deadlineDate", deadlineDate);
      payload.append("installmentAmount", installmentAmount);
      payload.append("installmentType", installmentType);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new LoanService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Loan updated successfully";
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
      title="Update Loan"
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
              label="Loan Add Date"
              placeholder="Loan Add  Date"
              type="date"
              value={loanAddDate}
              onChange={(e) => setLoanAddDate(e.target.value)}
              required
            />
            <Select
              label="Installment Type"
              placeholder="Select Installment Type"
              options={[
                "Fixed",
                "Monthly Installment - Salary",
                "Monthly Installment - Payment",
              ].map((item) => ({
                label: item,
                value: item.toLowerCase(),
              }))}
              value={installmentType}
              onChange={(e) => setInstallmentType(e.target.value)}
              required
            />
            <Textinput
              label="Interest Percentage"
              placeholder="Enter Interest Percentage"
              type="text"
              value={interestPercentage}
              onChange={(e) => setInterestPercentage(e.target.value)}
              required
            />
            <Textinput
              label="Amount"
              placeholder="Enter Amount"
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="w-1/2">
            <Select
              label="Loan Type"
              placeholder="Select Loan Type"
              options={[
                "Advanced Salary",
                "Personal Loan",
                "Medical Loan",
                "Travel Loan",
                "Emergency Loan",
                "Provident Fund Loan",
                "Special Consideration Loan",
              ].map((item) => ({
                label: item,
                value: item?.toLowerCase(),
              }))}
              value={loanType}
              onChange={(e) => setLoanType(e.target.value)}
              required
            />
            <Textinput
              label="Loan Deadline"
              placeholder="Loan Deadline"
              type="date"
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              required
            />
            <Textinput
              label="Installment Count"
              placeholder="Enter Installment Count"
              type="text"
              value={installmentCount}
              onChange={(e) => setInstallmentCount(e.target.value)}
              required
            />
            <Textinput
              label="Installment Amount"
              placeholder="Enter Installment Amount"
              type="text"
              value={installmentAmount}
              onChange={(e) => setInstallmentAmount(e.target.value)}
              required
            />
            <Textarea
              label="Note"
              placeholder="Note Details here"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateLoanModal;
