import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import AssessmentResultService from "@/services/AssessmentResultService";
import { statuses } from "../bazar/bazarFields";
export default function AsmntResultStatusUpdate(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      options={statuses}
      title="Update assessment result status"
      recordLabel={(r) => `Result #${r.id}`}
      onUpdate={(id, status) =>
        new AssessmentResultService().updateStatus(id, status)
      }
    />
  );
}
