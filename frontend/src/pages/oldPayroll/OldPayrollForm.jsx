import React, { useEffect, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import Textinput from "../../components/ui/Textinput.jsx";
import Checkbox from "../../components/ui/Checkbox.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Button from "../../components/ui/Button.jsx";
//import dayjs from 'dayjs';
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";

// Services
import PayrollService from "../../services/PayrollService.js";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../../components/ui/Alert.jsx";
import EmployeeService from "../../services/EmployeeService.js";
import SectorService from "../../services/SectorService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const OldPayrollForm = () => {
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
  const [basic, setBasic] = useState("");
  const [house, setHouse] = useState("");
  const [medical, setMedical] = useState("");
  const [food, setFood] = useState("");
  const [mess, setMess] = useState("");
  const [quarter, setQuarter] = useState("");
  const [absDays, setAbsDays] = useState("");
  const [absTk, setAbsTk] = useState("");
  const [providentFund, setProvidentFund] = useState("");
  const [advSalary, setAdvSalary] = useState("");
  const [punish, setPunish] = useState("");
  const [serviceBill, setServiceBill] = useState("");
  const [tax, setTax] = useState("");
  const [loanAdjPf, setLoanAdjPf] = useState("");
  const [loanAdjPer, setLoanAdjPer] = useState("");
  const [date, setDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [othersPaymentPay, setOthersPaymentPay] = useState(""); //json
  const [othersPaymentRec, setOthersPaymentRec] = useState(""); //json
  const [transportAllowance, setTransportAllowance] = useState("");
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
      payload.append("basic", basic);
      payload.append("house", house);
      payload.append("medical", medical);
      payload.append("food", food);
      payload.append("mess", mess);
      payload.append("quarter", quarter);
      payload.append("absDays", absDays);
      payload.append("absTk", absTk);
      payload.append("providentFund", providentFund);
      payload.append("advSalary", advSalary);
      payload.append("punish", punish);
      payload.append("serviceBill", serviceBill);
      payload.append("tax", tax);
      payload.append("loanAdjPf", loanAdjPf);
      payload.append("loanAdjPer", loanAdjPer);
      payload.append("date", date);
      payload.append("paymentMethod", paymentMethod);
      payload.append("othersPaymentPay", othersPaymentPay);
      payload.append("othersPaymentRec", othersPaymentRec);
      payload.append("transportAllowance", transportAllowance);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new PayrollService().create(payload);

      const msg = "Payroll added!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-payroll");

      setEmployeeId("");
      setSectorId("");
      setBasic("");
      setHouse("");
      setMedical("");
      setFood("");
      setMess("");
      setQuarter("");
      setAbsDays("");
      setAbsTk("");
      setProvidentFund("");
      setAdvSalary("");
      setPunish("");
      setServiceBill("");
      setTax("");
      setLoanAdjPf("");
      setLoanAdjPer("");
      setDate("");
      setPaymentMethod("");
      setOthersPaymentPay("");
      setOthersPaymentRec("");
      setTransportAllowance("");
      setCrBy("");
      setAppBy("");
      setNote("");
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

      const emps = empData?.map((emp) => ({
        label: emp?.first_name,
        value: emp?.id,
      }));

      const optSectors = sectors?.map((item) => ({
        label: item?.name,
        value: item?.id,
      }));

      const secList = secData?.map((sec) => ({
        label: sec?.name,
        value: sec?.id,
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
        <Link to="/old-payroll">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500 "
          />
        </Link>
      </div>

      <h4 className="my-2">Add Payroll</h4>
      <div className="flex gap-4">
        <div className="w-1/3">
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
            label="House"
            placeholder="House"
            type="text"
            value={house}
            onChange={(e) => setHouse(e.target.value)}
          />
          <Textinput
            label="Quarter"
            placeholder="Quarter"
            type="text"
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
          />
          <Textinput
            label="Absence Days"
            placeholder="Absence Days"
            type="text"
            value={absDays}
            onChange={(e) => setAbsDays(e.target.value)}
          />
          <Textinput
            label="Advance Salary"
            placeholder="Advance Salary"
            type="text"
            value={advSalary}
            onChange={(e) => setAdvSalary(e.target.value)}
          />
          <Textinput
            label="Date"
            placeholder="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <Textinput
            label="Transport Allowance"
            placeholder="Transport Allowance"
            type="text"
            value={transportAllowance}
            onChange={(e) => setTransportAllowance(e.target.value)}
          />
          <Select
            label="Payment Method"
            placeholder="Payment Method"
            options={[
              { label: "Credit Card", value: "Credit Card" },
              { label: "Debit Card", value: "Debit Card" },
              { label: "PayPal", value: "PayPal" },
              { label: "Bank Transfer", value: "Bank Transfer" },
              { label: "Cash", value: "Cash" },
            ]}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          />
        </div>
        <div className="w-1/3">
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
            label="Food"
            placeholder="Food"
            type="text"
            value={food}
            onChange={(e) => setFood(e.target.value)}
          />
          <Textinput
            label="Mess"
            placeholder="Mess"
            type="text"
            value={mess}
            onChange={(e) => setMess(e.target.value)}
          />
          <Textinput
            label="Absence Tk"
            placeholder="Absence Tk"
            type="text"
            value={absTk}
            onChange={(e) => setAbsTk(e.target.value)}
          />
          <Textinput
            label="Loan Adj Pf"
            placeholder="Loan Adj Pf"
            type="text"
            value={loanAdjPf}
            onChange={(e) => setLoanAdjPf(e.target.value)}
          />
          <Textinput
            label="Tax"
            placeholder="Tax"
            type="text"
            value={tax}
            onChange={(e) => setTax(e.target.value)}
          />
          <Textinput
            label="Others Payment Payable"
            placeholder="Others Payment Payable"
            type="text"
            value={othersPaymentPay}
            onChange={(e) => setOthersPaymentPay(e.target.value)}
          />
          <Textarea
            label="Note"
            placeholder="Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <div className="w-1/3">
          <Textinput
            label="Basic"
            placeholder="Basic"
            type="text"
            value={basic}
            onChange={(e) => setBasic(e.target.value)}
          />
          <Textinput
            label="Medical"
            placeholder="Medical"
            type="text"
            value={medical}
            onChange={(e) => setMedical(e.target.value)}
          />
          <Textinput
            label="Provident Fund"
            placeholder="Provident Fund"
            type="text"
            value={providentFund}
            onChange={(e) => setProvidentFund(e.target.value)}
          />
          <Textinput
            label="Punish"
            placeholder="Punish"
            type="text"
            value={punish}
            onChange={(e) => setPunish(e.target.value)}
          />
          <Textinput
            label="Loan Adj Per"
            placeholder="Loan Adj Per"
            type="text"
            value={loanAdjPer}
            onChange={(e) => setLoanAdjPer(e.target.value)}
          />
          <Textinput
            label="Service Bill"
            placeholder="Service Bill"
            type="text"
            value={serviceBill}
            onChange={(e) => setServiceBill(e.target.value)}
          />
          <Textinput
            label="Others Payment Receivable"
            placeholder="Others Payment Receivable"
            type="text"
            value={othersPaymentRec}
            onChange={(e) => setOthersPaymentRec(e.target.value)}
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

export default OldPayrollForm;
