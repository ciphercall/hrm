import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "../../bazar/BazarCommon";
import { value } from "../../bazar/bazarFields";

// Note text-এ থাকা বাংলা/ইংরেজি বড় সংখ্যাগুলোতে হাজারের comma বসায়।
function formatNoteNumbers(note) {
  return value(note)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" | ")
    .replace(/[০-৯]+|[0-9]+/g, (digits) => {
      if (digits.length <= 3) return digits;
      const tail = digits.slice(-3);
      const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      return `${head},${tail}`;
    });
}

// Filter করা items-এর PDF columns ও summary বানায়।
export default function BazarItemPrint({ model }) {
  const columns = [
    { key: "id", label: "ID", width: "5%", lines: (row) => [value(row.id)] },
    {
      key: "itemName",
      label: "Item name",
      width: "38%",
      lines: (row) => [value(row.itemName)],
    },
    {
      key: "unit",
      label: "Unit",
      width: "7%",
      lines: (row) => [value(row.unit)],
    },
    {
      key: "note",
      label: "Note",
      width: "50%",
      lines: (row) => [formatNoteNumbers(row.note)],
    },
  ].map((column) => ({
    ...column,
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
  }));
  return (
    <Renderer permissions={[permissions.bazarItem.print]}>
      <Pdf
        title="Bazar Items"
        filename="bazar-items.pdf"
        data={model.rows}
        totalRows={model.rows.length}
        columns={columns}
        summarySections={[
          {
            title: "Applied filters",
            fields: Object.entries(model.query)
              .filter(([, value]) => value)
              .map(([key, value]) => ({
                label: key === "search" ? "Search" : "Unit",
                value,
              })),
          },
        ]}
      />
    </Renderer>
  );
}
