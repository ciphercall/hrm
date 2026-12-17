import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ProvidentFundService from "@/services/ProvidentFundService";
import createAppAlert from "@/components/ui/createAppAlert";
import { fundPayload, withdrawalPayload, money } from "../providentFundFields";

// Step validation, confirmation dialog এবং save request পরিচালনা করে।
export default function useFundSubmit({
  id,
  edit,
  loaded,
  groups,
  form,
  amounts,
  employees,
}) {
  const navigate = useNavigate(),
    running = useRef(false);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  // Step অনুযায়ী input যাচাই করে ভুল থাকলে সংশ্লিষ্ট ধাপে ফেরায়।
  function validate(step, setStep, info, infoLoading, infoError) {
    if (
      !form.employeeId ||
      (!edit && (!info || infoLoading || infoError || amounts.balance <= 0))
    ) {
      setStep(0);
      setError(
        edit
          ? "Select an employee."
          : "Load an employee with a positive fund balance."
      );
      return false;
    }
    if (edit && (!form.doj || !form.startDate || !form.addDate)) {
      setStep(0);
      setError("Enter the joining, start and added dates.");
      return false;
    }
    if (
      edit &&
      (["basicSalary", "grossSalary", "percentPf"].some(
        (key) =>
          form[key] === "" ||
          !Number.isFinite(Number(form[key])) ||
          Number(form[key]) < 0
      ) ||
        Number(form.percentPf) > 100)
    ) {
      setStep(1);
      setError("Enter valid salary amounts and a PF percentage from 0 to 100.");
      return false;
    }
    if (
      !edit &&
      (!form.wdrDate ||
        form.profit === "" ||
        !Number.isFinite(Number(form.profit)) ||
        Number(form.profit) < 0)
    ) {
      setStep(1);
      setError(
        "Enter a withdrawal date and a valid non-negative profit percentage."
      );
      return false;
    }
    return true;
  }
  // Confirmed হলে mode অনুযায়ী update অথবা withdrawal API call করে।
  async function save() {
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new ProvidentFundService();
      if (edit) await service.update(id, fundPayload(form));
      else {
        const choice =
          employees.find((row) => row.value === form.employeeId)?.label ||
          "this employee";
        const result = await createAppAlert().fire({
          icon: "question",
          title: "Confirm provident fund withdrawal",
          text: `Withdraw ${money(amounts.total)} for ${choice}?`,
          showCancelButton: true,
          confirmButtonText: "Yes, withdraw",
          cancelButtonText: "Cancel",
          focusCancel: true,
        });
        if (!result.isConfirmed) return;
        await service.withdraw(
          withdrawalPayload(form.employeeId, form.wdrDate, amounts)
        );
      }
      toast.success(
        edit
          ? "Provident fund updated successfully"
          : "Withdrawal recorded successfully"
      );
      navigate("/provident-fund");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the provident fund. Please retry."
      );
      const target = groups.findIndex((group) =>
        group.fields.some(([key]) => validation[key])
      );
      if (target >= 0) return target;
    } finally {
      running.current = false;
      setSaving(false);
    }
    return -1;
  }
  return { saving, error, setError, errors, setErrors, validate, save };
}
