import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import MealService from "@/services/MealService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import { value, numeric } from "../../bazar/bazarFields";
import {
  keys,
  counts,
  rowTotal,
  blankOther,
  cleanRows,
  validOther,
  validateRows,
  editable,
} from "../mealFields";

// Meal add/edit form-এর data, validation, quantity ও save logic নিয়ন্ত্রণ করে।
export default function useMealForm(id) {
  const edit = !!id,
    navigate = useNavigate(),
    sequence = useRef(0),
    version = useRef(0),
    running = useRef(false),
    [sectors, setSectors] = useState([]),
    [outside, setOutside] = useState([]),
    [record, setRecord] = useState(null),
    [sector, setSector] = useState(""),
    [date, setDate] = useState(dayjs().format("YYYY-MM-DD")),
    [bypass, setBypass] = useState(false),
    [groups, setGroups] = useState([[], [], []]),
    [selected, setSelected] = useState(null),
    [tab, setTab] = useState(0),
    [step, setStep] = useState(0),
    [loaded, setLoaded] = useState(false),
    [ready, setReady] = useState(false),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const withKeys = (rows) =>
    (rows || []).map((row) => ({ ...row, _key: sequence.current++ }));
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      new SectorService().getSecList(),
      new EmployeeService().employeeOptionsForOutsideMeal(),
      edit ? new MealService().getOne(id) : Promise.resolve(null),
    ])
      .then(([sec, emp, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setSectors(
          (sec || []).map((r) => ({
            label: `${sectorLabel(r)} · ${
              Number(r.isFarm) ? "Farm" : "Not Farm"
            }`,
            value: r.id,
          }))
        );
        setOutside(emp || []);
        if (row) {
          setRecord(row);
          setSector(row.sector?.id ?? row.sectorId ?? "");
          setDate(String(row.mDate || "").slice(0, 10));
          setGroups([
            withKeys(row.mealDetails),
            withKeys(row.guestMealDetails),
            withKeys(row.otherMealsDetails),
          ]);
          setLoaded(true);
        }
        setReady(true);
      })
      .catch(() => {
        if (active) setError("Unable to load meal form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      version.current++;
    };
  }, [id, edit, retry]);
  function invalidate() {
    version.current++;
    setLoaded(false);
    setStep(0);
    setGroups([[], [], []]);
    setSelected(null);
  }
  async function changeSector(option) {
    const next = option?.value ?? "";
    setSector(next);
    setDate("");
    invalidate();
    if (!next) return;
    const current = version.current;
    setLoading(true);
    setError("");
    try {
      const nextDate = await new MealService().getDefaultDate(next);
      if (current === version.current) {
        if (!nextDate || !dayjs(nextDate).isValid())
          throw Error("Unable to load the default meal date.");
        setDate(dayjs(nextDate).format("YYYY-MM-DD"));
      }
    } catch (cause) {
      if (current === version.current)
        setError(
          cause?.response?.data?.message ||
            cause.message ||
            "Unable to load default date."
        );
    } finally {
      if (current === version.current) setLoading(false);
    }
  }
  const updateRow = (group, key, patch) =>
    setGroups((previous) =>
      previous.map((rows, i) =>
        i === group
          ? rows.map((r) => (r._key === key ? { ...r, ...patch } : r))
          : rows
      )
    );
  const removeRow = (key) =>
    setGroups((previous) =>
      previous.map((rows, i) =>
        i === tab ? rows.filter((r) => r._key !== key) : rows
      )
    );
  async function saveRows() {
    if (!loaded || running.current) return;
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const [emp, guest, other] = [
          cleanRows(groups[0]),
          cleanRows(groups[1]),
          cleanRows(validOther(groups[2])),
        ],
        svc = new MealService();
      if (edit)
        await svc.update(
          id,
          {
            sectorId: record.sectorId ?? record.sector?.id,
            note: record.note || "",
            status: record.status,
          },
          emp,
          guest,
          other,
          date
        );
      else await svc.create(emp, guest, other, date, sector);
      toast.success(edit ? "Meal updated" : "Meal created");
      navigate("/meals");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save meal."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  async function saveDirect() {
    if (!ready || loading || running.current) return;
    if (!sector || !date || !dayjs(date).isValid()) {
      setError("Choose a sector and a valid meal date.");
      return;
    }
    if (edit && !editable(record?.mDate)) {
      setError("The editing period for this meal has ended.");
      return;
    }
    if (!loaded) {
      await next();
      return;
    }
    const problem = validateRows(
      [groups[0], groups[1], validOther(groups[2])],
      !edit
    );
    if (problem) {
      setError(problem);
      return;
    }
    await saveRows();
  }
  async function next() {
    if (!ready || loading || running.current) return;
    if (!sector || !date || !dayjs(date).isValid()) {
      setError("Choose a sector and a valid meal date.");
      return;
    }
    if (edit && !editable(record?.mDate)) {
      setError("The editing period for this meal has ended.");
      return;
    }
    setError("");
    if (step === 0) {
      if (edit || loaded) {
        setStep(1);
        return;
      }
      const current = version.current;
      setLoading(true);
      try {
        if (!bypass && dayjs().diff(dayjs(date), "hour") > 72000)
          throw Error(
            "This date is outside the permitted meal posting period."
          );
        const svc = new MealService();
        await svc.validateOnLoad(sector, date);
        const [emp, guest] = await Promise.all([
          svc.mergeEmployees(sector),
          svc.mergeGuests(sector, date),
        ]);
        if (current !== version.current) return;
        setGroups([withKeys(emp), withKeys(guest), withKeys([blankOther()])]);
        setLoaded(true);
        setStep(1);
      } catch (cause) {
        if (current === version.current)
          setError(
            cause?.response?.data?.message ||
              cause.message ||
              "Unable to load meal lists."
          );
      } finally {
        if (current === version.current) setLoading(false);
      }
      return;
    }
    const problem = validateRows(
      [groups[0], groups[1], validOther(groups[2])],
      !edit
    );
    if (problem) {
      setError(problem);
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    await saveRows();
  }
  function addOutside() {
    if (!selected) return;
    if (
      groups[0].some((r) => String(r.employeeId) === String(selected.value))
    ) {
      setError("Employee already added.");
      return;
    }
    setGroups((old) => [
      ...old.map((rows, i) =>
        i === 0
          ? [
              ...rows,
              ...withKeys([
                {
                  employeeId: String(selected.value),
                  empId: selected.empId,
                  empName: selected.label,
                  breakfast: 0,
                  lunch: 0,
                  dinner: 0,
                  note: "",
                  outside: 1,
                },
              ]),
            ]
          : rows
      ),
    ]);
    setSelected(null);
    setError("");
  }
  const names = ["Employee Meals", "Guest Meals", "Other Meals"],
    display = groups[tab],
    readOnly = step === 2,
    columns = [
      {
        name: tab === 0 ? "Employee" : tab === 1 ? "Guest" : "Name",
        width: "28%",
        cell: (r) =>
          tab === 2 && !readOnly ? (
            <input
              placeholder={getInputPlaceholder({
                label: "Other meal name",
              })}
              aria-label="Other meal name"
              className="meal-input"
              value={r.name || ""}
              onChange={(e) => updateRow(tab, r._key, { name: e.target.value })}
            />
          ) : (
            <div>
              <strong>
                {value(
                  tab === 0 ? r.empName : tab === 1 ? r.guestName : r.name
                )}
              </strong>
              <p>
                {value(tab === 0 ? r.empId : tab === 1 ? r.guestType : r.phone)}
              </p>
            </div>
          ),
      },
      ...(tab === 2 && !readOnly
        ? [
            {
              name: "Phone",
              cell: (r) => (
                <input
                  placeholder={getInputPlaceholder({
                    label: "Phone",
                  })}
                  aria-label="Phone"
                  className="meal-input"
                  value={r.phone || ""}
                  onChange={(e) =>
                    updateRow(tab, r._key, { phone: e.target.value })
                  }
                />
              ),
            },
          ]
        : []),
      ...keys.map((key) => ({
        name: key,
        cell: (r) =>
          readOnly ? (
            numeric(r[key])
          ) : (
            <input
              placeholder={getInputPlaceholder({
                label: key,
                type: "number",
              })}
              aria-label={key}
              className="meal-input"
              type="number"
              min="0"
              step="1"
              value={r[key]}
              onChange={(e) =>
                updateRow(tab, r._key, { [key]: e.target.value })
              }
            />
          ),
      })),
      { name: "Total", width: "70px", selector: rowTotal },
      {
        name: "Note",
        cell: (r) =>
          readOnly ? (
            value(r.note)
          ) : (
            <input
              placeholder={getInputPlaceholder({
                label: "Note",
              })}
              aria-label="Note"
              className="meal-input"
              value={r.note || ""}
              onChange={(e) => updateRow(tab, r._key, { note: e.target.value })}
            />
          ),
      },
      ...(!readOnly && tab !== 1
        ? [
            {
              name: "Remove",
              width: "70px",
              cell: (r) => (
                <button
                  type="button"
                  aria-label="Remove meal row"
                  onClick={() => removeRow(r._key)}
                >
                  ×
                </button>
              ),
            },
          ]
        : []),
    ];
  const options =
    sector && !sectors.some((s) => String(s.value) === String(sector))
      ? [...sectors, { value: sector, label: String(sector) }]
      : sectors;
  // Screen ও row workspace-কে প্রয়োজনীয় data এবং action দেয়।
  return {
    edit,
    navigate,
    sequence,
    version,
    running,
    sectors,
    setSectors,
    outside,
    setOutside,
    record,
    setRecord,
    sector,
    setSector,
    date,
    setDate,
    bypass,
    setBypass,
    groups,
    setGroups,
    selected,
    setSelected,
    tab,
    setTab,
    step,
    setStep,
    loaded,
    setLoaded,
    ready,
    setReady,
    loading,
    setLoading,
    saving,
    setSaving,
    error,
    setError,
    retry,
    setRetry,
    withKeys,
    invalidate,
    changeSector,
    updateRow,
    removeRow,
    next,
    saveDirect,
    addOutside,
    names,
    display,
    readOnly,
    columns,
    options,
  };
}
