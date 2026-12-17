import { useParams } from "react-router-dom";
import InterviewForm from "./InterviewForm";
export default function InterviewUpdate() {
  const { id } = useParams();
  return <InterviewForm key={id} id={id} />;
}
