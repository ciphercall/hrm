import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";

// Page title, create permission, এবং selected employee-র yearly summary দেখায়।
export default function LeaveIndexHeader({ years }) {
  return (
    <>
      <header className="employee-page-heading">
        <div>
          <h1>LEAVES</h1>
          <p>Manage leave schedules, requests and approvals.</p>
        </div>
        <Renderer permissions={[permissions.leave.create]}>
          <Link className="employee-button primary" to="/leave-create">
            <Icon icon="heroicons:plus" />
            Add leave
          </Link>
        </Renderer>
      </header>
      {!!Object.keys(years).length && (
        <div className="leave-years">
          {Object.entries(years).map(([year, days]) => (
            <span key={year}>
              <strong>{year}</strong> · {days} approved leave days
            </span>
          ))}
        </div>
      )}
    </>
  );
}
