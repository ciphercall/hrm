import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { changes } from "../individualMealFields";

// অনুমতিপ্রাপ্ত ব্যবহারকারীকে পরিবর্তিত meal save করার action দিই।
export default function IndividualMealSaveAction({ model }) {
  return (
    <Renderer permissions={[permissions.meal.individualUpdate]}>
      <footer className="individual-meal-footer">
        <p>Only changed records will be saved for the employee shown above.</p>
        <button
          type="button"
          className="employee-button primary"
          disabled={
            model.saving ||
            model.loading ||
            !model.ready ||
            !changes(model.rows).length
          }
          onClick={model.save}
        >
          {model.saving ? "Please wait…" : "Update meals"}
        </button>
      </footer>
    </Renderer>
  );
}
