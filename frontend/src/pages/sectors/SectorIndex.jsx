import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import SectorService from "@/services/SectorService";
import { sectorCodeOf, sectorCodeText } from "../../utils/sectorDisplay.js";
import SectorActions, { SectorStatus } from "./SectorActions";
import {
  defaults,
  filter,
  name,
  providerLabel,
  text,
  yes,
  statuses,
  pdfColumns,
} from "./sectorFields";
import "../employees/css/Employees.css";
import "./Sector.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const typeOptions = [
  { value: "farm", label: "Farm" },
  { value: "meal-provider", label: "Meal provider" },
  { value: "sales-point", label: "Sales point" },
];

/** Keeps the sector page heading and create permission in one component. */
function SectorPageHeader() {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>SECTORS</h1>
        <p>Manage locations, farm flags and meal provider relationships.</p>
      </div>
      <Renderer permissions={[permissions.sector.create]}>
        <Link className="employee-button primary" to="/sector-create">
          <Icon icon="heroicons:plus" />
          Add sector
        </Link>
      </Renderer>
    </header>
  );
}

/** Keeps the CSV headings stable and exports only the rows matching the filters. */
function sectorExportRows(rows) {
  return rows.map((sector) => ({
    Code: sectorCodeOf(sector) ?? "",
    Name: sector.name,
    Farm: yes(sector.isFarm) ? "Yes" : "No",
    "Meal provider": yes(sector.isMealProvider) ? "Yes" : "No",
    "Mess name": sector.messName,
    "Sales point": yes(sector.isSalesPoint) ? "Yes" : "No",
    "Meal provider sector": providerLabel(sector),
    Description: sector.description,
    Status: sector.status,
  }));
}

/** Presents the existing sector filters, CSV export, and print-view toggle. */
function SectorSearchPanel({
  rows,
  loading,
  draft,
  setDraft,
  setQuery,
  onRefresh,
  print,
  setPrint,
}) {
  const fields = [
    {
      key: "search",
      label: "Search sectors",
      placeholder: "Name, code, mess or description",
    },
    { key: "type", label: "Sector type", type: "select", options: typeOptions },
    { key: "status", label: "Status", type: "select", options: statuses },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));

  return (
    <GlobalFilters
      title="Find sectors"
      fields={fields}
      columns={3}
      loading={loading}
      onSearch={() => {
        // Commit filter edits only when Search is pressed.
        setQuery({ ...draft });
        setPrint(false);
      }}
      onReset={() => {
        // Reset draft and applied values together so the table updates immediately.
        const cleanFilters = defaults();
        setDraft(cleanFilters);
        setQuery(cleanFilters);
        setPrint(false);
      }}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={sectorExportRows(rows)} />
          <Renderer permissions={[permissions.sector.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              onClick={() => setPrint((value) => !value)}
            >
              <Icon icon="heroicons:printer" />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}

/** Displays all sector attributes directly in the main table. */
function SectorOverviewTable({ rows, loading, onRefresh }) {
  const columns = [
    {
      name: "Sector",
      width: "16%",
      sortable: true,
      selector: name,
      cell: (sector) => (
        <div>
          <strong>{name(sector)}</strong>
          <p>#{sector.id}</p>
        </div>
      ),
    },
    {
      name: "Code",
      width: "8%",
      sortable: true,
      selector: (sector) => sectorCodeText(sector),
      cell: (sector) => (
        <span className="sector-code-cell">{sectorCodeText(sector)}</span>
      ),
    },
    {
      name: "Farm",
      width: "7%",
      cell: (sector) => (yes(sector.isFarm) ? "Yes" : "No"),
    },
    {
      name: "Meal provider",
      width: "9%",
      cell: (sector) => (yes(sector.isMealProvider) ? "Yes" : "No"),
    },
    {
      name: "Mess name",
      width: "10%",
      cell: (sector) => text(sector.messName),
    },
    {
      name: "Sales point",
      width: "8%",
      cell: (sector) => (yes(sector.isSalesPoint) ? "Yes" : "No"),
    },
    {
      name: "Meal provider sector",
      width: "12%",
      cell: (sector) => providerLabel(sector),
    },
    {
      name: "Description",
      width: "14%",
      selector: (sector) => text(sector.description),
      cell: (sector) => text(sector.description),
    },
    {
      name: "Status",
      width: "9%",
      cell: (sector) => (
        <Renderer
          permissions={[permissions.sector.approved]}
          status={sector.status}
        >
          <SectorStatus
            details={sector}
            label={sector.status}
            onSuccess={onRefresh}
          />
        </Renderer>
      ),
    },
    {
      name: "Actions",
      width: "7%",
      cell: (sector) => <SectorActions row={sector} onSuccess={onRefresh} />,
    },
  ];

  const summary = (
    <>
      <span>
        <strong>{rows.length}</strong> Sectors
      </span>
      <span>
        <strong>{rows.filter((row) => yes(row.isFarm)).length}</strong> Farms
      </span>
      <span>
        <strong>{rows.filter((row) => yes(row.isMealProvider)).length}</strong>{" "}
        Meal providers
      </span>
    </>
  );

  return (
    <GlobalTable
      title="Sector Overview"
      description="Sector type and meal service relationships."
      data={rows}
      columns={columns}
      loading={loading}
      summary={summary}
    />
  );
}

/** Loads sector data, derives filtered records, and selects table or print mode. */
export default function SectorIndex() {
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(defaults);
  const [print, setPrint] = useState(false);

  // Re-fetch the list when the user retries or refreshes the index.
  const refresh = useCallback(() => setRetry((count) => count + 1), []);

  // Prevent an old request from updating the page after unmount or refresh.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    new SectorService()
      .getAll()
      .then((data) => {
        if (active) setSectors(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load sectors. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retry]);

  // Keep filtering derived from source data rather than duplicating stored rows.
  const filteredSectors = useMemo(
    () => filter(sectors, query),
    [sectors, query]
  );

  return (
    <div className="employee-list-page sector-page">
      <SectorPageHeader />
      <SectorSearchPanel
        rows={filteredSectors}
        loading={loading}
        draft={draft}
        setDraft={setDraft}
        setQuery={setQuery}
        onRefresh={refresh}
        print={print}
        setPrint={setPrint}
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.sector.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="Sectors"
              filename="sectors.pdf"
              data={filteredSectors}
              columns={pdfColumns}
              detailFields={[]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <SectorOverviewTable
          rows={filteredSectors}
          loading={loading}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}
