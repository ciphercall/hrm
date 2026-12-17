import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import AttendanceService from "@/services/AttendanceService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ShiftService from "@/services/ShiftService";
import LeaveTypeService from "@/services/LeaveTypeService";
import AuthorizationService from "@/services/AuthorizationService";
import { fetchSectorAttendance } from "@/services/integration/SectorAttendanceIntegrationService";
import permissions from "@/constant/permissions";
import {
  attendanceTypes,
  counts,
  cleanEditorRows,
  editorRows,
  sectorName,
  shiftName,
} from "../../attendanceFields";
import {
  applyZkPunches,
  dayKey,
  findZkPunch,
  indexZkEmployees,
  meditationMirror,
  meditationValue,
  mergeWriteRows,
  withMeditationMirror,
} from "../../attendanceWriteMerge";
import {
  attendanceContextKey,
  zktecoPunchCount,
} from "../config/attendanceForm";
import { attendanceFormContent } from "../config/attendanceFormContent";

/** Attendance create/edit state, integrations এবং save flow পরিচালনা করে। */
export default function useAttendanceEntry(id) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const canBypass = new AuthorizationService(user || null).canRender(
    [permissions.attendance.overDateAttandance],
    user?.permissions || []
  );
  const [context, setContext] = useState({
    sectorId: "",
    shiftId: "",
    date: dayjs().format("YYYY-MM-DD"),
  });
  const contextRef = useRef(context);
  contextRef.current = context;
  const [rows, setRows] = useState([]);
  const [original, setOriginal] = useState(null);
  const [batch, setBatch] = useState(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [reading, setReading] = useState(edit);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState({
    sectors: [],
    shifts: [],
    leaves: [],
  });
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [bypass, setBypass] = useState(false);
  const [dateLoading, setDateLoading] = useState(false);
  const [dateError, setDateError] = useState("");
  const [dateRetry, setDateRetry] = useState(0);
  const [dateNote, setDateNote] = useState(null);
  const [zkState, setZkState] = useState({
    status: "idle",
    error: "",
    punches: 0,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [refreshOpen, setRefreshOpen] = useState(false);
  const savingRef = useRef(false);
  const loadVersion = useRef(0);
  const mounted = useRef(true);
  const readOnly = String(batch?.status || "").toLowerCase() === "approved";

  // Component unmount হলে pending attendance load-কে পুরোনো request হিসেবে চিহ্নিত করে।
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      loadVersion.current++;
    };
  }, []);

  // Sector, shift এবং leave type dropdown-এর data একসঙ্গে আনে।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new SectorService().getSecList(),
      new ShiftService().getAll(),
      new LeaveTypeService().getAll(),
    ]).then((results) => {
      if (!active) return;
      setChoices((current) => ({
        ...current,
        ...(results[0].status === "fulfilled"
          ? { sectors: results[0].value || [] }
          : {}),
        ...(results[1].status === "fulfilled"
          ? { shifts: results[1].value || [] }
          : {}),
        ...(results[2].status === "fulfilled"
          ? { leaves: results[2].value || [] }
          : {}),
      }));
      setChoiceError(
        results.some((result) => result.status === "rejected")
          ? attendanceFormContent.noChoices
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Edit mode-এ saved batch ও row আনে, পরে ওই তারিখের ZKTeco punches যোগ করে।
  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setReading(true);
    setError("");
    new AttendanceService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error(attendanceFormContent.attendanceNotFound);
        if (!active) return;
        const next = {
          sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
          shiftId: String(row.shift?.id ?? row.shiftId ?? ""),
          date: dayKey(row.date),
        };
        setOriginal(row);
        setContext(next);
        setBatch({ id: row.id, status: row.status || "" });
        setRows(
          editorRows(
            (row.attendance || []).map((item) => ({
              ...item,
              meditation:
                meditationValue(item?.meditation) ||
                meditationMirror(item?.attendanceType),
            }))
          )
        );
        setLoadedKey(attendanceContextKey(next));
        fetchSectorAttendance(next.sectorId, next.date)
          .then((result) => {
            if (!active) return;
            const employees = result?.employees || [];
            const index = indexZkEmployees(employees, next.date);
            setRows((current) =>
              current.map((item) => ({ ...item, zk: findZkPunch(item, index) }))
            );
            setZkState({
              status: "ok",
              error: "",
              punches: zktecoPunchCount(employees),
            });
          })
          .catch((cause) => {
            if (active)
              setZkState({
                status: "error",
                error: cause?.message || attendanceFormContent.zkLoadError,
                punches: 0,
              });
          });
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              attendanceFormContent.attendanceLoadError
          );
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Sector/shift বদলালে backend থেকে পরবর্তী attendance date auto-set করে।
  useEffect(() => {
    if (edit || !context.sectorId || !context.shiftId) {
      setDateLoading(false);
      setDateError("");
      setDateNote(null);
      return undefined;
    }
    let active = true;
    setDateLoading(true);
    setDateError("");
    setLoadedKey("");
    new AttendanceService()
      .getDefaultDate(context.sectorId, context.shiftId)
      .then((date) => {
        if (!active) return;
        if (!date || !dayjs(date).isValid())
          throw Error(attendanceFormContent.dateUnknown);
        setDateNote({
          approvedDate: dayjs(date).subtract(1, "day").format("YYYY-MM-DD"),
        });
        setContext((current) => ({
          ...current,
          date: dayjs(date).format("YYYY-MM-DD"),
        }));
      })
      .catch((cause) => {
        if (active) {
          setDateNote(null);
          setDateError(
            cause?.response?.data?.message ||
              cause.message ||
              attendanceFormContent.dateLoadError
          );
        }
      })
      .finally(() => {
        if (active) setDateLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edit, context.sectorId, context.shiftId, dateRetry]);

  // Context বদলালে পুরোনো loaded rows ও ZKTeco state সরিয়ে নতুন load প্রস্তুত করে।
  function resetLoaded() {
    loadVersion.current++;
    setLoading(false);
    setLoadedKey("");
    setBatch(null);
    setRows([]);
    setZkState({ status: "idle", error: "", punches: 0 });
  }

  // Create mode-এ sector/shift/date বদলায়; sector বদলালে আগের shift-ও clear করে।
  function changeContext(key, input) {
    if (edit || context[key] === input) return;
    resetLoaded();
    setError("");
    if (key === "date") setDateNote(null);
    setContext((current) => ({
      ...current,
      [key]: input,
      ...(key === "sectorId" ? { shiftId: "" } : {}),
    }));
  }

  // ZKTeco data নিয়ে row-এর punch source এবং auto-fill করা attendance type আপডেট করে।
  async function syncZkTeco(selected) {
    try {
      const result = await fetchSectorAttendance(
        selected.sectorId,
        selected.date
      );
      const employees = result?.employees || [];
      const index = indexZkEmployees(employees, selected.date);
      setZkState({
        status: "ok",
        error: "",
        punches: zktecoPunchCount(employees),
      });
      setRows((current) =>
        applyZkPunches(
          current.map((row) => ({ ...row, zk: findZkPunch(row, index) }))
        )
      );
      return true;
    } catch (cause) {
      setZkState({
        status: "error",
        error: cause?.message || attendanceFormContent.zkLoadError,
        punches: 0,
      });
      return false;
    }
  }

  // Loaded roster-এর punch data নতুন করে আনে, কিন্তু manual state অক্ষত রাখার merge helper ব্যবহার করে।
  async function refreshFromZkTeco() {
    if (!loadedKey || saving) return;
    const selected = { ...context };
    setLoading(true);
    await syncZkTeco(selected);
    if (mounted.current) setLoading(false);
  }

  // Selected sector/shift/date-এর stored attendance, employee ও ZKTeco data merge করে।
  async function load() {
    if (loading || dateLoading || dateError) return;
    const selected = { ...context };
    const request = ++loadVersion.current;
    setError("");
    setLoading(true);
    setLoadedKey("");
    try {
      if (!selected.sectorId || !selected.shiftId || !selected.date) {
        throw Error(attendanceFormContent.sectorShiftDateRequired);
      }
      const service = new AttendanceService();
      if (
        !(canBypass && bypass) &&
        dayjs().diff(dayjs(selected.date), "hour") > 72
      ) {
        throw Error(attendanceFormContent.lateEntryError);
      }
      // Match the legacy attendance flow: validate the selected date first,
      // even when a batch already exists, before fetching its employee rows.
      await service.validateOnLoad(
        selected.sectorId,
        selected.shiftId,
        selected.date
      );
      const existing = await service.getBatchFor(
        selected.date,
        selected.sectorId,
        selected.shiftId
      );
      const [empData, isHoliday, zkOutcome] = await Promise.all([
        service.getEmployeeData(
          selected.date,
          selected.sectorId,
          selected.shiftId
        ),
        service.isDateHoliday(selected.date, selected.sectorId),
        fetchSectorAttendance(selected.sectorId, selected.date)
          .then((result) => ({ result }))
          .catch((cause) => ({ error: cause })),
      ]);
      const employees = service.processEmpData(empData);
      const zkFailed = Boolean(zkOutcome?.error);
      const zkEmployees = zkFailed ? null : zkOutcome?.result?.employees || [];
      const merged = mergeWriteRows({
        employees,
        storedRows: existing?.attendance || [],
        zkEmployees,
        date: selected.date,
        isHoliday,
      });
      if (
        !mounted.current ||
        request !== loadVersion.current ||
        attendanceContextKey(contextRef.current) !==
          attendanceContextKey(selected)
      )
        return;
      if (!merged.length) throw Error(attendanceFormContent.noEmployees);
      setBatch(
        existing ? { id: existing.id, status: existing.status || "" } : null
      );
      setRows(editorRows(merged));
      setLoadedKey(attendanceContextKey(selected));
      setZkState({
        status: zkFailed
          ? "error"
          : merged.some((row) => row.zk?.hasPunch)
            ? "ok"
            : "empty",
        error: zkFailed
          ? zkOutcome.error?.message || attendanceFormContent.zkLoadError
          : "",
        punches: merged.filter((row) => row.zk?.hasPunch).length,
      });
    } catch (cause) {
      if (mounted.current && request === loadVersion.current) {
        setError(
          cause?.response?.data?.message ||
            cause.message ||
            attendanceFormContent.attendanceLoadError
        );
      }
    } finally {
      if (mounted.current && request === loadVersion.current) setLoading(false);
    }
  }

  // একটি row-এর মান বদলায় এবং attendance type বদলালে meditation mirror-ও sync করে।
  function changeRow(index, key, input) {
    if (readOnly || (key === "attendanceType" && input === "Leave")) return;
    setRows((current) =>
      current.map((row) => {
        if (row._index !== index) return row;
        return key === "attendanceType"
          ? withMeditationMirror(row, input)
          : { ...row, [key]: input };
      })
    );
  }

  // সব employee-তে একই attendance/meditation value বসায়।
  function applyAll(key, input) {
    if (readOnly || !input || (key === "attendanceType" && input === "Leave"))
      return;
    setRows((current) =>
      current.map((row) =>
        key === "attendanceType"
          ? withMeditationMirror(row, input)
          : { ...row, [key]: input }
      )
    );
  }

  // সব row-তে বৈধ attendance আছে এবং batch approved নয়—তখনই save চালু হয়।
  const ready =
    loadedKey === attendanceContextKey(context) &&
    rows.length > 0 &&
    rows.every((row) => attendanceTypes.includes(row.attendanceType)) &&
    !readOnly;
  const dateTooOld =
    !edit &&
    Boolean(context.date) &&
    !dateLoading &&
    !dateError &&
    dayjs().diff(dayjs(context.date), "hour") > 72;
  const totals = counts(rows);
  const hasRows =
    loadedKey === attendanceContextKey(context) && rows.length > 0;

  // Row metadata বাদ দিয়ে attendance-কে update/upsert API-তে পাঠায়।
  async function save() {
    if (savingRef.current || !ready || reading || loading) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    const attendance = cleanEditorRows(rows).map(({ zk, ...item }) => item);
    try {
      const service = new AttendanceService();
      if (edit && original) await service.update(id, original, attendance);
      else
        await service.upsert(
          context.date,
          context.sectorId,
          context.shiftId,
          attendance
        );
      toast.success(
        batch ? attendanceFormContent.updated : attendanceFormContent.created
      );
      navigate("/attendance");
    } catch (cause) {
      setError(
        cause?.response?.data?.message || attendanceFormContent.saveError
      );
      setConfirmOpen(false);
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  // Sector/shift option-গুলোকে select value/label shape-এ সাজায় এবং edit value fallback যোগ করে।
  const sectorOptions = choices.sectors.map((row) => ({
    value: String(row.id),
    label: sectorLabel(row),
  }));
  const shiftOptions = choices.shifts
    .filter(
      (row) =>
        edit || String(row.sector?.id ?? row.sectorId) === context.sectorId
    )
    .map((row) => ({ value: String(row.id), label: row.shiftName }));
  if (edit && original) {
    if (!sectorOptions.some((row) => row.value === context.sectorId)) {
      sectorOptions.push({
        value: context.sectorId,
        label: sectorName(original),
      });
    }
    if (!shiftOptions.some((row) => row.value === context.shiftId)) {
      shiftOptions.push({ value: context.shiftId, label: shiftName(original) });
    }
  }

  return {
    edit,
    canBypass,
    context,
    rows,
    setRows,
    batch,
    loadedKey,
    reading,
    loading,
    saving,
    error,
    setError,
    choices,
    choiceError,
    retryChoices: () => setChoiceRetry((value) => value + 1),
    bypass,
    setBypass,
    dateLoading,
    dateError,
    retryDate: () => setDateRetry((value) => value + 1),
    dateNote,
    zkState,
    confirmOpen,
    setConfirmOpen,
    refreshOpen,
    setRefreshOpen,
    readOnly,
    resetLoaded,
    changeContext,
    refreshFromZkTeco,
    load,
    changeRow,
    applyAll,
    ready,
    dateTooOld,
    totals,
    hasRows,
    save,
    sectorOptions,
    shiftOptions,
  };
}
