import { useMemo, useState } from "react";
import {
  empty,
  withdrawalAmounts,
  employeeName,
  dateLabel,
  money,
  value,
} from "../providentFundFields";
import { editGroups, withdrawGroups } from "../providentFundFormConfig";
import useFundEmployees from "./useFundEmployees";
import useFundInfo from "./useFundInfo";
import useFundRecord from "./useFundRecord";
import useFundSubmit from "./useFundSubmit";

// Form mode, data hooks, review values ও field changes একত্রে দেয়।
export default function useProvidentFundForm(id) {
  const edit = !!id,
    groups = edit ? editGroups : withdrawGroups;
  const [step, setStep] = useState(0),
    [retry, setRetry] = useState(0),
    [choiceRetry, setChoiceRetry] = useState(0);
  const record = useFundRecord(id, edit, retry);
  const form = record.form || { ...empty(), wdrDate: "", profit: "" };
  const { employees, choiceError } = useFundEmployees(choiceRetry);
  const fund = useFundInfo();
  const amounts = withdrawalAmounts(fund.info, form.profit);
  const submit = useFundSubmit({
    id,
    edit,
    loaded: record.loaded,
    groups,
    form,
    amounts,
    employees,
  });
  // Input change করলে server validation error সরিয়ে দেয়, employee বদলালে balance আনে।
  function change(key, input) {
    record.setForm((current) => ({ ...(current || empty()), [key]: input }));
    submit.setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "employeeId" && !edit) fund.loadInfo(input);
  }
  // Dropdown-এ current employee না থাকলেও edit value-টি selectable রাখে।
  const employeeOptions = useMemo(() => {
    const options = [...employees];
    if (
      form.employeeId &&
      !options.some((row) => row.value === form.employeeId)
    )
      options.push({
        value: form.employeeId,
        label: record.original
          ? employeeName(record.original)
          : `Employee #${form.employeeId}`,
      });
    return options;
  }, [employees, form.employeeId, record.original]);
  const balances = [
    ["Opening balance", money(fund.info?.openingBalance)],
    ["Opening interest", money(fund.info?.openingBalanceInterest)],
    ["Total base amount", money(fund.info?.pfAmountTotal)],
    ["Total interest", money(fund.info?.pfInterestTotal)],
    ["Available balance", money(amounts.balance)],
  ];
  const review = edit
    ? [
        [
          "Employee",
          employeeOptions.find((row) => row.value === form.employeeId)?.label,
        ],
        ["Joining date", dateLabel(form.doj)],
        ["Start date", dateLabel(form.startDate)],
        ["Added date", dateLabel(form.addDate)],
        ["Basic salary", money(form.basicSalary)],
        ["Gross salary", money(form.grossSalary)],
        ["PF percentage", `${form.percentPf}%`],
        ["Withdrawal date", dateLabel(form.wDraw)],
        ["Status", form.status],
      ]
    : [
        [
          "Employee",
          employeeOptions.find((row) => row.value === form.employeeId)?.label,
        ],
        ...balances,
        ["Withdrawal date", dateLabel(form.wdrDate)],
        ["Profit percentage", `${form.profit}%`],
        ["Closing balance", money(amounts.balance)],
        ["Closing profit", money(amounts.profit)],
        ["Closing total", money(amounts.total)],
      ];
  // Continue-তে বর্তমান ধাপ যাচাই, শেষ ধাপে পূর্ণ validation ও save করে।
  async function submitStep(event) {
    event.preventDefault();
    if (!submit.validate(2, setStep, fund.info, fund.loading, fund.error))
      return;
    const target = await submit.save();
    if (target >= 0) setStep(target);
  }
  return {
    edit,
    groups,
    step,
    setStep,
    form,
    change,
    employeeOptions,
    choiceError,
    retry: () => setRetry((n) => n + 1),
    retryChoices: () => setChoiceRetry((n) => n + 1),
    fund,
    amounts,
    balances,
    review,
    record,
    submit,
    submitStep,
  };
}
