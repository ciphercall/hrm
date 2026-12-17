import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import WorkerAttendanceService from "@/services/WorkerAttendanceService";

const DeleteWorkerAttendance = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new WorkerAttendanceService();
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
      message={"Are you sure you want to delete this W Attendance?"}
    ></DeleteDialog>
  );
};

export default DeleteWorkerAttendance;
