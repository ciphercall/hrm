import { CandidateDetailsContent } from "@/pages/candidate/CandidateDetails";
export default function CandidateDetails({ details }) {
  return details ? (
    <CandidateDetailsContent row={details} />
  ) : (
    <p role="status">Loading candidate details…</p>
  );
}
