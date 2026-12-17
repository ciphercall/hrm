import React from "react";
import { useParams } from "react-router-dom";
import EmployeeForm from "./EmployeeForm";
export default function EmployeeUpdate() {
  const { id } = useParams();
  // URL-এর employee id একই add/edit form-এ পাঠিয়ে update mode চালু করে।
  return <EmployeeForm key={id} id={id} />;
}
