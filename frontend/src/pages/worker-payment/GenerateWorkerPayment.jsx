import SectorService, { sectorLabel } from "@/services/SectorService";
import dayjs from "dayjs";
import Flatpickr from "react-flatpickr";
import { useEffect, useState } from "react";
import ReactSelect from "react-select";
import Select from "@/components/ui/Select";
import WorkerPaymentService from "@/services/WorkerPaymentService";
import Button from "@/components/ui/Button";
import WorkerActivity from "@/components/encaps/worker-payments/WorkerActivity";
import WorkerActivityDetails from "@/components/encaps/worker-payments/WorkerActivityDetails";
import Textinput from "@/components/ui/Textinput";
import ContractPaymentService from "@/services/ContractPaymentService";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import GenerateWorkerPaymentValMsg from "@/components/encaps/contract-payments/GenerateWorkerPaymentValMsg";
import Icon from "@/components/ui/Icon";
import "@/pages/employees/css/Employees.css";
import "./GenerateWorkerPayment.css";

const columns = [
  "Worker",
  "W Type",
  "T Present",
  "T Payment",
  "T Meals",
  "Meal Cost",
  "Net Payable",
  "O Payable",
  "O Receivable",
  "Adj Payable",
];
const asDate = (value) => {
  const date = Array.isArray(value) ? value[0] : value;
  return date && dayjs(date).isValid() ? dayjs(date).format("YYYY-MM-DD") : "";
};
const workerLabel = (worker) => {
  if (worker == null) return "—";
  if (typeof worker === "string" || typeof worker === "number")
    return String(worker);
  return (
    worker.name ||
    worker.workerName ||
    worker.conWorkerId ||
    worker.id ||
    "Worker"
  );
};

