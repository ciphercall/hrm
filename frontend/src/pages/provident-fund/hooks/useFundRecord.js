import { useEffect, useState } from "react";
import ProvidentFundService from "@/services/ProvidentFundService";
import { fromFund } from "../providentFundFields";

// Edit mode-এর record load করে form-এর initial data তৈরি করে।
export default function useFundRecord(id, edit, retry) {
  const [form, setForm] = useState(null),
    [original, setOriginal] = useState(null);
  const [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit);
  const [error, setError] = useState("");
  // Request lifecycle guard stale response-কে state বদলাতে দেয় না।
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new ProvidentFundService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromFund(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active)
          setError("Unable to load this provident fund. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  return { form, setForm, original, reading, loaded, error, setError };
}
