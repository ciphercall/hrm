// নির্বাচিত assessment group-এর question summary modal-এ দেখাই.
import InlineInfo from "./InlineInfo";
import PercentageIndicator from "./PercentageIndicator";

const QuestionDetailsModal = ({ open, group, onClose }) => {
  if (!open || !group) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-slate-800 rounded-lg shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ==================================================== */}
        {/* MODAL HEADER */}
        {/* ==================================================== */}

        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h5 className="text-base font-semibold">Question Details</h5>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {group?.assessment?.name || "Assessment"}
              {" • "}
              {group?.summary?.questionCount || 0} Questions
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-md text-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            ×
          </button>
        </div>

        {/* ==================================================== */}
        {/* ASSESSMENT INFORMATION */}
        {/* ==================================================== */}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 px-4 py-3 bg-slate-50 dark:bg-slate-900/30 text-xs border-b border-slate-200 dark:border-slate-700">
          <InlineInfo
            label="Department"
            value={group?.department?.name || "-"}
          />

          <InlineInfo
            label="Assessment For"
            value={group?.assessment?.assessmentFor || "-"}
          />

          <InlineInfo
            label="Total Mark"
            value={group?.assessment?.totalMark || 0}
          />

          <InlineInfo
            label="Questions"
            value={group?.summary?.questionCount || 0}
          />
        </div>

        {/* ==================================================== */}
        {/* QUESTION TABLE */}
        {/* ==================================================== */}

        <div className="max-h-[60vh] overflow-auto">
          <table className="table-auto w-full text-[12px]">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-700 z-10">
              <tr>
                <th className="px-3 py-2 text-center w-[70px]">No.</th>

                <th className="px-3 py-2 text-left">Question</th>

                <th className="px-3 py-2 text-center w-[100px]">Full Mark</th>

                <th className="px-3 py-2 text-center w-[100px]">Avg. Mark</th>

                <th className="px-3 py-2 text-center w-[140px]">Performance</th>
              </tr>
            </thead>

            <tbody>
              {group?.questionSummary?.map((item, index) => (
                <tr
                  key={item?.key || index}
                  className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                >
                  {/* Question No */}
                  <td className="border px-3 py-2 text-center font-bold">
                    {item?.key}
                  </td>

                  {/* Question */}
                  <td className="border px-3 py-2">
                    <div className="font-medium text-slate-800 dark:text-slate-100">
                      {item?.question}
                    </div>
                  </td>

                  {/* Full Mark */}
                  <td className="border px-3 py-2 text-center tabular-nums">
                    {item?.fullMark}
                  </td>

                  {/* Average Mark */}
                  <td className="border px-3 py-2 text-center tabular-nums">
                    {item?.averageMark}
                  </td>

                  {/* Average Percentage */}
                  <td className="border px-3 py-2">
                    <PercentageIndicator value={item?.averagePercentage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ==================================================== */}
        {/* MODAL FOOTER */}
        {/* ==================================================== */}

        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Question performance based on employee average marks
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionDetailsModal;
