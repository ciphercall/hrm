import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import BazarDepositService from "@/services/BazarDepositService";
import { getErrorMessage } from "@/lib/errorEnvelope";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import DepartmentService from "@/services/DepartmentService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import BazarService from "@/services/BazarService";

const UpdateBazarDepositModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [departments, setDepartments] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // Form state
  const [departmentId, setDepartmentId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [depType, setDepType] = useState("");
  const [dAmount, setDAmount] = useState("");
  const [depDate, setDepDate] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setDepartmentId(details.department?.id || "");
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setDepType(details.depType || "");
      setDAmount(Math.abs(details.dAmount) || "");
      setDepDate(details.depDate || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details, sectors]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [balance, setBalance] = useState(0);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      if (depType !== "deposit" && dAmount > balance) {
        throw new Error("Withdrawal amount exceeds balance!");
      }

      if (!sector) {
        throw new Error("Please select sector!");
      }

      const payload = new FormData();
      payload.append("departmentId", departmentId);
      payload.append("sectorId", sector?.value);
      payload.append("depType", depType);
      payload.append("dAmount", depType === "deposit" ? dAmount : -1 * dAmount);
      payload.append("depDate", depDate);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("note", note);
      payload.append("_method", "PATCH");

      const svc = new BazarDepositService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "BazarDeposit updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the bazar deposit. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  async function getBazarBalance(sector) {
    try {
      const currBalance = await new BazarService().getBazarBalanceBySector(
        sector?.value
      );
      setBalance(currBalance);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getBazarBalance(sector);
  }, [sector]);

  // Helper data
  async function getSupplements() {
    try {
      const depData = await new DepartmentService().getAll();
      const secData = await new SectorService().getMealProviders();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));
      const secList = secData?.map((sec) => ({
        label: sec?.label || sectorLabel(sec),
        value: sec?.value ?? sec?.id,
        code: sec?.sectorCode,
      }));

      setDepartments(deps);
      setSectors(secData);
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
      title="Update Bazar Deposit"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="">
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
              label="Deposit Type"
              placeholder="Select Deposit Type"
              options={[
                { label: "Deposit", value: "deposit" },
                { label: "Withdraw", value: "withdraw" },
              ]}
              value={depType}
              onChange={(e) => setDepType(e.target.value)}
              required
            />
            <Textinput
              label="Deposit Date"
              placeholder="Deposit Date"
              type="date"
              value={depDate}
              onChange={(e) => setDepDate(e.target.value)}
              required
            />
          </div>
          <div className="">
            <Select
              label="Department"
              placeholder="Select Department"
              options={departments}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            />

            <div>
              <Textinput
                label="Amount"
                placeholder="Enter Amount"
                type="text"
                value={dAmount}
                max={balance}
                onChange={(e) => setDAmount(e.target.value)}
                required
              />

              <p className="text-red-500 font-bold text-sm">
                {depType === "withdraw" && balance < dAmount
                  ? `Maximum withdrawal amount is ${balance}`
                  : null}
              </p>
            </div>
            <Textarea
              label="Note"
              placeholder="Note Details here"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        {success ? (
          <Alert label={success} className="alert-success my-2" />
        ) : null}
        {error ? <Alert label={error} className="alert-danger my-2" /> : null}
      </form>
    </UpdateModal>
  );
};

export default UpdateBazarDepositModal;
