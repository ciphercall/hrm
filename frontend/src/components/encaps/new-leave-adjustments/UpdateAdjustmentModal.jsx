import { Link } from "react-router-dom";
export default function UpdateAdjustmentModal({ details }) {
  return details?.id ? (
    <Link
      className="employee-button"
      to={`/new-leave-adjustment-edit/${details.id}`}
    >
      Edit
    </Link>
  ) : null;
}
