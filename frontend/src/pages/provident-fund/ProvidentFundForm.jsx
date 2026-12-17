import React from "react";
import { useParams } from "react-router-dom";
import useProvidentFundForm from "./hooks/useProvidentFundForm";
import ProvidentFundFormPage from "./components/ProvidentFundFormPage";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./ProvidentFund.css";

// Route id থাকলে edit, না থাকলে withdrawal mode চালু করে।
export function ProvidentFundFormContent({ id }) {
  const model = useProvidentFundForm(id);
  return <ProvidentFundFormPage model={model} />;
}

// URL parameter edit record-এ পাঠায় এবং record বদলালে state reset করে।
export default function ProvidentFundForm() {
  const { id } = useParams();
  return <ProvidentFundFormContent key={id || "create"} id={id} />;
}
