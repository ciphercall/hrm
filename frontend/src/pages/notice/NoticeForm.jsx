import React from "react";
import { useParams } from "react-router-dom";
import NoticeFormPage from "./components/NoticeFormPage";

// Route id নিয়ে একই component-এ create ও edit mode চালায়।
export function NoticeFormContent({ id }) {
  return <NoticeFormPage id={id} />;
}

export default function NoticeForm() {
  const { id } = useParams();
  return <NoticeFormContent key={id || "create"} id={id} />;
}
