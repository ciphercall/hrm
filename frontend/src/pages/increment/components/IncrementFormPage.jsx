import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import IncrementFormPanel from "./IncrementFormPanel";
import useIncrementForm from "../hooks/useIncrementForm";
import { groups } from "../incrementFormConfig";
import "../../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "../Increment.css";

// Increment hook data-কে layout, step indicator ও form panel-এ পাঠায়।
export default function IncrementFormPage({ id }) {
  const state = useIncrementForm(id);
  const { edit } = state;

  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit increment" : "Add increment"}</h1>
          <p>
            Set the increment scope and schedule, then review before saving.
          </p>
        </div>
        <Link className="employee-button back-arrow-button" to="/increment">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <IncrementFormPanel {...state} groups={groups} />
      </div>
    </div>
  );
}