const GenerateWorkerPayment = () => {
  const [sectors, setSectors] = useState([]);
  const [selectedSectors, setSelectedSectors] = useState([]);

  const [dateFrom, setDateFrom] = useState(
    dayjs().subtract(1, "w").format("YYYY-MM-DD")
  );
  const [dateTo, setDateTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [workerType, setWorkerType] = useState("");

  const [paymentInput, setPaymentInput] = useState([]);

  // UX state
  const [isLoading, setIsLoading] = useState(false);
  const [crLoading, setCrLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState([]);

  const navigate = useNavigate();

  const clearGenerated = () => {
    setPaymentInput([]);
    setValMsgs([]);
  };

  const updatePaymentInput = (i, newValue) => {
    const updated = paymentInput.map((item, idx) => {
      if (idx === i) {
        return { ...newValue };
      } else {
        return { ...item };
      }
    });

    return updated;
  };

  const handleChange = (e, idx, fieldName) => {
    const newDetail = {
      ...paymentInput[idx],
      [fieldName]: e.target.value,
    };

    const { othersPayable, othersReceivable, netPayable } = newDetail;
    newDetail["adjustedPayable"] =
      (Number(netPayable) || 0) +
      (Number(othersPayable) || 0) -
      (Number(othersReceivable) || 0);

    return setPaymentInput(updatePaymentInput(idx, newDetail));
  };

  async function getSupps() {
    try {
      const data = await new SectorService().getSecList();
      const ops = data?.map((sec) => ({
        value: sec?.id,
        label: sectorLabel(sec),
        code: sec?.sectorCode,
      }));
      setSectors(ops);
    } catch (err) {
      console.log(err);
    }
  }

  async function generate() {
    const from = asDate(dateFrom);
    const to = asDate(dateTo);
    if (!workerType) {
      toast.error("Select a worker type before generating payments.");
      return;
    }
    if (!dayjs(from).isValid() || !dayjs(to).isValid() || to < from) {
      toast.error("Choose a valid date range.");
      return;
    }
    setIsLoading(true);
    setValMsgs([]);
    try {
      const payload = {
        sectorIds: selectedSectors?.map((sec) => sec?.value),
      };

      const data = await new WorkerPaymentService().generatePayment(
        from,
        to,
        workerType,
        payload
      );
      setPaymentInput(
        (Array.isArray(data) ? data : []).map((item) => ({
          ...item,
          othersPayable: item.othersPayable ?? 0,
          othersReceivable: item.othersReceivable ?? 0,
          adjustedPayable:
            item.adjustedPayable ??
            (Number(item.netPayable) || 0) +
              (Number(item.othersPayable) || 0) -
              (Number(item.othersReceivable) || 0),
        }))
      );
    } catch (err) {
      console.log(err);
      setPaymentInput([]);
      const messages = err?.response?.data?.data;
      setValMsgs(Array.isArray(messages) ? messages : []);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to generate payments."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreate() {
    setCrLoading(true);
    try {
      const filteredPaymentInput = footerRows;
      if (!filteredPaymentInput.length) {
        toast.error("Generate payment rows before creating a payment.");
        return;
      }

      const payload = {
        billingDate: dayjs().format("YYYY-MM-DD"),
        workStartDate: asDate(dateFrom),
        workEndDate: asDate(dateTo),
        workerType,
        contract_payment_details: filteredPaymentInput.map((item) => ({
          ...item,
          meal: null,
          attendance: null,
          workingDays: item?.totalPresent,
        })),
        sectorIds: selectedSectors?.map((sector) => sector?.value),
      };

      console.log("Filtered Payload before submission:", payload);

      await new ContractPaymentService().create(payload);
      toast.success("Created!");
      navigate("/contractual-payments");
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || "Something went wrong!";
      toast.error(msg);
      console.log(err);
    } finally {
      setCrLoading(false);
    }
  }

  useEffect(() => {
    getSupps();
  }, []);

  const footerRows = paymentInput.filter(
    (item) =>
      String(item.workerType || "").toLowerCase() === workerType.toLowerCase()
  );

  const totalPresent = footerRows.reduce(
    (sum, item) => sum + Number(item?.totalPresent || 0),
    0
  );

  const totalPayment = footerRows.reduce(
    (sum, item) => sum + Number(item?.totalPayment || 0),
    0
  );

  const totalMeals = footerRows.reduce(
    (sum, item) => sum + Number(item?.totalMeals || 0),
    0
  );

  const totalNetPayable = footerRows.reduce(
    (sum, item) => sum + Number(item?.netPayable || 0),
    0
  );

  const totalAdjPayable = footerRows.reduce(
    (sum, item) => sum + Number(item?.adjustedPayable || 0),
    0
  );

  return (
    <div className="employee-form-page worker-payment-generation-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">CONTRACTUAL WORKERS</span>
          <h1>Generate worker payment</h1>
          <p>
            Review attendance and meal totals, adjust amounts, then create the
            payment.
          </p>
        </div>
        <Link className="employee-button" to="/contractual-payments">
          <Icon icon="heroicons:arrow-left" /> Back
        </Link>
      </header>

      <section
        className="worker-payment-filter-surface"
        aria-label="Payment period and worker filters"
      >
        <header className="worker-payment-filter-heading">
          <div>
            <h2>Payment filters</h2>
            <p>Choose sectors, worker type and period to calculate payments.</p>
          </div>
          {paymentInput.length > 0 && (
            <Link
              className="employee-button"
              to={`/_print/w-payment-generate-print?${new URLSearchParams({
                sectorIds: selectedSectors
                  .map((sector) => sector.value)
                  .join(","),
                dateFrom: asDate(dateFrom),
                dateTo: asDate(dateTo),
                workerType,
              }).toString()}`}
              state={{
                paymentInput,
                workerType,
                dateFrom: asDate(dateFrom),
                dateTo: asDate(dateTo),
                sectors: selectedSectors.map((sector) => sector.label),
              }}
            >
              <Icon icon="heroicons:printer" /> Print preview
            </Link>
          )}
        </header>
        <div className="worker-payment-sector-field">
          <label className="form-label">Select Sector</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={selectedSectors}
            onChange={(value) => {
              setSelectedSectors(value || []);
              clearGenerated();
            }}
            isMulti
          />
        </div>

        <div className="">
          <label className="form-label">From Date</label>
          <Flatpickr
            value={dateFrom}
            className="form-control py-2"
            onChange={(date) => {
              setDateFrom(date);
              clearGenerated();
            }}
          />
        </div>

        <div className="">
          <label className="form-label">To Date</label>
          <Flatpickr
            value={dateTo}
            className="form-control py-2"
            onChange={(date) => {
              setDateTo(date);
              clearGenerated();
            }}
          />
        </div>

        <Select
          value={workerType}
          onChange={(e) => {
            setWorkerType(e.target.value);
            clearGenerated();
          }}
          label="Select Worker Type"
          placeholder="Worker Type"
          options={[
            "Construction",
            "Plumbing",
            "Cleaning",
            "Woodwork",
            "maintence",
            "Fertilizer Labour",
            "Painter",
          ].map((item) => ({
            value: item?.toLowerCase(),
            label: item,
          }))}
        />

        <div className="worker-payment-generate-action">
          <Button
            text="Generate"
            className="employee-button primary"
            onClick={() => generate()}
            isLoading={isLoading}
          />
        </div>
      </section>

      <section className="employee-detail-section worker-payment-results">
        <header className="worker-payment-results-heading">
          <div>
            <h2>Generated worker payment</h2>
            <p>
              {footerRows.length} workers ·{" "}
              {workerType || "Select a worker type"}
            </p>
          </div>
          <span className="employee-status">{footerRows.length} records</span>
        </header>
        <div className="worker-payment-table-scroll">
          <table className="worker-payment-table">
            <thead>
              <tr>
                {columns.map((column, i) => (
                  <th key={i} scope="col" className="table-th">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paymentInput
                ?.map((item, index) => ({ item, index }))
                .filter(
                  ({ item }) =>
                    String(item.workerType || "").toLowerCase() ===
                    workerType.toLowerCase()
                )
                .map(({ item, index }) => (
                  <tr key={item.id ?? item.workerId ?? index}>
                    <td>
                      <WorkerActivity worker={workerLabel(item?.worker)}>
                        <WorkerActivityDetails activity={item} />
                      </WorkerActivity>
                    </td>
                    <td>{item?.workerType || "—"}</td>
                    <td>{item?.totalPresent ?? "—"}</td>
                    <td>{item?.totalPayment ?? "—"}</td>
                    <td>{item?.totalMeals ?? "—"}</td>
                    <td>{item?.mealCost ?? "—"}</td>
                    <td>{item?.netPayable ?? "—"}</td>
                    <td>
                      <Textinput
                        type="number"
                        placeholder="O Pay"
                        value={item?.othersPayable ?? 0}
                        onChange={(e) =>
                          handleChange(e, index, "othersPayable")
                        }
                        className="w-24 text-xs text-center p-1 mx-auto"
                      />
                    </td>
                    <td>
                      <Textinput
                        type="number"
                        placeholder="O Rec"
                        value={item?.othersReceivable ?? 0}
                        onChange={(e) =>
                          handleChange(e, index, "othersReceivable")
                        }
                        className="w-24 text-xs text-center p-1 mx-auto"
                      />
                    </td>
                    <td>{item?.adjustedPayable ?? "—"}</td>
                  </tr>
                ))}
              {!footerRows.length && (
                <tr>
                  <td colSpan={columns.length} className="worker-payment-empty">
                    {isLoading
                      ? "Generating payment rows…"
                      : "Choose filters and generate payment rows."}
                  </td>
                </tr>
              )}
            </tbody>
            {!!footerRows.length && (
              <tfoot>
                <tr>
                  <td colSpan={2} className="text-right text-xs py-2">
                    Total
                  </td>
                  <td className="text-center text-xs py-2">{totalPresent}</td>
                  <td className="text-center text-xs py-2">{totalPayment}</td>
                  <td className="text-center text-xs py-2">{totalMeals}</td>
                  <td className="text-center text-xs py-2">—</td>
                  <td className="text-center text-xs py-2">
                    {totalNetPayable}
                  </td>
                  <td className="text-center text-xs py-2">—</td>
                  <td className="text-center text-xs py-2">—</td>
                  <td className="text-center text-xs py-2">
                    {totalAdjPayable}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      <div className="flex flex-col w-full my-4">
        {valMsgs?.map((msgObject, i) => (
          <GenerateWorkerPaymentValMsg msgObject={msgObject} key={i} />
        ))}
      </div>

      <div className="worker-payment-create-action">
        <Button
          text="Create"
          className="employee-button primary"
          onClick={() => handleCreate()}
          isLoading={crLoading}
          disabled={crLoading || footerRows.length === 0}
        />
      </div>
    </div>
  );
};

export default GenerateWorkerPayment;
