import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import SMSService from "@/services/SMSService";

export default function DeleteSMSDialog({
  name,
  id,
  onSuccess,
  open,
  setOpen,
  hideTrigger = false,
}) {
  return (
    <GlobalDeleteConfirmation
      id={id}
      name={name || `SMS setting #${id}`}
      title="Delete SMS configuration"
      description={`Delete ${name || `SMS setting #${id}`}? This will permanently remove this gateway configuration.`}
      actionLabel="Delete"
      onDelete={(recordId) => new SMSService().delete(recordId)}
      onSuccess={onSuccess}
      open={open}
      setOpen={setOpen}
      hideTrigger={hideTrigger}
    />
  );
}
