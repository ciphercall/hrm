// Percentage অনুযায়ী bar এবং text color দেখাই.
export const PercentageIndicator = ({ value = 0 }) => {
  const percentage = Math.max(0, Math.min(100, Number(value || 0)));
  // Mark threshold অনুযায়ী progress bar color বেছে নিই.

  function getBarClass() {
    if (percentage >= 80) {
      return "bg-emerald-500";
    }

    if (percentage >= 60) {
      return "bg-blue-500";
    }

    if (percentage >= 40) {
      return "bg-amber-500";
    }

    return "bg-rose-500";
  }
  // একই threshold অনুযায়ী percentage text color বেছে নিই.

  function getTextClass() {
    if (percentage >= 80) {
      return "text-emerald-500";
    }

    if (percentage >= 60) {
      return "text-blue-500";
    }

    if (percentage >= 40) {
      return "text-amber-500";
    }

    return "text-rose-500";
  }

  return (
    <div className="min-w-[90px]">
      <div className="flex items-center justify-between mb-1">
        <span
          className={`text-[11px] font-bold tabular-nums ${getTextClass()}`}
        >
          {percentage.toFixed(2)}%
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getBarClass()}`}
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
};

export default PercentageIndicator;
