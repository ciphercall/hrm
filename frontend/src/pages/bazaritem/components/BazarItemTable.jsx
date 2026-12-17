import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { value } from "../../bazar/bazarFields";
import BazarItemActions from "./BazarItemActions";

// Item ID/name/unit/note ও action column-সহ overview এবং unit count দেখায়।
export default function BazarItemTable({ model, onEdit }) {
  const columns = [
    { name: "ID", width: "50px", sortable: true, selector: (row) => row.id },
    {
      name: "Item name",
      width: "32%",
      sortable: true,
      selector: (row) => row.itemName,
    },
    {
      name: "Unit",
      width: "70px",
      sortable: true,
      selector: (row) => row.unit,
    },
    { name: "Note", selector: (row) => value(row.note) },
    {
      name: "Actions",
      width: "100px",
      cell: (row) => (
        <BazarItemActions row={row} refresh={model.refresh} onEdit={onEdit} />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Bazar Item Overview"
      data={model.rows}
      loading={model.loading}
      columns={columns}
      summary={
        <>
          <span>
            <strong>{model.rows.length}</strong> Items
          </span>
          <span>
            <strong>
              {new Set(model.rows.map((row) => row.unit).filter(Boolean)).size}
            </strong>{" "}
            Units
          </span>
        </>
      }
    />
  );
}
