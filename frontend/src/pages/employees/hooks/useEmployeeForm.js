import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import EmployeeService from "@/services/EmployeeService";
import CandidateService from "@/services/CandidateService";
import InterviewService from "@/services/InterviewService";
import { employeeContent } from "../config/content";
import {
  emptyEmployeeForm,
  normalizeEmployeeValue,
} from "../config/employeeForm";

/** Employee add/edit form-এর API, state ও interaction logic এক জায়গায় রাখে। */
export default function useEmployeeForm(id) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyEmployeeForm);
  const [candidates, setCandidates] = useState([]);
  const [candidate, setCandidate] = useState(null);
  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [preview, setPreview] = useState("");
  const [reading, setReading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [retry, setRetry] = useState(0);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [loaded, setLoaded] = useState(!edit);
  const candidateRequest = useRef(0);
  const submitting = useRef(false);

  // নির্বাচিত ছবির অস্থায়ী URL তৈরি করে এবং form ছাড়লে memory থেকে সরায়।
  useEffect(() => {
    if (!image) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  // Add mode-এ candidate options আনে; edit mode-এ record-এর বর্তমান মান বসায়।
  useEffect(() => {
    let active = true;

    if (!edit) {
      new InterviewService()
        .getSelectedCandidates()
        .then((list) => {
          if (!active) return;
          if (!Array.isArray(list))
            throw new Error(employeeContent.form.optionsUnavailable);
          setCandidates(list);
          setOptionsError("");
        })
        .catch(() => {
          if (active)
            setOptionsError(employeeContent.form.candidateOptionsError);
        });
    }

    if (edit) {
      setReading(true);
      setError("");
      new EmployeeService()
        .getOne(id)
        .then((data) => {
          if (!active) return;
          if (!data) throw new Error(employeeContent.form.employeeNotFound);
          setForm(
            Object.fromEntries(
              Object.keys(emptyEmployeeForm()).map((key) => [
                key,
                normalizeEmployeeValue(
                  key,
                  key === "candidateCode"
                    ? (data.candidate?.id ?? data.candidateCode)
                    : data[key]
                ),
              ])
            )
          );
          setLoaded(true);
          setExistingImage(data.image || "");
          if (data.candidate) {
            setCandidate({
              value: data.candidate.id,
              label: `${data.candidate.firstName || ""} ${data.candidate.lastName || ""} (${data.candidate.candidateCode || data.candidate.id})`,
            });
          }
        })
        .catch(() => {
          if (active) setError(employeeContent.form.employeeLoadError);
        })
        .finally(() => {
          if (active) setReading(false);
        });
    }

    return () => {
      active = false;
      // Route বদলালে আগের candidate response-গুলোকে stale হিসেবে চিহ্নিত করে।
      candidateRequest.current++;
    };
  }, [id, edit, retry]);

  // Form-এর একটি field বদলায়, বাকি field-এর বর্তমান মান অক্ষত রাখে।
  function changeField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  // Candidate নির্বাচন form-এ রাখে এবং সংশ্লিষ্ট personal data পূরণ করে।
  async function selectCandidate(option) {
    setCandidate(option);
    setForm((current) => ({ ...current, candidateCode: option?.value ?? "" }));
    const request = ++candidateRequest.current;
    setCandidateLoading(Boolean(option));
    if (!option) return;

    try {
      const data = await new CandidateService().getOne(option.value);
      if (request !== candidateRequest.current) return;
      if (!data) throw new Error(employeeContent.form.candidateUnavailable);

      // Candidate API-র property নাম employee form-এর property নামের সঙ্গে মিলায়।
      const mapping = {
        first_name: "firstName",
        last_name: "lastName",
        nid: "nid",
        permanent_address: "permanentAddress",
        current_address: "presentAddress",
        dob: "birthDate",
        phone_number: "phoneNumber",
        fathersName: "fathersName",
        mothersName: "mothersName",
        family_number: "familyNumber",
        educationType: "education",
        gender: "gender",
        email: "email",
        blood_group: "bloodGroup",
        marital_status: "maritalStatus",
      };
      setForm((current) => ({
        ...current,
        ...Object.fromEntries(
          Object.entries(mapping).map(([key, source]) => [
            key,
            normalizeEmployeeValue(key, data?.[source]),
          ])
        ),
      }));
    } catch {
      if (request === candidateRequest.current)
        setError(employeeContent.form.candidateLoadError);
    } finally {
      if (request === candidateRequest.current) setCandidateLoading(false);
    }
  }

  // পরের ধাপে যায়; শেষ ধাপে validation/backend-এ employee save করে।
  async function submit(event) {
    event.preventDefault();
    if (submitting.current || saving || reading || candidateLoading || !loaded)
      return;
    submitting.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      // API-র multipart format-এ সব field, ছবি এবং edit method পাঠায়।
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) =>
        payload.append(key, String(value ?? ""))
      );
      if (image) payload.append("image", image);
      if (edit) payload.append("_method", "PATCH");

      const service = new EmployeeService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? employeeContent.form.updated : employeeContent.form.created
      );
      navigate("/employees");
    } catch (cause) {
      // Server validation errors remain beside the corresponding flat form fields.
      const validation = cause?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        cause?.response?.data?.message || employeeContent.form.submitError
      );
    } finally {
      // Request শেষ হলে duplicate-submit guard ও loading state স্বাভাবিক করে।
      submitting.current = false;
      setSaving(false);
    }
  }

  // Employee বা candidate options আবার লোড করতে effect-গুলোকে পুনরায় চালায়।
  function retryLoad() {
    setRetry((current) => current + 1);
  }

  return {
    edit,
    form,
    candidates,
    candidate,
    image,
    existingImage,
    preview,
    reading,
    saving,
    error,
    errors,
    candidateLoading,
    optionsError,
    loaded,
    changeField,
    selectCandidate,
    submit,
    retryLoad,
    setImage,
  };
}
