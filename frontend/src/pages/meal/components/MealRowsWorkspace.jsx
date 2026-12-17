import ReactSelect from "react-select";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";

// Employee, guest ও other meal tab-এর quantity editor এবং table দেখায়।
const MealRowsWorkspace = ({
  names,
  groups,
  setGroups,
  tab,
  setTab,
  readOnly,
  keys,
  display,
  columns,
  counts,
  rowTotal,
  outside,
  selected,
  setSelected,
  addOutside,
  saving,
  withKeys,
  blankOther,
}) => (
  <>
    <div className="meal-tabs" role="tablist">
      {names.map((name, i) => (
        <button
          type="button"
          key={name}
          role="tab"
          aria-selected={tab === i}
          onClick={() => setTab(i)}
        >
          {name} ({groups[i].length})
        </button>
      ))}
    </div>
    {!readOnly && (
      <>
        <div className="meal-bulk" key={tab}>
          {keys.map((key) => (
            <label key={key}>
              {key}
              <input
                placeholder={getInputPlaceholder({
                  label: "Set all " + key,
                  type: "number",
                })}
                className="meal-input"
                aria-label={"Set all " + key}
                type="number"
                min="0"
                step="1"
                onChange={(e) => {
                  const v = e.target.value;
                  if (
                    v !== "" &&
                    Number.isSafeInteger(Number(v)) &&
                    Number(v) >= 0
                  )
                    setGroups((old) =>
                      old.map((rows, i) =>
                        i === tab ? rows.map((r) => ({ ...r, [key]: v })) : rows
                      )
                    );
                }}
              />
            </label>
          ))}
        </div>
        {tab === 0 && (
          <div className="meal-outsider">
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={outside}
              value={selected}
              onChange={setSelected}
              placeholder="Search outside employee"
              isSearchable
              isDisabled={saving}
            />
            <button
              type="button"
              className="employee-button"
              disabled={!selected}
              onClick={addOutside}
            >
              Add employee
            </button>
          </div>
        )}
        {tab === 2 && (
          <button
            type="button"
            className="employee-button"
            onClick={() =>
              setGroups((old) =>
                old.map((rows, i) =>
                  i === 2 ? [...rows, ...withKeys([blankOther()])] : rows
                )
              )
            }
          >
            + Add other meal
          </button>
        )}
      </>
    )}
    <GlobalTable
      key={tab + "-" + (readOnly ? "readonly" : "editable")}
      title={names[tab]}
      data={display.map((r) => ({ ...r, id: r._key }))}
      columns={columns}
      summary={
        <>
          {keys.map((key, i) => (
            <span key={key}>
              <strong>{counts(display)[i]}</strong> {key}{" "}
            </span>
          ))}
          <span>
            <strong>{display.reduce((sum, r) => sum + rowTotal(r), 0)}</strong>{" "}
            Total
          </span>
        </>
      }
    />
  </>
);

export default MealRowsWorkspace;
