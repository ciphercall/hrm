import { useParams } from "react-router-dom";
import EmployeeFacilityForm from "./EmployeeFacilityForm";
export default function UpdateEmpFac() {
  const { id } = useParams();
  return <EmployeeFacilityForm key={id} id={id} />;
}
