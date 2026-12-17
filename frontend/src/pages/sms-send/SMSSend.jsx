import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import GlobalFilters from "@/components/ui/GlobalFilters";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import createAppAlert from "@/components/ui/createAppAlert";
import permissions from "@/constant/permissions";
import SMSSendService from "@/services/SMSSendService";
import SmsRecipientPicker from "./components/SmsRecipientPicker";
import SmsComposer from "./components/SmsComposer";
import SmsPreviewPanel from "./components/SmsPreviewPanel";
import SmsHistoryTable from "./components/SmsHistoryTable";
import {
  recipientTypeOptions,
  segmentCount,
  statusOptions,
} from "./smsSendFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./SMSSend.css";

const emptyMeta = {
  dealers: 0,
  vendors: 0,
  employees: 0,
  dealersSyncedAt: "",
  vendorsSyncedAt: "",
  gatewayConfigured: true,
  dryRun: false,
};

const emptyHistory = { rows: [], meta: {}, summary: {} };

const defaultFilters = () => ({
  type: "",
  status: "",
  fromDate: "",
  toDate: "",
  search: "",
  page: 1,
  limit: 30,
});

const filterFields = [
  {
    key: "type",
    label: "Recipient type",
    type: "select",
    placeholder: "All types",
    options: recipientTypeOptions,
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    placeholder: "All statuses",
    options: statusOptions,
  },
  { key: "fromDate", label: "From date", type: "date" },
  { key: "toDate", label: "To date", type: "date" },
  {
    key: "search",
    label: "Search",
    placeholder: "Recipient, phone or message",
    icon: "heroicons:magnifying-glass",
  },
];

const apiMessage = (error, fallback) =>
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .find(Boolean) ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const plural = (count, word) => `${word}${count === 1 ? "" : "s"}`;

