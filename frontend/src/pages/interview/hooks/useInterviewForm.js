import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import InterviewService from "@/services/InterviewService";
import CompanyService from "@/services/CompanyService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import CandidateService from "@/services/CandidateService";
import DesignationService from "@/services/DesignationService";
import { candidateName } from "../interviewFields";
import {
  scoreKeys,
  groups,
  empty,
  recommendations,
} from "../interviewFormConfig";

// Interview choices, edit loading, score validation ও save request পরিচালনা করে।
export default function useInterviewForm(id) {
  const edit = Boolean(id),
    navigate = useNavigate(),
    submitting = useRef(false);
  const [form, setForm] = useState(empty),
    [saving, setSaving] = useState(false),
    [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState({
      recommendation: recommendations,
    }),
    [fallback, setFallback] = useState({}),
    [optionsError, setOptionsError] = useState(""),
    [optionsRetry, setOptionsRetry] = useState(0);
  const total = scoreKeys.reduce((sum, key) => sum + Number(form[key] || 0), 0);
  useEffect(() => {
    let active = true;
    const requests = [
      ["companyId", new CompanyService().getAll(), (row) => row.nameEn],
      ["sectorId", new SectorService().getAll(), (row) => sectorLabel(row)],
      [
        "candidateCode",
        new CandidateService().getCandidateList(),
        (row) =>
          candidateName({
            candidate: row,
          }),
      ],
      [
        "designationId",
        new DesignationService().getAll(),
        (row) => [row.name, row.department?.name].filter(Boolean).join(" · "),
      ],
    ];
    Promise.allSettled(requests.map((request) => request[1])).then(
      (results) => {
        if (!active) return;
        setChoices((current) => {
          const next = {
            ...current,
          };
          results.forEach((result, index) => {
            if (result.status === "fulfilled")
              next[requests[index][0]] = (result.value || []).map((row) => ({
                value: String(row.id),
                label: requests[index][2](row),
              }));
          });
          return next;
        });
        setOptionsError(
          results.some((result) => result.status === "rejected")
            ? "Some choices could not be loaded. Retry to select them."
            : ""
        );
      }
    );
    return () => {
      active = false;
    };
  }, [optionsRetry]);
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setError("");
    setLoaded(false);
    new InterviewService()
      .getOne(id)
      .then((row) => {
        if (!row) throw new Error("Interview not found");
        if (!active) return;
        const next = empty();
        Object.keys(next).forEach((key) => {
          next[key] = row[key] ?? "";
        });
        const relations = {
          companyId: ["company", row.company?.nameEn],
          sectorId: ["sector", sectorLabel(row.sector)],
          candidateCode: ["candidate", candidateName(row)],
          designationId: ["designation", row.designation?.name],
        };
        const options = {};
        Object.entries(relations).forEach(([key, [relation, label]]) => {
          next[key] = String(row[relation]?.id ?? row[key] ?? "");
          if (next[key])
            options[key] = {
              value: next[key],
              label: label || next[key],
            };
        });
        next.interviewDate = (row.interviewDate || "").slice(0, 10);
        setForm(next);
        setFallback(options);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load this interview. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  function change(key, input) {
    setForm((current) => ({
      ...current,
      [key]:
        scoreKeys.includes(key) && input !== ""
          ? String(Math.max(0, Math.min(10, Number(input))))
          : input,
    }));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (submitting.current || !loaded) return;
    const invalid = groups.findIndex((group) =>
      group.fields.some(
        ([key, , , required]) => required && String(form[key]).trim() === ""
      )
    );
    if (invalid >= 0) {
      setError("Complete the required fields before saving.");
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, input]) =>
        payload.append(key, input)
      );
      payload.append("totalMarks", String(total));
      if (edit) payload.append("_method", "PATCH");
      const service = new InterviewService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Interview updated successfully"
          : "Interview created successfully"
      );
      navigate("/interview");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the interview. Please retry."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  // Form view-কে record, loading state ও submit handlers দেয়।
  return {
    edit,
    navigate,
    form,
    saving,
    reading,
    loaded,
    error,
    setRetry,
    choices,
    optionsError,
    setOptionsRetry,
    fallback,
    total,
    errors,
    change,
    submit,
  };
}
