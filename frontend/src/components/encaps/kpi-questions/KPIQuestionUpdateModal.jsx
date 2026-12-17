import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";

import KPIQuestionService from "@/services/KPIQuestionService";

// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import DepartmentService from "@/services/DepartmentService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const KPIQuestionUpdateModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  const [departments, setDepartments] = useState([]);

  // Form state
  const [question, setQuestion] = useState("");
  const [forWorker, setForWorker] = useState(false);
  const [forOfficer, setForOfficer] = useState(false);
  const [forSupervisor, setForSupervisor] = useState(false);
  const [performanceForWorker, setPerformanceForWorker] = useState(false);
  const [performanceForOfficer, setPerformanceForOfficer] = useState(false);
  const [performanceForSupervisor, setPerformanceForSupervisor] =
    useState(false);

  const [department, setDepartment] = useState("");
  const [perQueMark, setPerQueMark] = useState("");
  const [kpiOrPerformanceQue, setKpiOrPerformanceQue] = useState("");

  // IMPORTANT
  // Fill the fields/empty states with data from API
  useEffect(() => {
    if (details) {
      setQuestion(details?.question || "");
      setDepartment(details.departmentId?.id || "");
      setForWorker(!!Number(details?.forWorker));
      setForOfficer(!!Number(details?.forOfficer));
      setForSupervisor(!!Number(details?.forSupervisor));
      setPerformanceForWorker(!!Number(details?.performanceForWorker));
      setPerformanceForOfficer(!!Number(details?.performanceForOfficer));
      setPerformanceForSupervisor(!!Number(details?.performanceForSupervisor));
      setKpiOrPerformanceQue(details?.kpiOrPerformanceQue || "");
      setPerQueMark(details?.perQueMark || "");
    }
  }, [details]);

  // Type change
  const handleQuestionTypeChange = (e) => {
    const value = e.target.value;

    setKpiOrPerformanceQue(value);

    if (value === "For KPI Question") {
      // Performance values clear
      setPerformanceForWorker(false);
      setPerformanceForOfficer(false);
      setPerformanceForSupervisor(false);
    }

    if (value === "For Performance Question") {
      // KPI values clear
      setForWorker(false);
      setForOfficer(false);
      setForSupervisor(false);
    }
  };

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  async function getSupplements() {
    try {
      const depData = await new DepartmentService().getAll();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setDepartments(deps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("question", question);
      payload.append("forWorker", forWorker ? 1 : 0);
      payload.append("forOfficer", forOfficer ? 1 : 0);
      payload.append("forSupervisor", forSupervisor ? 1 : 0);
      payload.append("performanceForWorker", performanceForWorker ? 1 : 0);
      payload.append("performanceForOfficer", performanceForOfficer ? 1 : 0);
      payload.append(
        "performanceForSupervisor",
        performanceForSupervisor ? 1 : 0
      );
      payload.append("department", department);
      payload.append("perQueMark", perQueMark);
      payload.append("kpiOrPerformanceQue", kpiOrPerformanceQue);

      const svc = new KPIQuestionService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "KPI question updated successfully";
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

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-3xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update KPI Question"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-2">
          <Textarea
            label="Question"
            placeholder="Question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Select
            label="Department"
            placeholder="Select Department"
            options={departments}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            required
          />
          <Select
            label="kpi/Performance Question"
            placeholder="Select kpi/Performance Que"
            options={[
              { label: "For KPI Question", value: "For KPI Question" },
              {
                label: "For Performance Question",
                value: "For Performance Question",
              },
            ]}
            value={kpiOrPerformanceQue}
            //onChange={(e) => setKpiOrPerformanceQue(e.target.value)}
            onChange={handleQuestionTypeChange}
            required
          />
          <Textinput
            label="Per Que Mark"
            placeholder="Enter Per Que Mark"
            type="number"
            value={perQueMark}
            onChange={(e) => setPerQueMark(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Checkbox
            label="For worker"
            value={forWorker}
            onChange={(e) => setForWorker(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For Performance Question"}
          />

          <Checkbox
            label="For officer"
            value={forOfficer}
            onChange={(e) => setForOfficer(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For Performance Question"}
          />
          <Checkbox
            label="For supervisor"
            value={forSupervisor}
            onChange={(e) => setForSupervisor(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For Performance Question"}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Checkbox
            label="Performance worker"
            value={performanceForWorker}
            onChange={(e) => setPerformanceForWorker(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For KPI Question"}
          />

          <Checkbox
            label="Performance officer"
            value={performanceForOfficer}
            onChange={(e) => setPerformanceForOfficer(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For KPI Question"}
          />
          <Checkbox
            label="Performance supervisor"
            value={performanceForSupervisor}
            onChange={(e) => setPerformanceForSupervisor(e.target.checked)}
            disabled={kpiOrPerformanceQue === "For KPI Question"}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default KPIQuestionUpdateModal;
