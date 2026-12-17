import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import BonusService from "@/services/BonusService";

const DeleteBonusSumDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new BonusService();

      const params = new URLSearchParams(id);
      const bonus_date = params.get("bonus_date");
      const sectorId = params.get("sectorId");

      const data = await svc.deleteBonusSum(bonus_date, sectorId);

      await onSuccess();
      setOpen(false);
    } catch (err) {
      console.error("Error deleting bonus sum:", err);
    }
  }

  return (
    <DeleteDialog
      open={open}
      setOpen={setOpen}
      title="Delete Bonus Sum"
      label="Delete"
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this Bonus Sum?"}
    />
  );
};

export default DeleteBonusSumDialog;
