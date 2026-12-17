import { useParams } from "react-router-dom";
import CandidateForm from "./CandidateForm";
export default function UpdateCandidate() {
  const { id } = useParams();
  return <CandidateForm key={id} id={id} />;
}
