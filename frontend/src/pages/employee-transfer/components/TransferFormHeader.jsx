import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";

// Form-এর শিরোনাম ও transfer তালিকায় ফেরার লিংক দেখায়।
export default function TransferFormHeader({ edit }) {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>{edit ? "Edit employee transfer" : "Add employee transfer"}</h1>
        <p>
          Review the current assignment and choose the transfer destination.
        </p>
      </div>
      <Link
        className="employee-button back-arrow-button"
        to="/employee-transfers"
      >
        <span className="back-arrow-icon">
          <Icon icon="heroicons:arrow-left" />
        </span>
        Back
      </Link>
    </header>
  );
}
