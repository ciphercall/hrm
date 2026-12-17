import { format } from "../mealCostFields";

// Meal cost report-এর table cells এবং sorting selectors এক জায়গায় রাখে।
export const mealCostColumns = [
  {
    name: "Sector",
    width: "17%",
    sortable: true,
    selector: (row) => row.sectorName,
  },
  {
    total: true,
    name: "Bazar cost / Average",
    width: "16%",
    sortable: true,
    selector: (row) => Number(row.bazarCostTotal) || 0,
    cell: (row) => (
      <div>
        <strong>{format(row, "bazarCostTotal")}</strong>
        <p>Average with cook {format(row, "avgCost")}</p>
      </div>
    ),
  },
  {
    total: {
      Meals: "employeeMealCount",
      Cook: "cookCount",
      Insider: "insiderCount",
      Outsider: "outsiderCount",
      Cost: "totalEMPMealCost",
    },
    name: "Employee meals",
    width: "24%",
    cell: (row) => (
      <div>
        <strong>
          {format(row, "employeeMealCount")} meals · Cook{" "}
          {format(row, "cookCount")}
        </strong>
        <p>
          Insider {format(row, "insiderCount")} · Outsider{" "}
          {format(row, "outsiderCount")}
        </p>
        <p>Cost {format(row, "totalEMPMealCost")}</p>
      </div>
    ),
  },
  {
    total: {
      Guests: "guestCount",
      Cost: "guestCost",
      Other: "othersCount",
      "Other cost": "othersCost",
    },
    name: "Guest / Other",
    width: "23%",
    cell: (row) => (
      <div>
        <p>
          Guest {format(row, "guestCount")} · Cost {format(row, "guestCost")}
        </p>
        <p>
          Other {format(row, "othersCount")} · Cost {format(row, "othersCost")}
        </p>
      </div>
    ),
  },
  {
    total: true,
    name: "Net meal cost",
    width: "20%",
    sortable: true,
    selector: (row) => Number(row.netMealCost) || 0,
    cell: (row) => <strong>{format(row, "netMealCost")}</strong>,
  },
];
