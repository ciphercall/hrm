import React from "react";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import CircularService from "@/services/CircularService";
const deleteCircular = (id) => new CircularService().delete(id);
export default function DeleteCircularDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this circular"}
      title="Delete circular"
      onDelete={deleteCircular}
    />
  );
}