export default function SMSSend() {
  const [meta, setMeta] = useState(emptyMeta);
  const [history, setHistory] = useState(emptyHistory);
  const [draft, setDraft] = useState(defaultFilters);
  const [query, setQuery] = useState(defaultFilters);
  const [recipients, setRecipients] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [retryingId, setRetryingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const refresh = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    new SMSSendService()
      .getMeta({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setMeta({ ...emptyMeta, ...data });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setMeta(emptyMeta);
        toast.error("Failed to load SMS sending settings.");
      });
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new SMSSendService()
      .getHistory(
        {
          type: query.type,
          status: query.status,
          search: query.search,
          fromDate: query.fromDate,
          toDate: query.toDate,
          page: query.page,
          limit: query.limit,
        },
        { signal: controller.signal }
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setHistory({
          rows: Array.isArray(res?.data) ? res.data : [],
          meta: res?.meta || {},
          summary: res?.summary || {},
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setHistory(emptyHistory);
        setError("Unable to load SMS history. Please retry.");
        toast.error("Failed to load SMS history.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, reloadKey]);

  const segments = segmentCount(message);
  const canSend =
    message.trim().length > 0 && recipients.length > 0 && !sending;
  const sendLabel = meta.dryRun ? "Record dry-run batch" : "Send SMS";

  const send = async () => {
    if (!canSend) return;
    const result = await createAppAlert().fire({
      icon: "question",
      title: meta.dryRun ? "Record a dry-run batch?" : "Send this SMS batch?",
      text: `${recipients.length} ${plural(recipients.length, "recipient")} · ${segments} ${plural(segments, "segment")} each. ${
        meta.dryRun
          ? "Messages are logged, not delivered."
          : "Messages leave the system immediately."
      }`,
      showCancelButton: true,
      confirmButtonText: meta.dryRun ? "Record dry run" : "Send SMS",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    setSending(true);
    setSendError("");
    try {
      const res = await new SMSSendService().send({
        message: message.trim(),
        recipients: recipients.map(({ type, id }) => ({ type, id })),
      });
      const total = res?.data?.total ?? recipients.length;
      toast.success(`SMS queued to ${total} recipients`);
      setRecipients([]);
      setQuery((current) => ({ ...current, page: 1 }));
      refresh();
    } catch (err) {
      const detail = apiMessage(err, "Unable to send this SMS batch.");
      setSendError(detail);
      toast.error(detail);
    } finally {
      setSending(false);
    }
  };

  const sync = async () => {
    if (syncing) return;
    const result = await createAppAlert().fire({
      icon: "question",
      title: "Sync dealers & vendors?",
      text: "The recipient directory is rebuilt from the dealer and vendor sources.",
      showCancelButton: true,
      confirmButtonText: "Sync now",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    setSyncing(true);
    try {
      const res = await new SMSSendService().sync("all");
      toast.success(res?.message || "Dealer and vendor lists synced.");
      refresh();
    } catch (err) {
      toast.error(apiMessage(err, "Failed to sync dealers and vendors."));
    } finally {
      setSyncing(false);
    }
  };

  const retry = async (row) => {
    if (retryingId != null) return;
    setRetryingId(row.id);
    try {
      await new SMSSendService().retry(row.id);
      toast.success(`Message #${row.id} queued for retry.`);
      refresh();
    } catch (err) {
      toast.error(apiMessage(err, "Unable to retry this message."));
    } finally {
      setRetryingId(null);
    }
  };

  const fields = filterFields.map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));

  return (
    <div className="circular-workspace employee-workspace sms-send-page">
      <header className="circular-page-heading">
        <div>
          <span className="sms-send-eyebrow">SMS CENTER</span>
          <h1>SMS SENDING</h1>
          <p>
            Pick dealers, vendors or employees, compose one message and send it
            as a batch.
          </p>
        </div>
        <Renderer permissions={[permissions.smsSend.create]}>
          <div className="sms-send-heading-actions">
            <button
              type="button"
              className="global-filters-link global-filters-print"
              onClick={sync}
              disabled={syncing || sending}
            >
              <Icon
                icon="heroicons:arrow-path"
                className={syncing ? "animate-spin" : ""}
              />
              {syncing ? "Syncing…" : "Sync dealers & vendors"}
            </button>
            <button
              type="button"
              className="global-filters-link global-filters-add"
              onClick={send}
              disabled={!canSend}
            >
              <Icon icon="heroicons:paper-airplane" />
              {sending ? "Sending…" : sendLabel}
            </button>
          </div>
        </Renderer>
      </header>
      {meta.dryRun && (
        <p className="sms-send-note" role="status">
          <Icon icon="heroicons:beaker" />
          Dry run — messages are logged, not delivered.
        </p>
      )}
      {!meta.dryRun && meta.gatewayConfigured === false && (
        <p className="sms-send-note is-warning" role="status">
          <Icon icon="heroicons:exclamation-triangle" />
          The SMS gateway is not configured — sending is rejected until SMS
          settings are saved.
        </p>
      )}
      <div className="sms-send-board">
        <div className="sms-send-main">
          <section className="employee-form-content sms-send-panel">
            <header>
              <span className="employee-eyebrow">STEP 1</span>
              <h2>Recipients</h2>
              <p>Search each directory and pick who receives this message.</p>
            </header>
            <SmsRecipientPicker
              value={recipients}
              onChange={setRecipients}
              meta={meta}
              disabled={sending}
            />
          </section>
          <section className="employee-form-content sms-send-panel">
            <header>
              <span className="employee-eyebrow">STEP 2</span>
              <h2>Compose message</h2>
              <p>One message goes to every selected recipient.</p>
            </header>
            <SmsComposer
              message={message}
              onMessageChange={setMessage}
              disabled={sending}
            />
            {sendError && (
              <div role="alert" className="employee-error">
                {sendError}
              </div>
            )}
            <footer className="employee-form-footer sms-send-sendbar">
              <span>
                {recipients.length === 0
                  ? "Select at least one recipient."
                  : `${recipients.length} ${plural(recipients.length, "recipient")} · ${segments} ${plural(segments, "segment")} each`}
              </span>
              <Renderer permissions={[permissions.smsSend.create]}>
                <button
                  type="button"
                  className="employee-button primary"
                  onClick={send}
                  disabled={!canSend}
                >
                  {sending ? "Sending…" : sendLabel}
                  <Icon icon="heroicons:paper-airplane" />
                </button>
              </Renderer>
            </footer>
          </section>
        </div>
        <SmsPreviewPanel
          recipients={recipients}
          message={message}
          meta={meta}
        />
      </div>
      <GlobalFilters
        title="Find SMS history"
        columns={5}
        fields={fields}
        loading={loading}
        onSearch={() => {
          if (draft.fromDate && draft.toDate && draft.fromDate > draft.toDate) {
            setError("To date must be on or after From date.");
            return;
          }
          setQuery({ ...draft, page: 1, limit: query.limit });
        }}
        onReset={() => {
          const next = defaultFilters();
          setDraft(next);
          setQuery(next);
        }}
        onRefresh={refresh}
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <SmsHistoryTable
        rows={history.rows}
        loading={loading}
        currentPage={Number(history.meta.current_page) || query.page}
        rowsPerPage={Number(history.meta.per_page) || query.limit}
        totalRows={Number(history.meta.total) || 0}
        summary={history.summary}
        retryingId={retryingId}
        onRetry={retry}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        onRowsPerPageChange={(limit) =>
          setQuery((current) => ({ ...current, page: 1, limit }))
        }
      />
    </div>
  );
}
