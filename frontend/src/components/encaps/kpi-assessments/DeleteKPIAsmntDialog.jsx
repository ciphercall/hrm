import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import KPIAssessmentService from "@/services/KPIAssessmentService";

const DeleteKPIAsmntDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new KPIAssessmentService();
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
      message={"Are you sure you want to delete this assessment?"}
    ></DeleteDialog>
  );
};

export default DeleteKPIAsmntDialog;
