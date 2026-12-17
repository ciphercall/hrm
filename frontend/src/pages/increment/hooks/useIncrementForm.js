import { useEffect, useState } from "react";
import IncrementService from "@/services/IncrementService";
import { empty, fromIncrement, newSalary } from "../incrementFields";
import useIncrementEmployee from "./useIncrementEmployee";
import useIncrementChoices from "./useIncrementChoices";
import useIncrementFormSubmit from "./useIncrementFormSubmit";
import {
  createIncrementOptions,
  createIncrementReview,
} from "../components/incrementReview";

// Increment form-এর record, employee assignment ও edit/create state পরিচালনা করে।
export default function useIncrementForm(id) {
  const edit = !!id;
  const [form, setForm] = useState(empty);
  const [original, setOriginal] = useState(null);
  const [reading, setReading] = useState(edit);
  const [loaded, setLoaded] = useState(!edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [retry, setRetry] = useState(0);
  const [choiceRetry, setChoiceRetry] = useState(0);
  const { choices, choiceError } = useIncrementChoices(choiceRetry);
  const {
    loading: employeeLoading,
    error: employeeError,
    setError: setEmployeeError,
    loadEmployee,
  } = useIncrementEmployee(setForm);

  // Edit route-এ বিদ্যমান increment পড়ে form-এর field-এ বসায়।
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new IncrementService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromIncrement(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this increment. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Field update করে salary change হলে নতুন salary আবার হিসাব করে।
  function change(key, input) {
    setForm((current) => {
      const next = { ...current, [key]: input };
      if (key === "incAmount" || key === "currSalary")
        next.totalSalary = newSalary(next);
      return next;
    });
    setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "employeeId") loadEmployee(input);
  }

  const options = createIncrementOptions(choices, form, original);
  const review = createIncrementReview(options, form, edit);
  const submit = useIncrementFormSubmit({
    id,
    edit,
    form,
    loaded,
    employeeLoading,
    employeeError,
    setError,
    setErrors,
    setSaving,
  });

  return {
    edit,
    form,
    original,
    reading,
    loaded,
    saving,
    error,
    setError,
    errors,
    setErrors,
    retry,
    setRetry,
    choiceError,
    setChoiceRetry,
    employeeLoading,
    employeeError,
    setEmployeeError,
    loadEmployee,
    options,
    review,
    change,
    submit,
  };
}
