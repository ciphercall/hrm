import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import Select2 from "react-select";
import LoanPaymentService from "@/services/LoanPaymentService";
import EmployeeService from "@/services/EmployeeService";
import LoanService from "@/services/LoanService";
import LoanInfo from "@/components/encaps/payloans/LoanInfo";

// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import dayjs from "dayjs";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateLoanPaymentModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [loans, setLoans] = useState([]);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [pLoading, setPLoading] = useState(true);

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [loanId, setLoanId] = useState("");
  const [date, setDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setAmount(details.amount || "");
      setLoanId(details.loan?.id || "");
      setDate(details.date || "");
      setPaymentMethod(details.paymentMethod || "");
      setStatus(details.status || "");
    }
  }, [details, employees]);

  // For form effects
  useEffect(() => {
    const fetchData = async () => {
      if (employee) {
        await getLoansWithEmployeeId(employee.value);
      }
    };
    fetchData();
  }, [employee]);

  useEffect(() => {
    const fetchPayment = async () => {
      if (loanId) {
        await getPaymentWithLoanId(loanId);
      }
    };
    fetchPayment();
  }, [loanId]);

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
      payload.append("_method", "PUT");
      payload.append("employeeId", employee?.value);
      payload.append("amount", amount);
      payload.append("loanId", loanId);
      payload.append("date", date);
      payload.append("paymentMethod", paymentMethod);
      payload.append("status", status);

      const svc = new LoanPaymentService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Loan Payment updated successfully";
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

  async function getLoansWithEmployeeId(employeeId) {
    if (!employeeId) return;

    try {
      const list = await new LoanService().getLoansWithEmployeeId(employeeId);

      const finList = list?.map((loan) => ({
        ...loan,
        value: loan?.id,
        label: `${loan?.loanId} - ${loan?.loanType} - ${loan?.amount}`,
      }));
      setLoans(finList);
      setLoanId("");
      setPaymentInfo(null);
    } catch (err) {
      console.log(err);
    }
  }

  async function getPaymentWithLoanId(loanId) {
    setPLoading(true);
    try {
      const data = await new LoanPaymentService().getPaymentWithLoanId(loanId);
      setPaymentInfo(data);
    } catch (err) {
      console.log(err);
    }
    setPLoading(false);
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
      title="Update Loan Payment"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <LoanInfo
              loan={
                loans?.find((loan) => loan?.id === parseInt(loanId)) || null
              }
              payment={paymentInfo}
              loading={pLoading}
            />
          </div>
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
            label="Loan"
            placeholder="Loan"
            options={loans}
            value={loanId}
            onChange={(e) => setLoanId(e.target.value)}
            disabled={loans.length === 0}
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
          <Textinput
            label=" Loan Payment Date"
            placeholder="Loan Payment Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <Select
            label="Payment Method"
            placeholder="Select Payment Method"
            options={[
              { label: "Cash", value: "Cash" },
              { label: "Bank", value: "Bank" },
              { label: "bKash", value: "bKash" },
              { label: "Rocket", value: "Rocket" },
              { label: "Nagad", value: "Nagad" },
            ]}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            required
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateLoanPaymentModal;
