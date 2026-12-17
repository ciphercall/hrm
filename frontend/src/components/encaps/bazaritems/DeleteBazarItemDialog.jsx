import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import BazarItemService from "@/services/BazarItemService";

const DeleteBazarItemDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new BazarItemService();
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
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this Bazar Item?"}
    ></DeleteDialog>
  );
};

export default DeleteBazarItemDialog;
