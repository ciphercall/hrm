import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import InterviewService from "@/services/InterviewService";
import {
  candidateName,
  statusOptions,
} from "@/pages/interview/interviewFields";
const update = (id, status) => new InterviewService().updateStatus(id, status);
export default function UpdateInterviewStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Interview status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={candidateName}
    />
  );
}
