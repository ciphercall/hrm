import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { employeeContent } from "../config/content";

/** পেজের শিরোনাম ও অনুমতি-নির্ভর employee তৈরির লিংক দেখায়। */
export default function EmployeeIndexHeader() {
  return (
    <header className="circular-page-heading">
      <div>
        <h1>{employeeContent.pageTitle}</h1>
        <p>{employeeContent.pageDescription}</p>
      </div>
      <Renderer permissions={[permissions.employee.create]}>
        <Link
          className="global-filters-link global-filters-add"
          to="/employee-create"
        >
          <Icon icon="heroicons:plus" />
          {employeeContent.addEmployee}
        </Link>
      </Renderer>
    </header>
  );
}
