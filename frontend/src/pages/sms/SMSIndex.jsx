import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import SMSService from "@/services/SMSService";
import { smsPdfColumns, smsSearchText } from "./smsFields";
import SMSRowActions from "./components/SMSRowActions";
import SMSConfigurationModal from "./components/SMSConfigurationModal";
import ExpandedSMS from "./components/ExpandedSMS";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./SMS.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

export default function SMSIndex() {
  const [sms, setSms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [print, setPrint] = useState(false);
  const reduced = useReducedMotion();
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new SMSService()
      .getAll()
      .then((rows) => {
        if (active) setSms(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load SMS settings. Please retry.");
          toast.error("Failed to load SMS settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? sms.filter((row) => smsSearchText(row).includes(needle))
      : sms;
  }, [sms, query]);
  const columns = useMemo(
    () => [
      { name: "ID", width: "76px", sortable: true, selector: (row) => row.id },
      {
        name: "API Key",
        minWidth: "180px",
        selector: (row) => row.apiKey || "—",
        cell: (row) => (
          <span className="sms-cell-clamp" title={row.apiKey || ""}>
            {row.apiKey || "—"}
          </span>
        ),
      },
      {
        name: "Sender ID",
        minWidth: "115px",
        sortable: true,
        selector: (row) => row.senderId || "—",
      },
      {
        name: "Language",
        minWidth: "120px",
        sortable: true,
        selector: (row) => row.language || "—",
      },
      {
        name: "Message type",
        minWidth: "200px",
        sortable: true,
        selector: (row) => row.type || "—",
        cell: (row) => <span className="sms-kind">{row.type || "—"}</span>,
      },
      {
        name: "Gateway URL",
        minWidth: "230px",
        selector: (row) => row.url || "—",
        cell: (row) => (
          <span className="sms-cell-clamp" title={row.url || ""}>
            {row.url || "—"}
          </span>
        ),
      },
      {
        name: "Header / Footer",
        minWidth: "235px",
        cell: (row) => (
          <div className="sms-cell-stack">
            <strong className="sms-cell-clamp" title={row.headerTxtEn || ""}>
              {row.headerTxtEn || row.headerTxtBn || "—"}
            </strong>
            <small className="sms-cell-clamp" title={row.footerTxtEn || ""}>
              {row.footerTxtEn || row.footerTxtBn || "No footer text"}
            </small>
          </div>
        ),
      },
      {
        name: "Actions",
        width: "80px",
        cell: (row) => <SMSRowActions row={row} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );
  const csv = useMemo(
    () =>
      visible.map((row) => ({
        ID: row.id,
        "API Key": row.apiKey,
        "Sender ID": row.senderId,
        Language: row.language,
        Type: row.type,
        URL: row.url,
        "Header Text EN": row.headerTxtEn,
        "Header Text BN": row.headerTxtBn,
        "Footer Text EN": row.footerTxtEn,
        "Footer Text BN": row.footerTxtBn,
      })),
    [visible]
  );
  const pdfSummary = query ? [{ label: "Search", value: query }] : [];
  const fields = [
    {
      key: "search",
      label: "Search SMS settings",
      type: "text",
      value: search,
      onChange: (value) => setSearch(value),
      placeholder: "Search by type, language, URL or text",
    },
  ];
  const toolbarActions = (
    <>
      <ExportCSV data={csv} />
      {can(permissions.sms.print) && (
        <button
          type="button"
          className="global-filters-link global-filters-print"
          aria-pressed={print}
          onClick={() => setPrint((value) => !value)}
        >
          <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
          {print ? "Close Print" : "Print Viewer"}
        </button>
      )}
    </>
  );

  return (
    <div className="circular-workspace employee-workspace sms-page">
      <header className="circular-page-heading">
        <div>
          <h1>SMS SETTINGS</h1>
          <p>Manage SMS gateway credentials, message types and templates.</p>
        </div>
        <Renderer permissions={[permissions.sms.create]}>
          <button
            type="button"
            className="global-filters-link global-filters-add"
            onClick={() => setCreateOpen(true)}
          >
            <Icon icon="heroicons:plus" />
            Add SMS setting
          </button>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find SMS settings"
        columns={1}
        fields={fields}
        loading={loading}
        onSearch={() => {
          setQuery(search);
          setPrint(false);
        }}
        onReset={() => {
          setSearch("");
          setQuery("");
          setPrint(false);
        }}
        onRefresh={refresh}
        actions={toolbarActions}
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <motion.div
        key={`${print ? "print" : "table"}-${query}-${retry}`}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.18 }}
      >
        {print && can(permissions.sms.print) ? (
          <Renderer permissions={[permissions.sms.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="SMS Settings Report"
                filename="sms-settings.pdf"
                columns={smsPdfColumns}
                data={visible}
                totalRows={visible.length}
                summarySections={
                  pdfSummary.length
                    ? [{ title: "Applied filters", fields: pdfSummary }]
                    : []
                }
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            key={query}
            title="SMS Settings Overview"
            description="Gateway credentials and message template configurations."
            columns={columns}
            data={visible}
            loading={loading}
            rowsPerPageOptions={[30, 50, 100]}
            expandableRowsComponent={ExpandedSMS}
            getRowLabel={(row) => `SMS setting #${row.id}`}
            emptyMessage="No SMS settings match this search."
            summary={
              <div className="sms-summary">
                <span>
                  <strong>{visible.length}</strong> SMS settings
                </span>
                <span>
                  <strong>
                    {
                      new Set(visible.map((row) => row.type).filter(Boolean))
                        .size
                    }
                  </strong>{" "}
                  Message types
                </span>
                <span>
                  <strong>
                    {
                      new Set(
                        visible.map((row) => row.language).filter(Boolean).size
                      )
                    }
                  </strong>{" "}
                  Languages
                </span>
              </div>
            }
          />
        )}
      </motion.div>
      {can(permissions.sms.create) && (
        <SMSConfigurationModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
