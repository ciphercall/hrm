import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import BazarService from "@/services/BazarService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateBazarModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [sectors, setSectors] = useState([]);

  // Form state
  const [sectorId, setSectorId] = useState("");
  const [bDate, setBDate] = useState("");
  const [totalAmount, setTotalAmmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [othersAmount, setOthersAmmount] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setSectorId(details.sector?.id || "");
      setBDate(details.bDate || "");
      setTotalAmmount(details.totalAmount || "");
      setDiscount(details.discount || "");
      setOthersAmmount(details.othersAmount || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details]);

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
      payload.append("sectorId", sectorId);
      payload.append("bDate", bDate);
      payload.append("totalAmount", totalAmount);
      payload.append("discount", discount);
      payload.append("othersAmount", othersAmount);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new BazarService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Bazar updated successfully";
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
      const secData = await new SectorService().getAll();

      const secList = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      setSectors(secList);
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
      title="Update"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Select
              label="Sector"
              placeholder="Sector"
              options={sectors}
              value={sectorId}
              onChange={(e) => setSectorId(e.target.value)}
            />
            <Textinput
              label="Bazar Date"
              placeholder="Bazar Date"
              type="date"
              value={bDate}
              onChange={(e) => setBDate(e.target.value)}
            />
            <Textinput
              label="Total Ammount"
              placeholder="Total Ammount"
              type="text"
              value={totalAmount}
              onChange={(e) => setTotalAmmount(e.target.value)}
            />
            <Textinput
              label="Discount"
              placeholder="Discount"
              type="text"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
            <Textinput
              label="Others Ammount"
              placeholder="Others Ammount"
              type="text"
              value={othersAmount}
              onChange={(e) => setOthersAmmount(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="Created By"
              placeholder="Created By"
              type="text"
              value={crBy}
              onChange={(e) => setCrBy(e.target.value)}
            />
            <Textinput
              label="Approved By"
              placeholder="Approved By"
              type="text"
              value={appBy}
              onChange={(e) => setAppBy(e.target.value)}
            />
            <Textarea
              label="Note"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Select
              label={"Status"}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { label: "Approved", value: "approved" },
                { label: "Declined", value: "declined" },
                { label: "Pending", value: "pending" },
              ]}
              className="my-4"
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateBazarModal;
