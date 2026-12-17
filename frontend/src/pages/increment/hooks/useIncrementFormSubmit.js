import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import IncrementService from "@/services/IncrementService";
import { incrementPayload } from "../incrementFields";
import { groups } from "../incrementFormConfig";

// Step validation ও save request form state থেকে আলাদা রাখে।
export default function useIncrementFormSubmit({
  id,
  edit,
  form,
  loaded,
  employeeLoading,
  employeeError,
  setError,
  setErrors,
  setSaving,
}) {
  const running = useRef(false);
  const navigate = useNavigate();

  // Assignment এবং non-negative salary/date values যাচাই করে।
  function validate() {
    if (
      !form.employeeId ||
      !form.companyId ||
      !form.sectorId ||
      employeeLoading ||
      employeeError
    ) {
      setError("Select an employee and load their assignment information.");
      return false;
    }
    if (
      !form.incTitle.trim() ||
      !form.incDate ||
      form.incAmount === "" ||
      !Number.isFinite(Number(form.incAmount)) ||
      Number(form.incAmount) < 0 ||
      form.currSalary === "" ||
      !Number.isFinite(Number(form.currSalary)) ||
      Number(form.currSalary) < 0 ||
      form.totalSalary === "" ||
      Number(form.totalSalary) < 0 ||
      (form.serviceBill !== "" &&
        (!Number.isFinite(Number(form.serviceBill)) ||
          Number(form.serviceBill) < 0))
    ) {
      setError(
        "Enter a title, effective date and valid non-negative salary amounts."
      );
      return false;
    }
    return true;
  }

  // Continue action চালায় এবং শেষ ধাপে API create/update সম্পন্ন করে।
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded) return;
    if (!validate()) return;
    running.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new IncrementService();
      const payload = incrementPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Increment updated successfully"
          : "Increment created successfully"
      );
      navigate("/increment");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the increment. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  return submit;
}
