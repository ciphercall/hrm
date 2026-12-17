import { Link } from "react-router-dom";
export default function UpdateLeaveModal({ details }) {
  return details?.id ? (
    <Link className="employee-button" to={`/leave-edit/${details.id}`}>
      Edit
    </Link>
  ) : null;
}
