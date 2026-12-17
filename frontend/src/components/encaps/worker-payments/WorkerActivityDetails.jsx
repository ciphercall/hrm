import KeyValuePair from "@/components/ui/KeyValuePair";
import dayjs from "dayjs";

const WorkerActivityDetails = ({ activity }) => {
  const worker = activity?.worker;
  const workerName =
    typeof worker === "string" || typeof worker === "number"
      ? worker
      : worker?.name || worker?.workerName || worker?.conWorkerId || "—";
  return (
    <div className="worker-activity-details">
      <KeyValuePair name="Worker" value={workerName} />
      <KeyValuePair name="Worker type" value={activity?.workerType || "—"} />
      <KeyValuePair name="Total Present" value={activity?.totalPresent} />
      <KeyValuePair name="Total Meals" value={activity?.totalMeals} />
      <KeyValuePair name="Meal Cost" value={activity?.mealCost} />
      <KeyValuePair
        name="Net Payment"
        value={activity?.netPayable ?? activity?.netReceivable}
      />

      <div className="worker-activity-detail-list">
        <h3>Attendance details</h3>
        <div className="worker-activity-detail-row is-heading">
          <div>Date</div>
          <div>Attendance</div>
        </div>
        {(activity?.attendance || []).map((att, index) => (
          <div className="worker-activity-detail-row" key={att.id ?? index}>
            <div>
              {att?.date && dayjs(att.date).isValid()
                ? dayjs(att.date).format("DD MMM YYYY")
                : "—"}
            </div>
            <div>{att?.attendanceType}</div>
          </div>
        ))}

        <h3>Meal details</h3>
        <div className="worker-activity-detail-row is-heading">
          <div>Date</div>
          <div>Meal Count</div>
        </div>
        {(activity?.meal || []).map((meal, index) => (
          <div className="worker-activity-detail-row" key={meal.id ?? index}>
            <div>
              {meal?.date && dayjs(meal.date).isValid()
                ? dayjs(meal.date).format("DD MMM YYYY")
                : "—"}
            </div>
            <div>{meal?.count}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkerActivityDetails;
