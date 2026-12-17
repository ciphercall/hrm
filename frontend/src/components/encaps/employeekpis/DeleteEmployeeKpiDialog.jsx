import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import EmployeeKpiService from "@/services/EmployeeKpiService";

const DeleteEmployeeKpiDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new EmployeeKpiService();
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
      message={"Are you sure you want to delete this Employee KPI?"}
    ></DeleteDialog>
  );
};

export default DeleteEmployeeKpiDialog;
