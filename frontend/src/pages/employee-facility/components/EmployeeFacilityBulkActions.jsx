import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import { statusOptions } from "../facilityFields";
import { employeeFacilityContent } from "../config/content";

/** নির্বাচিত facility-এর bulk status action ও confirmation modal পরিচালনা করে। */
export default function EmployeeFacilityBulkActions({
  selected,
  open,
  canApprove,
  onOpen,
  onClear,
  onSetOpen,
  onUpdate,
  onSuccess,
}) {
  if (!canApprove) return null;

  return (
    <>
      {selected.length > 0 && (
        <div className="facility-bulk-bar">
          <strong>
            {selected.length} {employeeFacilityContent.selected}
          </strong>
          <button
            type="button"
            className="employee-button primary"
            onClick={onOpen}
          >
            {employeeFacilityContent.updateSelected}
          </button>
          <button type="button" className="employee-button" onClick={onClear}>
            {employeeFacilityContent.clearSelection}
          </button>
        </div>
      )}
      <GlobalStatusUpdate
        open={open}
        setOpen={onSetOpen}
        hideTrigger
        details={{ id: "selected-facilities", status: "mixed" }}
        title={employeeFacilityContent.bulkTitle}
        options={statusOptions}
        recordLabel={`${selected.length} ${employeeFacilityContent.selectedLabel}`}
        onUpdate={onUpdate}
        onSuccess={onSuccess}
      />
    </>
  );
}
