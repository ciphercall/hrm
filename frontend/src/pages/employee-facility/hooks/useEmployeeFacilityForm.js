import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import EmployeeService from "@/services/EmployeeService";
import CompanyService from "@/services/CompanyService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import DesignationService from "@/services/DesignationService";
import ShiftService from "@/services/ShiftService";
import UserService from "@/services/UserService";
import { generatePassword } from "@/pages/users/userOnboardFields";
import { enabled, employeeName, salaryBreakdown } from "../facilityFields";
import { employeeFacilityContent } from "../config/content";
import {
  appUserBooleanKeys,
  emptyEmployeeFacilityForm,
  facilityBooleanKeys,
  makeFacilityFormChoices,
} from "../config/employeeFacilityForm";

const { steps } = employeeFacilityContent.form;

/** Employee facility add/edit form-এর API, state ও event logic সামলায়। */
export default function useEmployeeFacilityForm(id) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const savingRef = useRef(false);
  const [form, setForm] = useState(emptyEmployeeFacilityForm);
  const [loading, setLoading] = useState(edit);
  const [loaded, setLoaded] = useState(!edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState(makeFacilityFormChoices);
  const [fallback, setFallback] = useState({});
  const [optionsError, setOptionsError] = useState("");
  const [optionsRetry, setOptionsRetry] = useState(0);
  const [duplicate, setDuplicate] = useState({ employeeId: "", state: "idle" });
  const [checkRetry, setCheckRetry] = useState(0);
  const [appUser, setAppUser] = useState(null);
  const [credentials, setCredentials] = useState({
    open: false,
    payload: null,
    userId: null,
  });
  const credentialsExitRef = useRef(false);

  // Form-এর select field-গুলোর employee, company, team, sector ও shift option আনে।
  useEffect(() => {
    let active = true;
    const employeeService = new EmployeeService();
    const requests = [
      [
        "employeeId",
        edit ? employeeService.getEmpList() : employeeService.getEmpFoundList(),
        (row) =>
          `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id || row.id})`,
      ],
      ["companyId", new CompanyService().getAll(), (row) => row.nameEn],
      [
        "sectorId",
        new SectorService().getSecList(),
        (row) =>
          `${sectorLabel(row)} (${enabled(row.isFarm) ? employeeFacilityContent.form.farm : employeeFacilityContent.form.notFarm})`,
      ],
      ["departmentId", new DepartmentService().getAll(), (row) => row.name],
      ["designationId", new DesignationService().getAll(), (row) => row.name],
      [
        "shiftId",
        new ShiftService().getAll(),
        (row) =>
          [row.shiftName, sectorLabel(row.sector)].filter(Boolean).join(" · "),
      ],
      [
        "zoneId",
        new EmployeeFacilityService().getZoneList(),
        (row) => row.zoneName,
      ],
    ];

    Promise.allSettled(requests.map((request) => request[1])).then(
      (results) => {
        if (!active) return;
        setChoices((current) => {
          const next = { ...current };
          results.forEach((result, index) => {
            if (result.status === "fulfilled") {
              next[requests[index][0]] = (result.value || []).map((row) => ({
                value: String(row.id),
                label: requests[index][2](row),
                departmentId: String(
                  row.department?.id ?? row.departmentId ?? ""
                ),
                sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
                facilityType: row.facilityType || "",
              }));
            }
          });
          return next;
        });
        setOptionsError(
          results.some((result) => result.status === "rejected")
            ? employeeFacilityContent.form.optionsError
            : ""
        );
      }
    );

    return () => {
      active = false;
    };
  }, [edit, optionsRetry]);

  // Edit mode-এ record আনে, relation option fallback তৈরি করে এবং date input মানায়।
  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    setLoaded(false);
    new EmployeeFacilityService()
      .getOne(id)
      .then((row) => {
        if (!row) throw new Error();
        if (!active) return;
        const next = emptyEmployeeFacilityForm();
        Object.keys(next).forEach((key) => {
          next[key] = facilityBooleanKeys.includes(key)
            ? enabled(row[key])
            : (row[key] ?? "");
        });
        const relations = {
          employeeId: ["employee", employeeName(row)],
          companyId: ["company", row.company?.nameEn],
          sectorId: ["sector", sectorLabel(row.sector)],
          departmentId: ["department", row.department?.name],
          designationId: ["designation", row.designation?.name],
          shiftId: ["shift", row.shift?.shiftName],
        };
        const saved = {};
        Object.entries(relations).forEach(([key, [relation, label]]) => {
          next[key] = String(row[relation]?.id ?? row[key] ?? "");
          if (next[key]) {
            saved[key] = {
              value: next[key],
              label: label || next[key],
              departmentId: String(
                row.department?.id ?? row.departmentId ?? ""
              ),
              sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
              facilityType: row.designation?.facilityType || "",
            };
          }
        });
        for (const key of ["jDate", "fDate"])
          next[key] = (row[key] || "").slice(0, 10);

        const linked = row.app_user || null;
        setAppUser(linked);
        next.appUserEnabled = Boolean(linked);
        next.appUserEmail = linked?.email || "";
        next.appUserPassword = "";
        next.appUserMobileAccess = linked
          ? Boolean(linked.mobile_app_access)
          : true;
        next.appUserResetPassword = false;

        setForm(next);
        setFallback(saved);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError(employeeFacilityContent.form.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Add mode-এ নির্বাচিত employee-এর facility আছে কি না server থেকে যাচাই করে।
  useEffect(() => {
    if (edit || !form.employeeId) return undefined;
    let active = true;
    const employeeId = String(form.employeeId);
    setDuplicate({ employeeId, state: "loading" });
    new EmployeeFacilityService()
      .getFacWithEmpId(employeeId)
      .then((data) => {
        if (active) {
          setDuplicate({
            employeeId,
            state: (
              Array.isArray(data)
                ? data.length > 0
                : data && typeof data === "object"
                  ? Object.keys(data).length > 0
                  : Boolean(data)
            )
              ? "exists"
              : "clear",
          });
        }
      })
      .catch(() => {
        if (active) setDuplicate({ employeeId, state: "error" });
      });
    return () => {
      active = false;
    };
  }, [edit, form.employeeId, checkRetry]);

  // Android app user চালু থাকলে নির্বাচিত employee-এর জন্য login email তৈরি করে।
  useEffect(() => {
    if (!form.appUserEnabled || !form.employeeId || appUser?.id) {
      return undefined;
    }

    let active = true;
    new UserService()
      .suggestEmail(String(form.employeeId))
      .then((data) => {
        if (!active || !data?.email) return;
        setForm((current) =>
          current.appUserEmail === data.email
            ? current
            : { ...current, appUserEmail: data.email }
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [form.appUserEnabled, form.employeeId, appUser?.id]);

  // বর্তমান designation খুঁজে salary allocation-এর facility type নির্ধারণ করে।
  const selectedDesignation =
    (choices.designationId || []).find(
      (option) => option.value === String(form.designationId)
    ) ||
    (form.designationId === fallback.designationId?.value
      ? fallback.designationId
      : null);

  // Field বদলায়, সংশ্লিষ্ট error মুছে এবং team/location dependent value reset করে।
  function change(key, input) {
    setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "employeeId") setAppUser(null);
    setForm((current) => {
      const next = { ...current, [key]: input };
      if (key === "departmentId") next.designationId = "";
      if (key === "sectorId") next.shiftId = "";
      if (key === "employeeId") next.appUserEmail = "";
      if (key === "appUserEnabled") {
        if (input && !next.appUserPassword) {
          next.appUserPassword = generatePassword();
        }
        if (input) next.appUserMobileAccess = true;
        if (!input) next.appUserResetPassword = false;
      }
      if (key === "sGross" || key === "designationId") {
        const designation =
          key === "designationId"
            ? (choices.designationId || []).find(
                (option) => option.value === String(input)
              )
            : selectedDesignation;
        const allocation = salaryBreakdown(
          next.sGross,
          designation?.facilityType || ""
        );
        if (allocation) Object.assign(next, allocation);
      }
      return next;
    });
  }

  // Salary type ও designation অনুযায়ী allowance পুনরায় হিসাব করে।
  function calculateBreakdown() {
    const allocation = salaryBreakdown(
      form.sGross,
      selectedDesignation?.facilityType || ""
    );
    if (allocation) {
      setForm((current) => ({ ...current, ...allocation }));
    } else {
      setError(employeeFacilityContent.form.salaryError);
    }
  }

  // ধাপ এগোয়, প্রয়োজনীয় field যাচাই করে এবং facility create/update request পাঠায়।
  async function submit(event) {
    event.preventDefault();
    if (savingRef.current || !loaded) return;
    if (
      !edit &&
      (duplicate.employeeId !== String(form.employeeId) ||
        duplicate.state !== "clear")
    ) {
      setError(employeeFacilityContent.form.duplicateSubmitError);
      return;
    }
    const invalid = steps.findIndex((group) =>
      group.fields.some(
        ([key, , , required]) =>
          (required || (key === "serviceBill" && form.quarter)) &&
          String(form[key]).trim() === ""
      )
    );
    if (invalid >= 0) {
      setError(employeeFacilityContent.form.requiredError);
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      // API multipart body-তে boolean field-গুলো মূল server-সম্মত মানে পাঠায়।
      const payload = new FormData();
      Object.entries(form).forEach(([key, input]) => {
        if (key === "appUserEnabled") {
          payload.append(key, input ? "1" : "0");
          return;
        }
        if (key.startsWith("appUser") && !form.appUserEnabled) return;
        if (appUserBooleanKeys.includes(key)) {
          payload.append(key, input ? "1" : "0");
          return;
        }
        payload.append(
          key,
          key === "isFromFarm" || key === "isSalesPerson"
            ? input
              ? "1"
              : "0"
            : facilityBooleanKeys.includes(key)
              ? input
                ? "Yes"
                : "No"
              : input
        );
      });
      if (edit) payload.append("_method", "PATCH");
      const service = new EmployeeFacilityService();
      const result = edit
        ? await service.update(id, payload)
        : await service.create(payload);
      toast.success(
        edit
          ? employeeFacilityContent.form.updated
          : employeeFacilityContent.form.created
      );

      if (result?.app_user) {
        setAppUser({
          id: result.app_user.id,
          email: result.app_user.email,
          mobileAppAccess: Boolean(result.app_user.mobile_app_access),
          passwordSetAt: result.app_user.password_set_at || null,
          hasPassword: true,
        });
        setCredentials({ open: true, payload: result.app_user, userId: null });
        credentialsExitRef.current = true;
        return;
      }

      navigate("/employee-facility");
    } catch (cause) {
      // Server validation error-গুলো দেখিয়ে প্রথম ভুল থাকা ধাপে ফেরত নেয়।
      const validation = cause?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        cause?.response?.data?.message ||
          employeeFacilityContent.form.submitError
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // Credentials & QR modal খোলে (edit page-এ linked account-এর জন্য)।
  function openCredentials(userId) {
    setCredentials({ open: true, payload: null, userId: String(userId) });
  }

  function closeCredentials() {
    setCredentials({ open: false, payload: null, userId: null });
    if (credentialsExitRef.current) {
      credentialsExitRef.current = false;
      navigate("/employee-facility");
    }
  }

  // Salary ও allowance-গুলোর যোগফল summary panel-এ দেখায়।
  const allocationTotal = ["basics", "houses", "medicals", "foods"].reduce(
    (sum, key) => sum + Number(form[key] || 0),
    0
  );

  return {
    edit,
    form,
    loading,
    loaded,
    saving,
    error,
    errors,
    retryLoad: () => setRetry((current) => current + 1),
    choices,
    fallback,
    optionsError,
    retryChoices: () => setOptionsRetry((current) => current + 1),
    duplicate,
    retryDuplicateCheck: () => setCheckRetry((current) => current + 1),
    selectedDesignation,
    allocationTotal,
    change,
    calculateBreakdown,
    submit,
    appUser,
    credentials,
    openCredentials,
    closeCredentials,
  };
}
