import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import AssessmentResultService from "@/services/AssessmentResultService";

const DeleteAsmntResultDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new AssessmentResultService();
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
      message={"Are you sure you want to delete this assessment result?"}
    ></DeleteDialog>
  );
};

export default DeleteAsmntResultDialog;
