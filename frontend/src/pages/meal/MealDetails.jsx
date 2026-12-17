import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import usePrintView from "@/hooks/usePrintView";
import MealService from "@/services/MealService";
import { Back, Section } from "../bazar/BazarCommon";
import {
  value,
  numeric,
  person,
  sectorName,
  dateLabel,
} from "../bazar/bazarFields";
import { empTotal, guestTotal, total, rowTotal, editable } from "./mealFields";
import "./Meal.css";
export default function MealDetails() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [tab, setTab] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: "Meal details",
    printStyles:
      "@page{size:A4 landscape;margin:8mm}.employee-detail-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.employee-detail-section,.employee-profile{background:white!important;color:black!important;padding:10px;border:1px solid #bbb;break-inside:avoid}.employee-detail-section dt{color:#555}.employee-detail-section dd{color:black;font-size:10px}.meal-native-print{display:block!important;margin-top:14px}.meal-native-print table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:10px;color:black;margin:8px 0}.meal-native-print th,.meal-native-print td{border:1px solid #777;padding:6px;overflow-wrap:anywhere}.meal-native-print thead{display:table-header-group}.meal-native-print tr{break-inside:avoid}.meal-native-print h2{font-size:13px}",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new MealService()
      .getOne(id)
      .then((r) => {
        if (!r?.id) throw Error();
        if (active) setRow(r);
      })
      .catch(() => {
        if (active) setError("Unable to load meal details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  const sections = [
    [
      "Employee meals",
      [
        ["Breakfast", numeric(row?.bTotal)],
        ["Lunch", numeric(row?.lTotal)],
        ["Dinner", numeric(row?.dTotal)],
        ["Total", empTotal(row || {})],
      ],
    ],
    [
      "Guest & other meals",
      [
        ["Guest breakfast", numeric(row?.guestBTotal)],
        ["Guest lunch", numeric(row?.guestLTotal)],
        ["Guest dinner", numeric(row?.guestDTotal)],
        ["Guest total", guestTotal(row || {})],
        ["Other meals", numeric(row?.otherMealsCount)],
        ["All meals", total(row || {})],
      ],
    ],
    [
      "Schedule",
      [
        ["Sector", sectorName(row || {})],
        ["Date", dateLabel(row?.mDate)],
        ["Meal ID", row?.mealId || id],
      ],
    ],
    [
      "Approval & notes",
      [
        ["Status", row?.status],
        ["Created by", person(row?.crBy)],
        ["Approved by", person(row?.appBy)],
        ["Note", row?.note],
      ],
    ],
  ];
  const names = ["Employee Meals", "Guest Meals", "Other Meals"],
    lists = [
      row?.mealDetails || [],
      row?.guestMealDetails || [],
      row?.otherMealsDetails || [],
    ];
  const columnsFor = (group) => [
    [
      group === 0 ? "Employee" : group === 1 ? "Guest" : "Name",
      (r) =>
        group === 0
          ? `${value(r.empName)} · ${value(r.empId)}`
          : group === 1
            ? `${value(r.guestName)} · ${value(r.guestId)}`
            : value(r.name),
    ],
    ...(group === 1
      ? [["Type", (r) => value(r.guestType)]]
      : group === 2
        ? [["Phone", (r) => value(r.phone)]]
        : []),
    ["Breakfast", (r) => numeric(r.breakfast)],
    ["Lunch", (r) => numeric(r.lunch)],
    ["Dinner", (r) => numeric(r.dinner)],
    ["Total", rowTotal],
    ["Note", (r) => value(r.note)],
  ];
  return (
    <div className="employee-details-page bazar-workspace meal-page">
      <header className="employee-page-heading">
        <div>
          <h1>MEAL DETAILS</h1>
          <p>Employee, guest and other meal quantities.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/meals" />
          <Renderer permissions={[permissions.meal.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
              disabled={loading || !row || !!error}
            >
              Print
            </button>
          </Renderer>
          {editable(row?.mDate) && (
            <Renderer permissions={[permissions.meal.update]}>
              <Link
                className="employee-button primary"
                to={"/update-meal/" + id}
              >
                Edit
              </Link>
            </Renderer>
          )}
        </div>
      </header>
      {loading ? (
        <p role="status">Loading details…</p>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </div>
      ) : (
        <div ref={printRef}>
          <section className="employee-profile">
            <div>
              <h2>{sectorName(row)}</h2>
              <p>
                {value(row.mealId || id)} · {dateLabel(row.mDate)}
              </p>
            </div>
            <span>{value(row.status)}</span>
          </section>
          <div className="employee-detail-grid">
            {sections.map(([title, fields]) => (
              <Section key={title} title={title} fields={fields} />
            ))}
          </div>
          <div data-print-hidden>
            <div className="meal-tabs" role="tablist">
              {names.map((name, i) => (
                <button
                  type="button"
                  key={name}
                  role="tab"
                  aria-selected={tab === i}
                  onClick={() => setTab(i)}
                >
                  {name} ({lists[i].length})
                </button>
              ))}
            </div>
            <GlobalTable
              key={tab}
              title={names[tab]}
              data={lists[tab].map((r, i) => ({ ...r, id: r.id ?? i }))}
              columns={columnsFor(tab).map(([name, selector]) => ({
                name,
                selector,
              }))}
              summary={
                <span>
                  <strong>
                    {lists[tab].reduce((sum, r) => sum + rowTotal(r), 0)}
                  </strong>{" "}
                  Meals
                </span>
              }
            />
          </div>
          <div className="meal-native-print">
            {lists.map((list, group) => (
              <section key={group}>
                <h2>{names[group]}</h2>
                <table>
                  <thead>
                    <tr>
                      {columnsFor(group).map(([label]) => (
                        <th key={label}>{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {list.length ? (
                      list.map((r, i) => (
                        <tr key={i}>
                          {columnsFor(group).map(([label, format]) => (
                            <td key={label}>{format(r)}</td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={columnsFor(group).length}>
                          No meals recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        </div>
      )}
      {printFrame}
    </div>
  );
}
