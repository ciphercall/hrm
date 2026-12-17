import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import { units, lineTotal, money, value } from "../bazarFields";

// Bazar-এর item row-গুলো edit অথবা review mode-এ দেখায়।
const BazarItemsTable = ({
  step,
  rows,
  items,
  select,
  optionsFor,
  updateRow,
  setRows,
}) => (
  <div className="overflow-x-auto">
    <table className="bazar-form-table">
      <thead>
        <tr>
          {[
            "Item",
            "Quantity",
            "Unit",
            "Unit price",
            "Amount",
            "Note",
            ...(step === 1 ? [""] : []),
          ].map((label, i) => (
            <th key={i}>{label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r._key}>
            <td>
              {step === 1
                ? select(
                    optionsFor(items, r.itemId, r.itemName),
                    r.itemId,
                    (v) =>
                      updateRow(r._key, {
                        itemId: v,
                        unit:
                          items.find((i) => String(i.value) === String(v))
                            ?.unit || r.unit,
                      }),
                    `item-${r._key}`
                  )
                : value(
                    items.find((i) => String(i.value) === String(r.itemId))
                      ?.label ||
                      r.itemName ||
                      r.itemId
                  )}
            </td>
            <td>
              {step === 1 ? (
                <input
                  placeholder={getInputPlaceholder({
                    label: "Quantity",
                    type: "number",
                  })}
                  aria-label="Quantity"
                  type="number"
                  min="0"
                  step="any"
                  value={r.bQty}
                  onChange={(e) => updateRow(r._key, { bQty: e.target.value })}
                />
              ) : (
                value(r.bQty)
              )}
            </td>
            <td>
              {step === 1
                ? select(
                    optionsFor(units, r.unit),
                    r.unit,
                    (v) => updateRow(r._key, { unit: v }),
                    `unit-${r._key}`
                  )
                : value(r.unit)}
            </td>
            <td>
              {step === 1 ? (
                <input
                  placeholder={getInputPlaceholder({
                    label: "Unit price",
                    type: "number",
                  })}
                  aria-label="Unit price"
                  type="number"
                  min="0"
                  step="any"
                  value={r.unitPrice}
                  onChange={(e) =>
                    updateRow(r._key, { unitPrice: e.target.value })
                  }
                />
              ) : (
                money(r.unitPrice)
              )}
            </td>
            <td>{money(lineTotal(r))}</td>
            <td>
              {step === 1 ? (
                <input
                  placeholder={getInputPlaceholder({
                    label: "Item note",
                  })}
                  aria-label="Item note"
                  value={r.note || ""}
                  onChange={(e) => updateRow(r._key, { note: e.target.value })}
                />
              ) : (
                value(r.note)
              )}
            </td>
            {step === 1 && (
              <td>
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() =>
                    setRows((old) => old.filter((item) => item._key !== r._key))
                  }
                >
                  ×
                </button>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default BazarItemsTable;
