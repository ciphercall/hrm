import React, { useEffect, useId, useMemo, useState } from "react";
import Select from "react-select";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import SMSSendService from "@/services/SMSSendService";
import {
  countByType,
  mergeRecipients,
  recipientKey,
  recipientTypeLabel,
  recipientTypeOptions,
} from "../smsSendFields";

const PAGE_SIZE = 50;
const SELECT_ALL_LIMIT = 500;

const countFromMeta = (meta, type) => {
  const value = meta?.[`${type}s`];
  if (Array.isArray(value)) return value.length;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

export default function SmsRecipientPicker({
  value = [],
  onChange,
  meta = null,
  disabled = false,
}) {
  const selectId = useId();
  const [type, setType] = useState("dealer");
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(term.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new SMSSendService()
      .getRecipients(
        { type, search, page: 1, limit: PAGE_SIZE },
        { signal: controller.signal }
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setRows(list);
        setTotal(Number(res?.meta?.total) || list.length);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setRows([]);
        setTotal(0);
        setError("Unable to load recipients. Please retry.");
        toast.error("Failed to load SMS recipients.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type, search, retry]);

  const plural =
    recipientTypeOptions.find((option) => option.value === type)?.label ||
    "Recipients";
  const lower = plural.toLowerCase();

  const selected = useMemo(
    () => value.filter((recipient) => recipient.type === type),
    [value, type]
  );

  const options = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const optionType = row.type || type;
      map.set(recipientKey(optionType, row.id), {
        value: row.id,
        label: row.name || `#${row.id}`,
        phone: row.phone || "",
        subtitle: row.subtitle || "",
        type: optionType,
        meta: row.meta || {},
      });
    });
    selected.forEach((row) => {
      const key = recipientKey(row.type, row.id);
      if (map.has(key)) return;
      map.set(key, {
        value: row.id,
        label: row.name || `#${row.id}`,
        phone: row.phone || "",
        subtitle: "",
        type: row.type,
        meta: row.meta || {},
      });
    });
    return [...map.values()];
  }, [rows, selected, type]);

  const selectedOptions = useMemo(() => {
    const picked = new Set(selected.map((row) => String(row.id)));
    return options.filter((option) => picked.has(String(option.value)));
  }, [options, selected]);

  const counts = useMemo(() => countByType(value), [value]);

  const changeType = (next) => {
    if (next === type) return;
    setType(next);
    setTerm("");
    setSearch("");
  };

  const changeSelection = (input) => {
    const kept = value.filter((recipient) => recipient.type !== type);
    const picked = (input || []).map((option) => ({
      type,
      id: option.value,
      name: option.label,
      phone: option.phone || "",
      meta: option.meta || {},
    }));
    onChange(mergeRecipients(kept, picked));
  };

  const remove = (recipient) => {
    onChange(value.filter((row) => row !== recipient));
  };

  const selectAll = async () => {
    if (selecting || loading || !total || disabled) return;
    setSelecting(true);
    try {
      const res = await new SMSSendService().getRecipients({
        type,
        search,
        page: 1,
        limit: SELECT_ALL_LIMIT,
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      if (!list.length) {
        toast.info("No recipients match this filter.");
        return;
      }
      onChange(
        mergeRecipients(
          value,
          list.map((row) => ({
            type: row.type || type,
            id: row.id,
            name: row.name || "",
            phone: row.phone || "",
            meta: row.meta || {},
          }))
        )
      );
      toast.success(`Added ${list.length} ${lower}.`);
    } catch {
      toast.error("Unable to add all matching recipients.");
    } finally {
      setSelecting(false);
    }
  };

  return (
    <div className="sms-send-picker">
      <div
        className="sms-send-segments"
        role="tablist"
        aria-label="Recipient type"
      >
        {recipientTypeOptions.map((option) => {
          const count = countFromMeta(meta, option.value);
          const active = type === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={`sms-send-segment ${active ? "is-active" : ""}`}
              onClick={() => changeType(option.value)}
            >
              <span>{option.label}</span>
              {count != null && <small>{count.toLocaleString()}</small>}
            </button>
          );
        })}
      </div>
      <div className="sms-send-select-row">
        <div className="employee-form-field">
          <label htmlFor={selectId}>Pick {lower}</label>
          <Select
            inputId={selectId}
            instanceId={selectId}
            className="react-select sms-send-select"
            classNamePrefix="sms-send-select"
            options={options}
            value={selectedOptions}
            isMulti
            isSearchable
            isDisabled={disabled}
            isLoading={loading}
            closeMenuOnSelect={false}
            menuPortalTarget={
              typeof document === "undefined" ? null : document.body
            }
            styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
            placeholder={`Search and pick ${lower}`}
            noOptionsMessage={() =>
              loading ? "Loading recipients…" : `No ${lower} match this search`
            }
            onInputChange={(input, action) => {
              if (action?.action !== "input-change") return;
              setTerm(input || "");
            }}
            onChange={changeSelection}
            formatOptionLabel={(option, state) =>
              state.context === "menu" ? (
                <span className="sms-send-option">
                  <strong>{option.label}</strong>
                  <small>
                    {option.phone || "No phone"}
                    {option.subtitle ? ` · ${option.subtitle}` : ""}
                  </small>
                </span>
              ) : (
                <span className="sms-send-option-inline">{option.label}</span>
              )
            }
          />
        </div>
        <button
          type="button"
          className="global-filters-link global-filters-print sms-send-select-all"
          onClick={selectAll}
          disabled={disabled || loading || selecting || !total}
        >
          <Icon icon="heroicons:check-badge" />
          {selecting ? "Adding…" : `Select all ${total.toLocaleString()} matching`}
        </button>
      </div>
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button
            type="button"
            onClick={() => setRetry((current) => current + 1)}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}
      <div className="sms-send-selected">
        <div className="sms-send-selected-head">
          <strong>{value.length} selected</strong>
          {recipientTypeOptions.map((option) => (
            <span
              key={option.value}
              className="sms-send-counter"
              data-type={option.value}
            >
              {counts[option.value] || 0} {option.label.toLowerCase()}
            </span>
          ))}
          {value.length > 0 && (
            <button
              type="button"
              className="sms-send-clear"
              onClick={() => onChange([])}
              disabled={disabled}
            >
              Clear all
            </button>
          )}
        </div>
        {value.length === 0 ? (
          <p className="sms-send-empty-inline">
            No recipients selected yet. Pick from the list above.
          </p>
        ) : (
          <ul className="sms-send-chips">
            {value.map((recipient) => (
              <li key={recipientKey(recipient.type, recipient.id)}>
                <span className="sms-send-chip" data-type={recipient.type}>
                  <span className="sms-send-chip-type">
                    {recipientTypeLabel(recipient.type)}
                  </span>
                  <strong>{recipient.name || `#${recipient.id}`}</strong>
                  <small>{recipient.phone || "No phone"}</small>
                  <button
                    type="button"
                    aria-label={`Remove ${recipient.name || recipient.id}`}
                    onClick={() => remove(recipient)}
                    disabled={disabled}
                  >
                    <Icon icon="heroicons:x-mark" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
