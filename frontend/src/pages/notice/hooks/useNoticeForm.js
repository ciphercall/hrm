import { useEffect, useState } from "react";
import NoticeService from "@/services/NoticeService";
import DepartmentService from "@/services/DepartmentService";
import { empty, fromNotice, types, departmentName } from "../noticeFields";
import useNoticeFormSubmit from "./useNoticeFormSubmit";

// Add/edit notice-এর state ও API কাজগুলো UI component থেকে আলাদা রাখে।
export default function useNoticeForm(id) {
  const edit = !!id;
  const [form, setForm] = useState(empty);
  const [original, setOriginal] = useState(null);
  const [image, setImage] = useState(null);
  const [reading, setReading] = useState(edit);
  const [loaded, setLoaded] = useState(!edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [retry, setRetry] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);

  // Department dropdown-এর options আনে; component বন্ধ হলে state update ঠেকায়।
  useEffect(() => {
    let active = true;
    new DepartmentService()
      .getAll()
      .then((rows) => {
        if (!active) return;
        setDepartments(
          (rows || []).map((row) => ({
            value: String(row.id),
            label: row.name,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load departments.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Edit mode-এ notice data load করে; retry করলে আবার record পড়ে।
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new NoticeService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromNotice(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this notice. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Input change হলে form value বদলায় এবং ওই field-এর error সরায়।
  function change(key, input) {
    setForm((current) => ({ ...current, [key]: input }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  const submit = useNoticeFormSubmit({
    id,
    edit,
    loaded,
    form,
    image,
    setError,
    setErrors,
    setSaving,
  });

  const departmentOptions = [...departments];
  if (
    form.departmentId &&
    !departmentOptions.some((row) => row.value === form.departmentId)
  ) {
    departmentOptions.push({
      value: form.departmentId,
      label: original ? departmentName(original) : form.departmentId,
    });
  }
  const typeOptions = [...types];
  if (form.nType && !typeOptions.some((row) => row.value === form.nType)) {
    typeOptions.push({ value: form.nType, label: form.nType });
  }

  return {
    edit,
    form,
    original,
    image,
    setImage,
    reading,
    loaded,
    saving,
    error,
    setError,
    errors,
    retry,
    setRetry,
    choiceError,
    setChoiceRetry,
    departmentOptions,
    typeOptions,
    change,
    submit,
  };
}
