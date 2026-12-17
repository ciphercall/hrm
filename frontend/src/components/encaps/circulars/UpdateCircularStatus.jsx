import React from "react";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import CircularService from "@/services/CircularService";
const options = [
  { label: "Published", value: "published" },
  { label: "Closed", value: "closed" },
  { label: "Pending", value: "pending" },
];
const updateStatus = (id, status) =>
  new CircularService().updateStatus(id, status);
export default function UpdateCircularStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Circular status update"
      options={options}
      onUpdate={updateStatus}
      recordLabel={(record) => record.cName || record.cId}
    />
  );
}
