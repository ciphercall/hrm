import dayjs from "dayjs";
import { useEffect, useState, Fragment } from "react";

// Components
import Textinput from "../../components/ui/Textinput.jsx";
import Select from "../../components/ui/Select.jsx";
import Button from "../../components/ui/Button.jsx";
import Loading from "../../components/Loading.jsx";
import { toast } from "react-toastify";
import Card from "../../components/ui/Card.jsx";
import Checkbox from "../../components/ui/Checkbox.jsx";
import { Tab } from "@headlessui/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Select2 from "react-select";

// Services
import PayrollService from "../../services/PayrollService.js";
import EmployeeService from "../../services/EmployeeService.js";
import SectorService from "../../services/SectorService.js";
import Textarea from "../../components/ui/Textarea.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";

const OldUpdatePayroll = () => {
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
  const [basics, setBasic] = useState("");
  const [houses, setHouse] = useState("");
  const [medicals, setMedical] = useState("");
  const [foods, setFood] = useState("");
  const [mess, setMess] = useState("");
  const [month, setMonth] = useState("");
  const [absentDays, setAbsDays] = useState("");
  const [sGross, setSGross] = useState("");
  const [absenceDeduction, setAbsenceDeduction] = useState("");
  const [punishment, setPunishment] = useState("");
  const [loan, setLoan] = useState("");
  const [messDeposit, setMessDeposit] = useState("");
  const [others, setOthers] = useState("");
  const [othersPayable, setOthersPayable] = useState("");
  const [netSalary, setNetSalary] = useState("");
  const [netPay, setNetPay] = useState("");
  const [netReceivable, setNetReceivable] = useState("");
  const [providentFund, setProvidentFund] = useState("");
  const [serviceBill, setServiceBill] = useState("");
  const [tax, setTax] = useState("");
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
      setMonth(details.month || "");
      setBasic(details.basics || "");
      setHouse(details.houses || "");
      setMedical(details.medicals || "");
      setFood(details.foods || "");
      setMess(details.mess || "");
      setSGross(details.sGross || "");
      setAbsDays(details.absentDays || "");
      setAbsenceDeduction(details.absenceDeduction || "");
      setProvidentFund(details.providentFund || "");
      setLoan(details.loan || "");
      setPunishment(details.punishment || "");
      setServiceBill(details.serviceBill || "");
      setTax(details.tax || "");
      setMessDeposit(details.messDeposit || "");
      setOthers(details.others || "");
      setOthersPayable(details.othersPayable || "");
      setNetSalary(details.netSalary || "");
      setNetPay(details.netPay || "");
      setNetReceivable(details.netReceivable || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
    // And here
  }, [details, employees]);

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
      payload.append("sGross", sGross);
      payload.append("month", month);
      payload.append("basics", basics);
      payload.append("houses", houses);
      payload.append("medicals", medicals);
      payload.append("foods", foods);
      payload.append("mess", mess);
      payload.append("absentDays", absentDays);
      payload.append("absenceDeduction", absenceDeduction);
      payload.append("providentFund", providentFund);
      payload.append("punishment", punishment);
      payload.append("messDeposit", messDeposit);
      payload.append("serviceBill", serviceBill);
      payload.append("tax", tax);
      payload.append("loan", loan);
      payload.append("others", others);
      payload.append("othersPayable", othersPayable);
      payload.append("netPay", netPay);
      payload.append("netSalary", netSalary);
      payload.append("netReceivable", netReceivable);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new PayrollService();
      const data = await svc.update(details?.id, payload);
      const msg = "Payroll updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-payroll");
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
      const empData = await new EmployeeService().getEmpList();
      const secData = await new SectorService().options();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      const optSectors = sectors?.map((item) => ({
        label: item?.name,
        value: item?.id,
      }));

      setEmployees(emps);
      setSectors(secData);
    } catch (err) {
      console.log(err);
    }
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new PayrollService().getOne(id);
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
          <Link to="/old-payroll">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 "
            />
          </Link>
        </div>

        <h4 className="my-2">Update Payroll</h4>
        <div className="flex gap-4">
          <div className="w-1/3">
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
              label="Basic"
              placeholder="Basic"
              type="text"
              value={basics}
              onChange={(e) => setBasic(e.target.value)}
            />
            <Textinput
              label="Medical"
              placeholder="Medical"
              type="text"
              value={medicals}
              onChange={(e) => setMedical(e.target.value)}
            />
            <Textinput
              label="Salary Gross"
              placeholder="Salary Gross"
              type="text"
              value={sGross}
              onChange={(e) => setSGross(e.target.value)}
            />

            <Textinput
              label="Absence Days"
              placeholder="Absence Days"
              type="text"
              value={absentDays}
              onChange={(e) => setAbsDays(e.target.value)}
            />
            <Textinput
              label="Net Salary"
              placeholder="Net Salary"
              type="text"
              value={netSalary}
              onChange={(e) => setNetSalary(e.target.value)}
            />
            <Textinput
              label="Tax"
              placeholder="Tax"
              type="text"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
            />
            <Textarea
              label="Mess Deposit"
              placeholder="Mess Deposit"
              value={messDeposit}
              onChange={(e) => setMessDeposit(e.target.value)}
            />
          </div>
          <div className="w-1/3">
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
            <Textinput
              label="House"
              placeholder="House"
              type="text"
              value={houses}
              onChange={(e) => setHouse(e.target.value)}
            />
            <Textinput
              label="Mess"
              placeholder="Mess"
              type="text"
              value={mess}
              onChange={(e) => setMess(e.target.value)}
            />
            <Textinput
              label="Provident Fund"
              placeholder="Provident Fund"
              type="text"
              value={providentFund}
              onChange={(e) => setProvidentFund(e.target.value)}
            />

            <Textinput
              label="Absence Deduction"
              placeholder="Absence Deduction"
              type="text"
              value={absenceDeduction}
              onChange={(e) => setAdvSalary(e.target.value)}
            />
            <Textinput
              label="Net Pay"
              placeholder="Net Pay"
              type="text"
              value={netPay}
              onChange={(e) => setNetPay(e.target.value)}
            />

            <Textinput
              label="Others"
              placeholder="Others "
              type="text"
              value={others}
              onChange={(e) => setOthers(e.target.value)}
            />
          </div>
          <div className="w-1/3">
            <Textinput
              label="Month"
              placeholder="Month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
            <Textinput
              label="Food"
              placeholder="Food"
              type="text"
              value={foods}
              onChange={(e) => setFood(e.target.value)}
            />
            <Textinput
              label="Service Bill"
              placeholder="Service Bill"
              type="text"
              value={serviceBill}
              onChange={(e) => setServiceBill(e.target.value)}
            />
            <Textinput
              label="Loan"
              placeholder="Loan"
              type="text"
              value={loan}
              onChange={(e) => setLoan(e.target.value)}
            />
            <Textinput
              label="Punishment"
              placeholder="Punishment"
              type="text"
              value={punishment}
              onChange={(e) => setPunishment(e.target.value)}

            />
            <Textinput
              label="Net Receivable"
              placeholder="Net Receivable"
              type="text"
              value={netReceivable}
              onChange={(e) => setNetReceivable(e.target.value)}
            />

            <Textinput
              label="Others Payable"
              placeholder="Others Payable"
              type="text"
              value={othersPayable}
              onChange={(e) => setOthersPayable(e.target.value)}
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

export default OldUpdatePayroll;
