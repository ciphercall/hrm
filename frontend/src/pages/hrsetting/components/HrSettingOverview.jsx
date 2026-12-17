import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { tableColumns } from "./HrSettingColumns";

// Filter করা rows ও approved/pending count-গুলো HR settings table-এ দেখায়।
/** Presents the HR settings table and its existing record-count summary. */
function HrSettingOverview({ rows, query, loading, onRefresh }) {
  const approved = rows.filter(
    (row) => String(row.status).toLowerCase() === "approved"
  ).length;
  const pending = rows.filter(
    (row) => String(row.status).toLowerCase() === "pending"
  ).length;

  return (
    <GlobalTable
      key={JSON.stringify(query)}
      title="HR Settings Overview"
      description="Organization rates and policy defaults."
      data={rows}
      columns={tableColumns(onRefresh)}
      loading={loading}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Settings
          </span>
          <span>
            <strong>{approved}</strong> Approved
          </span>
          <span>
            <strong>{pending}</strong> Pending
          </span>
        </>
      }
      emptyMessage="No HR settings match these filters."
    />
  );
}

export default HrSettingOverview;
