import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import CandidateService from "@/services/CandidateService";
import CircularService from "@/services/CircularService";
import { candidatePayload } from "../candidateFields";
import { groups, empty } from "../candidateFormConfig";

// Candidate form-এর edit load, circular choices, validation ও save flow সামলায়।
export default function useCandidateForm(id) {
  const edit = Boolean(id),
    navigate = useNavigate(),
    submitting = useRef(false);
  const [form, setForm] = useState(empty),
    [files, setFiles] = useState({}),
    [existing, setExisting] = useState({}),
    [preview, setPreview] = useState(""),
    [cvPreview, setCvPreview] = useState("");
  const [saving, setSaving] = useState(false),
    [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [retry, setRetry] = useState(0);
  const [circulars, setCirculars] = useState([]),
    [fallback, setFallback] = useState(null),
    [choicesError, setChoicesError] = useState(""),
    [choicesRetry, setChoicesRetry] = useState(0);
  useEffect(() => {
    let active = true;
    new CircularService()
      .options()
      .then((options) => {
        if (active) {
          setCirculars(options || []);
          setChoicesError("");
        }
      })
      .catch(() => {
        if (active) setChoicesError("Unable to load recruitment circulars.");
      });
    return () => {
      active = false;
    };
  }, [choicesRetry]);
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new CandidateService()
      .getOne(id)
      .then((row) => {
        if (!row) throw Error("Candidate not found");
        if (!active) return;
        const next = empty();
        Object.keys(next).forEach((key) => {
          next[key] = row[key] ?? "";
        });
        next.circularId = String(row.circular?.id ?? row.circularId ?? "");
        next.birthDate = String(row.birthDate || "").slice(0, 10);
        setForm(next);
        setFallback(
          next.circularId
            ? {
                value: next.circularId,
                label: row.circular?.cName || next.circularId,
              }
            : null
        );
        setExisting({ image: row.image, cvFile: row.cvFile });
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load this candidate. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  useEffect(() => {
    if (!files.image) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(files.image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files.image]);
  useEffect(() => {
    if (!files.cvFile) {
      setCvPreview("");
      return;
    }
    const url = URL.createObjectURL(files.cvFile);
    setCvPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files.cvFile]);
  function change(key, input) {
    setForm((current) => ({
      ...current,
      [key]:
        key === "phoneNumber" ? input.replace(/\D/g, "").slice(0, 11) : input,
    }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }
  async function submit(event) {
    event.preventDefault();
    if (submitting.current || !loaded) return;
    const missingRequired = groups
      .flatMap((group) => group.fields)
      .some(
        ([key, , , required]) =>
          required && String(form[key] ?? "").trim() === ""
      );
    if (missingRequired) {
      setError("Complete the required fields before saving.");
      return;
    }
    if (!/^01\d{9}$/.test(form.phoneNumber)) {
      setErrors({
        phoneNumber: ["Enter an 11-digit phone number starting with 01."],
      });
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new CandidateService(),
        payload = candidatePayload(form, files, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Candidate updated successfully"
          : "Candidate created successfully"
      );
      navigate("/candidate");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the candidate. Please retry."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  // Form screen-কে state, errors ও submit/change callback দেয়।
  return {
    edit,
    navigate,
    form,
    setForm,
    files,
    setFiles,
    existing,
    preview,
    cvPreview,
    saving,
    reading,
    loaded,
    error,
    setRetry,
    choicesError,
    setChoicesRetry,
    circulars,
    fallback,
    errors,
    setErrors,
    submit,
    change,
  };
}
