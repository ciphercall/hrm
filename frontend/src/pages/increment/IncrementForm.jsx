import React from "react";
import { useParams } from "react-router-dom";
import IncrementFormPage from "./components/IncrementFormPage";

// Route id দিয়ে create/edit mode-এর IncrementFormPage চালায়।
export function IncrementFormContent({ id }) {
  return <IncrementFormPage id={id} />;
}

export default function IncrementForm() {
  const { id } = useParams();
  return <IncrementFormContent key={id || "create"} id={id} />;
}
