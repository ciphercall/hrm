import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import SectorService from "@/services/SectorService";
import { sectorCodeText } from "../../../utils/sectorDisplay.js";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateSectorModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [isFarm, setIsFarm] = useState(false);
  const [isMealProvider, setIsMealProvider] = useState(false);
  const [messName, setMessName] = useState("");
  const [isSalesPoint, setIsSalesPoint] = useState(false);
  const [providerId, setProviderId] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setName(details.name || "");
      setMessName(details.messName || "");
      setIsFarm(parseInt(details.isFarm) === 1);
      setIsMealProvider(parseInt(details.isMealProvider) === 1);
      setIsSalesPoint(parseInt(details.isSalesPoint) === 1);
      setProviderId(details?.providerConsumerRecord?.providerId || "");
      setDescription(details.description || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [mealProviders, setMealProviders] = useState([]);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("name", name);
      payload.append("isFarm", isFarm ? 1 : 0);
      payload.append("isMealProvider", isMealProvider ? 1 : 0);
      payload.append("messName", messName);
      payload.append("isSalesPoint", isSalesPoint ? 1 : 0);
      payload.append("providerId", providerId);
      payload.append("description", description);
      payload.append("status", status);

      const svc = new SectorService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Sector updated successfully";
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

  async function getSupplements() {
    try {
      const providers = await new SectorService().getMealProviders();
      setMealProviders(providers);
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
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Sector"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Textinput
          label="Name"
          placeholder="Enter Name here"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Textinput
          label="Sector Code"
          type="text"
          value={sectorCodeText(details)}
          readonly
          className="cursor-not-allowed opacity-70"
          description="Assigned automatically by HRM and shared with connected systems."
        />
        <Checkbox
          label="Is Farm"
          type="checkbox"
          value={isFarm}
          onChange={() => setIsFarm(!isFarm)}
          activeClass="outline-1 outline-primary-500 bg-primary-500"
        />
        <Checkbox
          label="Is Meal Provider"
          type="checkbox"
          value={isMealProvider}
          onChange={() => setIsMealProvider(!isMealProvider)}
          activeClass="outline-1 outline-primary-500 bg-primary-500"
        />
        <Checkbox
          label="Is Sales Point"
          type="checkbox"
          value={isSalesPoint}
          onChange={() => setIsSalesPoint(!isSalesPoint)}
          activeClass="outline-1 outline-primary-500 bg-primary-500"
        />
        {isMealProvider ? (
          <Textinput
            label="Mess Name"
            placeholder="Mess Name"
            type="text"
            value={messName}
            onChange={(e) => setMessName(e.target.value)}
            required
          />
        ) : (
          <Select
            label="Select Meal Provider"
            placeholder="Select Meal Provider"
            options={mealProviders}
            value={providerId}
            onChange={(e) => setProviderId(e?.target?.value)}
          />
        )}
        <Textarea
          label="Description"
          placeholder="Description Details here"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </UpdateModal>
  );
};

export default UpdateSectorModal;
