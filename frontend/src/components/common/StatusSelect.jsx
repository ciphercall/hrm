import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React from "react";

export default function StatusSelect({ value = "pending", onChange }) {
  return (
    <SearchableNativeSelect
      className="h-8 rounded border border-slate-300 bg-white px-2 text-xs dark:bg-slate-900 dark:border-slate-700"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    >
      <option value="pending">Pending</option>
      <option value="approved">Approved</option>
      <option value="declined">Declined</option>
    </SearchableNativeSelect>
  );
}
