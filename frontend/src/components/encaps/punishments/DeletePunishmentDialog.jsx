import { useState } from "react";
import DeleteDialog from "@/components/ui/DeleteDialog";
import PunishmentService from "@/services/PunishmentService";

const DeletePunishmentDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new PunishmentService();
      const data = await svc.delete(id);

      await onSuccess();
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  return (
    <DeleteDialog
      open={open}
      setOpen={setOpen}
      title="Delete"
      label="Delete"
      labelClass="btn-danger"
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this Punishment?"}
    ></DeleteDialog>
  );
};

export default DeletePunishmentDialog;
