import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import { useParams } from "react-router-dom";
import useBazarForm from "./hooks/useBazarForm";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BazarItemsTable from "./components/BazarItemsTable";
import AddNewBazarItemOption from "@/components/encaps/bazaritems/AddNewBazarItemOption";
import { Wizard, Footer } from "./BazarCommon";
import { blankItem, subtotal, total, money } from "./bazarFields";
import "./Bazar.css";
export default function BazarFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  // Bazar data ও save flow hook-এ থাকে, component-এ শুধু wizard ও controls থাকে।
  const model = useBazarForm(id);
  const {
    edit,
    navigate,
    sequence,
    form,
    setForm,
    rows,
    setRows,
    sectors,
    items,
    loading,
    loaded,
    balance,
    balanceError,
    error,
    setError,
    saving,
    retry,
    setRetry,
    balanceRetry,
    setBalanceRetry,
    loadItems,
    update,
    updateRow,
    optionsFor,
    select,
    next,
  } = model;
  const itemTable = (
    <BazarItemsTable
      step={1}
      rows={rows}
      items={items}
      select={select}
      optionsFor={optionsFor}
      updateRow={updateRow}
      setRows={setRows}
    />
  );
  return (
    <div className="bazar-form">
      <Wizard
        title={edit ? "EDIT BAZAR" : "ADD BAZAR"}
        back="/bazar"
        steps={["Sector & date", "Items & amounts", "Review & save"]}
        step={0}
      >
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading bazar form…</p>
        ) : (
          <Renderer
            permissions={[
              edit ? permissions.bazar.update : permissions.bazar.create,
            ]}
          >
            <fieldset disabled={saving || !loaded}>
              <>
                <div className="employee-form-fields">
                  <div className="employee-form-field">
                    <label>Sector *</label>
                    {select(
                      optionsFor(sectors, form.sectorId),
                      form.sectorId,
                      (v) => update("sectorId", v),
                      "bazar-sector"
                    )}
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="bazar-date">Bazar date *</label>
                    <input
                      id="bazar-date"
                      type="date"
                      value={form.bDate}
                      onChange={(e) => update("bDate", e.target.value)}
                    />
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="bazar-note">Note</label>
                    <textarea
                      placeholder={getInputPlaceholder({
                        label: "Note",
                        id: "bazar-note",
                        type: "textarea",
                      })}
                      id="bazar-note"
                      rows={2}
                      value={form.note}
                      onChange={(e) => update("note", e.target.value)}
                    />
                  </div>
                </div>
                <div className="employee-heading-actions">
                  <button
                    type="button"
                    className="employee-button"
                    onClick={() =>
                      setRows((old) => [
                        ...old,
                        { ...blankItem(), _key: sequence.current++ },
                      ])
                    }
                  >
                    + Add row
                  </button>
                  <Renderer permissions={[permissions.bazarItem.create]}>
                    <AddNewBazarItemOption onSuccess={loadItems} />
                  </Renderer>
                </div>
                {itemTable}
                <div className="employee-form-fields">
                  {["discount", "othersAmount"].map((key) => (
                    <div className="employee-form-field" key={key}>
                      <label htmlFor={key}>
                        {key === "discount" ? "Discount" : "Other amount"}
                      </label>
                      <input
                        id={key}
                        type="number"
                        min="0"
                        step="any"
                        value={form[key]}
                        onChange={(e) => update(key, e.target.value)}
                      />
                    </div>
                  ))}
                  <div className="bazar-form-totals">
                    <div className="bazar-form-total-row">
                      <strong>Subtotal</strong>
                      <p>{money(subtotal(rows))}</p>
                    </div>
                    <div className="bazar-form-total-row bazar-form-total-grand">
                      <strong>Total amount</strong>
                      <p>{money(total(form, rows))}</p>
                    </div>
                  </div>
                </div>
              </>
              {form.sectorId && (
                <p>
                  Available sector balance:{" "}
                  <strong>
                    {balance === null ? "Loading…" : money(balance)}
                  </strong>
                </p>
              )}
              {balanceError && (
                <div role="alert">
                  {balanceError}
                  <button
                    type="button"
                    onClick={() => setBalanceRetry((n) => n + 1)}
                  >
                    Retry balance
                  </button>
                </div>
              )}
              <Footer
                busy={saving || !loaded}
                lastLabel={edit ? "Update bazar" : "Create bazar"}
                onNext={next}
              />
            </fieldset>
          </Renderer>
        )}
      </Wizard>
    </div>
  );
}
