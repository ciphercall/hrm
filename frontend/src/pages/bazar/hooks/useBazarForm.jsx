import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import BazarService from "@/services/BazarService";
import BazarItemService from "@/services/BazarItemService";
import SectorService from "@/services/SectorService";
import {
  empty,
  blankItem,
  subtotal,
  total,
  money,
  validate,
  payload,
} from "../bazarFields";

// Bazar form-এর choices, balance, validation এবং create/update flow পরিচালনা করে।
export default function useBazarForm(id) {
  const edit = !!id,
    navigate = useNavigate(),
    sequence = useRef(0),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [rows, setRows] = useState(() => [
      { ...blankItem(), _key: sequence.current++ },
    ]),
    [sectors, setSectors] = useState([]),
    [items, setItems] = useState([]),
    [loading, setLoading] = useState(true),
    [loaded, setLoaded] = useState(false),
    [balance, setBalance] = useState(null),
    [balanceError, setBalanceError] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [retry, setRetry] = useState(0),
    [balanceRetry, setBalanceRetry] = useState(0);
  const loadItems = () =>
    new BazarItemService()
      .getAll()
      .then((data) =>
        setItems(
          (data || []).map((r) => ({
            value: r.id,
            label: r.itemName,
            unit: r.unit,
          }))
        )
      )
      .catch(() => setError("Unable to load item choices. Please retry."));
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      new SectorService().getMealProviders(),
      new BazarItemService().getAll(),
      edit ? new BazarService().getOne(id) : Promise.resolve(null),
    ])
      .then(([sectors, items, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setSectors(sectors || []);
        setItems(
          (items || []).map((r) => ({
            value: r.id,
            label: r.itemName,
            unit: r.unit,
          }))
        );
        if (row) {
          setForm({
            ...empty(),
            ...Object.fromEntries(
              Object.keys(empty()).map((k) => [k, row[k] ?? empty()[k]])
            ),
            sectorId: row.sector?.id || row.sectorId || "",
            bDate: String(row.bDate || "").slice(0, 10),
          });
          setRows(
            (row.bazarDetails || []).map((r) => ({
              ...r,
              _key: sequence.current++,
            }))
          );
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load bazar form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  useEffect(() => {
    let active = true;
    setBalance(null);
    setBalanceError("");
    if (form.sectorId)
      new BazarService()
        .getBazarBalanceBySector(form.sectorId)
        .then((v) => {
          if (!Number.isFinite(Number(v))) throw Error();
          if (active) setBalance(Number(v));
        })
        .catch(() => {
          if (active)
            setBalanceError(
              "Unable to load sector balance. Retry before saving."
            );
        });
    return () => {
      active = false;
    };
  }, [form.sectorId, balanceRetry]);
  const update = (key, v) => setForm((old) => ({ ...old, [key]: v }));
  const updateRow = (key, patch) =>
    setRows((old) => old.map((r) => (r._key === key ? { ...r, ...patch } : r)));
  const optionsFor = (options, v, label) =>
    v && !options.some((o) => String(o.value) === String(v))
      ? [...options, { value: v, label: label || String(v) }]
      : options;
  const select = (options, v, onChange, id) => (
    <ReactSelect
      inputId={id}
      className="react-select"
      classNamePrefix="select"
      options={options}
      value={options.find((o) => String(o.value) === String(v)) || null}
      onChange={(o) => onChange(o?.value ?? "")}
      isSearchable
      isDisabled={saving}
      menuPortalTarget={
        typeof document !== "undefined" ? document.body : undefined
      }
      styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
    />
  );
  async function next() {
    let message =
      !form.sectorId || !form.bDate
        ? "Choose a sector and bazar date."
        : validate(form, rows);
    if (
      !message &&
      (balance === null || (balance >= 0 && total(form, rows) > balance))
    )
      message =
        balance === null
          ? "Wait for the sector balance before saving."
          : "Total amount exceeds the available sector balance.";
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    try {
      const svc = new BazarService();
      if (edit) await svc.update(id, payload(form, rows, true));
      else await svc.create(payload(form, rows));
      toast.success(edit ? "Bazar updated" : "Bazar created");
      navigate("/bazar");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save bazar."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  // Form view এবং item table-কে দরকারি values ও callbacks দেয়।
  return {
    edit,
    navigate,
    sequence,
    form,
    setForm,
    rows,
    setRows,
    sectors,
    items,
    loading,
    loaded,
    balance,
    balanceError,
    error,
    setError,
    saving,
    retry,
    setRetry,
    balanceRetry,
    setBalanceRetry,
    loadItems,
    update,
    updateRow,
    optionsFor,
    select,
    next,
  };
}
