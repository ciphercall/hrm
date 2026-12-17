import dayjs from "dayjs";

// টেবিলের নিচে প্রতিটি দিনের মোট meal সংখ্যা সংক্ষেপে দেখাই।
export default function SectorMealDailyTotals({ headers, totals, month }) {
  return (
    <details className="meal-daily-totals">
      <summary>Daily totals for all filtered employees</summary>
      <div>
        {headers.map((day, index) => (
          <span key={day}>
            {String(day).padStart(2, "0")}{" "}
            {dayjs(month + "-" + String(day).padStart(2, "0")).format("ddd")}:{" "}
            <strong>{totals.history[index]}</strong>
          </span>
        ))}
      </div>
    </details>
  );
}
