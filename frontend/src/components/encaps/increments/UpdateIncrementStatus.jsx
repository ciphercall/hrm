import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import IncrementService from "@/services/IncrementService";
import {
  incrementName,
  statusOptions,
} from "@/pages/increment/incrementFields";
const update = (id, status) => new IncrementService().updateStatus(id, status);
export default function UpdateIncrementStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Increment status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={incrementName}
    />
  );
}
