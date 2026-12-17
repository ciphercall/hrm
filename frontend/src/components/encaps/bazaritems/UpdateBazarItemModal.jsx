import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import BazarItemService from "@/services/BazarItemService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateBazarItemModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [itemName, setItemName] = useState("");
  const [unit, setUnit] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (details) {
      setItemName(details.itemName || "");
      setUnit(details.unit || "");
      setNote(details.note || "");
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
      payload.append("itemName", itemName);
      payload.append("unit", unit);
      payload.append("note", note);

      const svc = new BazarItemService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Bazar Item updated successfully";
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
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Bazar Item"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Textinput
          label="Enter Item Name"
          placeholder="Item Name"
          type="text"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          required
        />
        <Select
          label="Unit"
          placeholder="Select Unit"
          options={[
            { label: "Piece", value: "Piece" },
            { label: "Kg", value: "Kg" },
            { label: "Gram", value: "Gram" },
            { label: "Litter", value: "Litter" },
            { label: "Miter", value: "Miter" },
            { label: "Bag", value: "Bag" },
            { label: "Inch", value: "Inch" },
            { label: "Hali", value: "Hali" },
            { label: "Dozon", value: "Dozon" },
          ]}
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          required
        />
        <Textarea
          label="Note"
          placeholder="Note Details here"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </UpdateModal>
  );
};

export default UpdateBazarItemModal;
