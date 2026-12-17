import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import TerminationService from "@/services/TerminationService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateTerminationModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [terminationType, setTerminationType] = useState("");
  const [noticeDate, setNoticeDate] = useState("");
  const [terminationDate, setTerminationDate] = useState("");
  const [pfStatus, setPfStatus] = useState("");
  const [salaryStatus, setSalaryStatus] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState("");
  const [messStatus, setMessStatus] = useState("");
  const [serviceStatus, setServiceStatus] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [others, setOthers] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // IMPORTANT
  // Fill the fields/empty states with data from API
  useEffect(() => {
    if (details) {
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.id) || null
      );
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setTerminationType(details.terminationType || "");
      setNoticeDate(details.noticeDate || "");
      setTerminationDate(details.terminationDate || "");
      setPfStatus(details.pfStatus || "");
      setSalaryStatus(details.salaryStatus || "");
      setAttendanceStatus(details.attendanceStatus || "");
      setMessStatus(details.messStatus || "");
      setServiceStatus(details.serviceStatus || "");
      setOthers(details.others || "");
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
      payload.append("terminationType", terminationType);
      payload.append("noticeDate", noticeDate);
      payload.append("terminationDate", terminationDate);
      payload.append("pfStatus", pfStatus);
      payload.append("salaryStatus", salaryStatus);
      payload.append("attendanceStatus", attendanceStatus);
      payload.append("messStatus", messStatus);
      payload.append("serviceStatus", serviceStatus);
      attachment ? payload.append("attachment", attachment) : null;
      payload.append("others", others);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new TerminationService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Termination updated successfully";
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
      const secData = await new SectorService().getAll();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
        sectorId: emp?.sectorId,
      }));
      const secList = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      setEmployees(emps);
      setSectors(secList);
    } catch (err) {
      console.log(err);
    }
  }

  // Employee change to Sector Auto set
  useEffect(() => {
    if (employee?.sectorId && Array.isArray(sectors) && sectors.length) {
      const match = sectors.find((s) => s.value === employee.sectorId);
      setSector(match || null);
    } else {
      setSector(null);
    }
  }, [employee, sectors]);

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-5xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Termination"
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
              label="Notice Date"
              placeholder="Notice Date"
              type="date"
              value={noticeDate}
              onChange={(e) => setNoticeDate(e.target.value)}
              required
            />
            <Textinput
              label="ProvidentFund Status"
              placeholder="Enter ProvidentFund Status"
              type="text"
              value={pfStatus}
              onChange={(e) => setPfStatus(e.target.value)}
            />
            <Textinput
              label="Attendance Status"
              placeholder="Enter Attendance Status"
              type="text"
              value={attendanceStatus}
              onChange={(e) => setAttendanceStatus(e.target.value)}
            />
            <Textinput
              label="Service Status"
              placeholder="Enter Service Status"
              type="text"
              value={serviceStatus}
              onChange={(e) => setServiceStatus(e.target.value)}
            />
            <Fileinput
              placeholder="Choose a attachment"
              selectedFile={attachment}
              label={attachment?.name || "Attachment"}
              className="my-4"
              onChange={(e) => setAttachment(e?.target?.files[0])}
            />
            <Textarea
              label="Note"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <div className="">
              <label className="form-label">Sector</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={sectors}
                value={sector}
                onChange={setSector}
                isDisabled
              />
            </div>
            <Select
              label="Termination Type"
              placeholder="Select Termination Type"
              options={[
                {
                  label: "Employment Termination",
                  value: "Employment Termination",
                },
                {
                  label: "Contract Termination",
                  value: "Contract Termination",
                },
                { label: "Service Termination", value: "Service Termination" },
              ]}
              value={terminationType}
              onChange={(e) => setTerminationType(e.target.value)}
              required
            />
            <Textinput
              label="Termination Date"
              placeholder="Termination Date"
              type="date"
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              required
            />
            <Textinput
              label="Salary Status"
              placeholder="Enter Salary Status"
              type="text"
              value={salaryStatus}
              onChange={(e) => setSalaryStatus(e.target.value)}
            />
            <Textinput
              label="Mess Status"
              placeholder="Enter Mess Status"
              type="text"
              value={messStatus}
              onChange={(e) => setMessStatus(e.target.value)}
            />
            <Textarea
              label="Others"
              placeholder="Enter Others"
              value={others}
              onChange={(e) => setOthers(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateTerminationModal;
