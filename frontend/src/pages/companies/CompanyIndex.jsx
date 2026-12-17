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
import ImagePreview from "@/components/ui/ImagePreview";
import noImage from "@/assets/images/avatar/no-image.svg";
import CompanyService from "@/services/CompanyService";
import CompanyActions, { CompanyStatus } from "./CompanyActions";
import {
  defaults,
  filter,
  name,
  statuses,
  pdfColumns,
  text,
} from "./companyFields";
import "../employees/css/Employees.css";
import "./Company.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

/** Keeps the list heading and create action together as a small page component. */
function CompanyPageHeader() {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>COMPANIES</h1>
        <p>Manage company identity, contact information and registration.</p>
      </div>
      <Renderer permissions={[permissions.company.create]}>
        <Link className="employee-button primary" to="/company-create">
          <Icon icon="heroicons:plus" />
          Add company
        </Link>
      </Renderer>
    </header>
  );
}

/** Builds export values from the current filtered rows without changing the table data. */
function companyExportRows(rows) {
  return rows.map((company) => ({
    Name: company.nameEn,
    "Name Bangla": company.nameBn,
    "Slogan (English)": company.sloganEn,
    "Slogan (Bangla)": company.sloganBn,
    Mobile: company.mobile,
    Phone: company.phone,
    Email: company.email,
    Website: company.website,
    TIN: company.tin,
    BIN: company.bin,
    "Address (English)": company.addressEn,
    "Address (Bangla)": company.addressBn,
    "Other information": company.comEx,
    Status: company.status,
  }));
}

/** Presents the unchanged company fields, search/reset actions, and report actions. */
function CompanySearchPanel({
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
      label: "Search companies",
      placeholder: "Name, phone, email or TIN",
    },
    { key: "status", label: "Status", type: "select", options: statuses },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));

  return (
    <GlobalFilters
      title="Find companies"
      fields={fields}
      columns={3}
      loading={loading}
      onSearch={() => {
        // Apply the draft values only when the user presses Search.
        setQuery({ ...draft });
        setPrint(false);
      }}
      onReset={() => {
        // Reset both the visible fields and the active filter together.
        const cleanFilters = defaults();
        setDraft(cleanFilters);
        setQuery(cleanFilters);
        setPrint(false);
      }}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={companyExportRows(rows)} />
          <Renderer permissions={[permissions.company.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              disabled={loading}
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

/** Shows the company records in the existing interactive table layout. */
function CompanyOverviewTable({ rows, loading, onRefresh, query }) {
  const columns = [
    {
      name: "Company",
      width: "22%",
      sortable: true,
      selector: name,
      cell: (company) => (
        <div className="company-table-name">
          <ImagePreview
            src={company.image}
            fallback={noImage}
            className="company-table-image"
            label={name(company)}
          />
          <div>
            <strong>{name(company)}</strong>
            <p>
              {text(company.nameBn)} · #{company.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      name: "Contact",
      width: "24%",
      cell: (company) => (
        <div className="company-contact-values">
          <p><strong>Mobile:</strong> {text(company.mobile)} <span>·</span> <strong>Phone:</strong> {text(company.phone)}</p>
          <p><strong>Email:</strong> {text(company.email)}</p>
          <p><strong>Website:</strong> {text(company.website)}</p>
        </div>
      ),
    },
    {
      name: "Slogan",
      width: "9%",
      cell: (company) => (
        <div>
          {text(company.sloganEn)}
          <p>{text(company.sloganBn)}</p>
        </div>
      ),
    },
    {
      name: "Address",
      width: "16%",
      cell: (company) => (
        <div>
          {text(company.addressEn)}
          <p>{text(company.addressBn)}</p>
        </div>
      ),
    },
    {
      name: "Registration",
      width: "11%",
      cell: (company) => (
        <div>
          TIN: {text(company.tin)}
          <p>BIN: {text(company.bin)}</p>
        </div>
      ),
    },
    {
      name: "Other information",
      width: "5%",
      cell: (company) => text(company.comEx),
    },
    {
      name: "Status",
      width: "8%",
      cell: (company) => (
        <Renderer
          permissions={[permissions.company.approved]}
          status={company.status}
        >
          <CompanyStatus
            details={company}
            label={company.status}
            onSuccess={onRefresh}
          />
        </Renderer>
      ),
    },
    {
      name: "Actions",
      width: "5%",
      cell: (company) => <CompanyActions row={company} onSuccess={onRefresh} />,
    },
  ];

  const summary = (
    <>
      <span>
        <strong>{rows.length}</strong> Companies
      </span>
      <span>
        <strong>
          {
            rows.filter(
              (row) => String(row.status).toLowerCase() === "approved"
            ).length
          }
        </strong>{" "}
        Approved
      </span>
      <span>
        <strong>
          {
            rows.filter(
              (row) => String(row.status).toLowerCase() === "declined"
            ).length
          }
        </strong>{" "}
        Declined
      </span>
    </>
  );

  return (
    <GlobalTable
      key={JSON.stringify(query)}
      title="Company Overview"
      description="Company records and contact information."
      columns={columns}
      data={rows}
      loading={loading}
      summary={summary}
    />
  );
}

/** Loads, filters, and switches the company index between table and print modes. */
export default function CompanyIndex() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(defaults);
  const [print, setPrint] = useState(false);

  // Refreshing increments the request key and re-runs the list request.
  const refresh = useCallback(() => setRetry((count) => count + 1), []);

  // Ignore stale responses when the page unmounts or a newer request starts.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    new CompanyService()
      .getAll()
      .then((data) => {
        if (active) setCompanies(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load companies. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retry]);

  // Derive visible records from the loaded data and the last applied filters.
  const filteredCompanies = useMemo(
    () => filter(companies, query),
    [companies, query]
  );

  return (
    <div className="employee-list-page company-page">
      <CompanyPageHeader />
      <CompanySearchPanel
        rows={filteredCompanies}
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
        <Renderer permissions={[permissions.company.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="Companies"
              filename="companies.pdf"
              data={filteredCompanies}
              columns={pdfColumns}
              detailFields={[]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <CompanyOverviewTable
          rows={filteredCompanies}
          loading={loading}
          onRefresh={refresh}
          query={query}
        />
      )}
    </div>
  );
}
