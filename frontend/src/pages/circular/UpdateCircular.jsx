import { useParams } from "react-router-dom";
import CircularForm from "./CircularForm";

export default function UpdateCircular() {
  const { id } = useParams();
  return <CircularForm key={id} id={id} />;
}
