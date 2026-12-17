import React, { useState } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import permissions from "@/constant/permissions";
import { statusOptions } from "../leaveFields";

// Filtered leave নির্বাচন এবং shared bulk status dialog নিয়ন্ত্রণ করে।
export default function LeaveBulkActions({
  rows,
  selected,
  setSelected,
  loading,
  onUpdate,
  onSuccess,
}) {
  const [bulkOpen, setBulkOpen] = useState(false);
  return (
    <Renderer permissions={[permissions.leave.approved]}>
      <div className="leave-bulk">
        <label>
          <input
            type="checkbox"
            disabled={loading || !rows.length}
            checked={!!rows.length && selected.length === rows.length}
            onChange={(event) =>
              setSelected(event.target.checked ? rows.map((row) => row.id) : [])
            }
          />
          Select all filtered leaves
        </label>
        <span>{selected.length} selected</span>
        <button
          className="employee-button"
          disabled={loading || !selected.length}
          onClick={() => setBulkOpen(true)}
        >
          Update selected status
        </button>
        <GlobalStatusUpdate
          open={bulkOpen}
          setOpen={setBulkOpen}
          hideTrigger
          details={{ id: "bulk", status: "" }}
          recordLabel={selected.length + " selected leaves"}
          options={statusOptions}
          onUpdate={onUpdate}
          onSuccess={onSuccess}
        />
      </div>
    </Renderer>
  );
}
