import { useState } from "react";
import DeleteDialog from "@/components/ui/DeleteDialog";
import SectorService, { sectorLabel } from "@/services/SectorService";

const DeleteSectorDialog = ({ name, code, sectorCode, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  // `name (code)` in the confirmation copy; never fall back to the row id.
  const label = sectorLabel({ name, sectorCode: sectorCode ?? code });
  const message =
    label && label !== "—"
      ? `Are you sure you want to delete ${label}?`
      : "Are you sure you want to delete this Sector?";

  async function onConfirm() {
    try {
      const svc = new SectorService();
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
      message={message}
    ></DeleteDialog>
  );
};

export default DeleteSectorDialog;
