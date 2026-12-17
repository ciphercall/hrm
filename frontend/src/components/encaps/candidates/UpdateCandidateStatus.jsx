import { useRef } from "react";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import { isNotificationError } from "@/components/ui/statusUpdateError";
import CandidateService from "@/services/CandidateService";
import {
  candidateName,
  statusOptions,
} from "@/pages/candidate/candidateFields";

export default function UpdateCandidateStatus({ onSuccess, ...props }) {
  const updated = useRef(null);
  async function update(id, status) {
    const service = new CandidateService();
    try {
      await service.updateStatus(id, status);
    } catch (error) {
      if (!isNotificationError(error)) throw error;
      // The server may commit the status before attempting to send an SMS.
      let record;
      try {
        record = await service.getOne(id);
      } catch {
        throw error;
      }
      if (
        String(record?.status || "")
          .trim()
          .toLowerCase() !== status.toLowerCase()
      )
        throw error;
      updated.current = { id, status };
      return {
        warning: "Status updated, but the notification could not be sent.",
      };
    }
    updated.current = { id, status };
  }
  function success() {
    const record = updated.current;
    updated.current = null;
    return onSuccess?.(record);
  }
  return (
    <GlobalStatusUpdate
      {...props}
      title="Candidate status update"
      options={statusOptions}
      onUpdate={update}
      onSuccess={success}
      recordLabel={candidateName}
    />
  );
}
