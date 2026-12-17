import { Link } from "react-router-dom";
export default function UpdateLeaveTypeModal({ details }) {
  return details?.id ? (
    <Link className="employee-button" to={`/leave-type-edit/${details.id}`}>
      Edit
    </Link>
  ) : null;
}
