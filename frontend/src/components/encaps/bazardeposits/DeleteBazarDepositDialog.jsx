import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import BazarDepositService from "@/services/BazarDepositService";

const DeleteBazarDepositDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new BazarDepositService();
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
      message={"Are you sure you want to delete this Bazar Deposit?"}
    ></DeleteDialog>
  );
};

export default DeleteBazarDepositDialog;
