import defaultAvatar from "@/components/ui/defaultAvatar";
import { fileUrl } from "./candidateFields";
import ImagePreview from "@/components/ui/ImagePreview";
export default function CandidateImage({
  src,
  gender,
  className = "candidate-avatar",
}) {
  return (
    <ImagePreview
      src={fileUrl(src)}
      fallback={defaultAvatar(gender)}
      className={className}
      label="Candidate photo"
    />
  );
}
