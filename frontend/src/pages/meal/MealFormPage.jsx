import ReactSelect from "react-select";
import dayjs from "dayjs";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import MealRowsWorkspace from "./components/MealRowsWorkspace";
import { Back } from "../bazar/BazarCommon";
import { useParams } from "react-router-dom";
import useMealForm from "./hooks/useMealForm";
import { rowTotal, keys, counts, blankOther } from "./mealFields";
import "./Meal.css";

export default function MealFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}

function Form({ id }) {
  const model = useMealForm(id);
  const {
    edit,
    sector,
    date,
    bypass,
    setBypass,
    groups,
    setGroups,
    selected,
    setSelected,
    tab,
    setTab,
    loaded,
    ready,
    loading,
    saving,
    error,
    setRetry,
    withKeys,
    invalidate,
    changeSector,
    saveDirect,
    addOutside,
    names,
    display,
    readOnly,
    columns,
    outside,
    options,
  } = model;
  const dateTooOld = Boolean(
    date && dayjs(date).isValid() && dayjs().diff(dayjs(date), "hour") > 72000
  );

  return (
    <div className="employee-form-page bazar-form meal-form meal-single-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit meal" : "Add meal"}</h1>
          <p>
            Choose a sector and date, then record employee, guest and other
            meals.
          </p>
        </div>
        <Back to="/meals" />
      </header>
      <div className="employee-form-layout">
        <section className="employee-form-content">
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {!ready && (
                <button
                  type="button"
                  onClick={() => setRetry((current) => current + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <Renderer
            permissions={[
              edit ? permissions.meal.update : permissions.meal.create,
            ]}
          >
            <fieldset disabled={saving || loading || !ready}>
              <div className="employee-form-fields meal-single-fields">
                <div className="employee-form-field">
                  <label htmlFor="meal-sector">Sector *</label>
                  <ReactSelect
                    inputId="meal-sector"
                    className="react-select"
                    classNamePrefix="select"
                    options={options}
                    value={
                      options.find(
                        (option) => String(option.value) === String(sector)
                      ) || null
                    }
                    onChange={changeSector}
                    isSearchable
                    isDisabled={edit || loading || saving}
                  />
                </div>
                <div className="employee-form-field">
                  <label htmlFor="meal-date">Date *</label>
                  <input
                    id="meal-date"
                    type="date"
                    value={date}
                    disabled={(!edit && !bypass) || loading || saving}
                    onChange={(event) => {
                      model.setDate(event.target.value);
                      if (!edit) invalidate();
                    }}
                  />
                </div>
              </div>
              {!edit && (
                <div className="meal-date-validation">
                  <span className="meal-date-validation-info">
                    Meal records must be entered within 48 hours.
                  </span>
                  {dateTooOld && !bypass && (
                    <span className="meal-date-validation-warning" role="alert">
                      This date is more than 48 hours old and may be blocked by
                      date validation.
                    </span>
                  )}
                  <Renderer permissions={[permissions.mealDateOverride]}>
                    <label className="meal-bypass-date">
                      <input
                        type="checkbox"
                        checked={bypass}
                        onChange={(event) => {
                          setBypass(event.target.checked);
                          invalidate();
                        }}
                      />{" "}
                      Bypass date validation
                    </label>
                  </Renderer>
                </div>
              )}
              {loading && <p role="status">Loading meal information…</p>}
              {loaded && (
                <>
                  <p className="meal-form-context">
                    <strong>
                      {
                        options.find(
                          (option) => String(option.value) === String(sector)
                        )?.label
                      }
                    </strong>
                    {" · "}
                    {date}
                    {" · Total meals "}
                    {groups.flat().reduce((sum, row) => sum + rowTotal(row), 0)}
                  </p>
                  <MealRowsWorkspace
                    names={names}
                    groups={groups}
                    setGroups={setGroups}
                    tab={tab}
                    setTab={setTab}
                    readOnly={readOnly}
                    keys={keys}
                    display={display}
                    columns={columns}
                    counts={counts}
                    rowTotal={rowTotal}
                    outside={outside}
                    selected={selected}
                    setSelected={setSelected}
                    addOutside={addOutside}
                    saving={saving}
                    withKeys={withKeys}
                    blankOther={blankOther}
                  />
                </>
              )}
              <footer className="employee-form-footer">
                <button
                  type="button"
                  className="employee-button primary"
                  disabled={saving || loading || !ready}
                  onClick={saveDirect}
                >
                  {saving
                    ? "Saving…"
                    : loaded
                      ? edit
                        ? "Update meal"
                        : "Create meal"
                      : "Load meal records"}
                </button>
              </footer>
            </fieldset>
          </Renderer>
        </section>
      </div>
    </div>
  );
}
