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
import AddOptionModal from "@/components/ui/AddOptionModal";
import { getErrorMessage } from "@/lib/errorEnvelope";

const AddNewBazarItemOption = ({ onSuccess }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [itemName, setItemName] = useState("");
  const [unit, setUnit] = useState("");
  const [note, setNote] = useState("");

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
      payload.append("itemName", itemName);
      payload.append("unit", unit);
      payload.append("note", note);

      const svc = new BazarItemService();
      await svc.create(payload);

      // Reset states
      setItemName("");
      setUnit("");
      setNote("");

      setOpen(false);
      const msg = "New item added successfully";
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

  return (
    <AddOptionModal
      className="max-w-xl bazar-item-option-modal"
      themeClass="bazar-item-option-modal-header"
      centered
      labelClass="bazar-add-item-trigger"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Add New Item"
      label="Add New Item"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Textinput
          label="Item Name"
          placeholder="Item Name"
          type="text"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
        />
        <Select
          label="Unit"
          placeholder="Unit"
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
        />
        <Textarea
          label="Note"
          placeholder="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </AddOptionModal>
  );
};

export default AddNewBazarItemOption;
