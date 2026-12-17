import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";

// Page title এবং create permission অনুযায়ী Add policy link দেখায়।
export default function PolicyIndexHeader() {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>LEAVE POLICIES</h1>
        <p>
          Manage leave entitlement, eligibility and effective policy periods.
        </p>
      </div>
      <Renderer permissions={[permissions.newLeavePolicy.create]}>
        <Link className="employee-button primary" to="/new-lvp-create">
          <Icon icon="heroicons:plus" />
          Add policy
        </Link>
      </Renderer>
    </header>
  );
}
