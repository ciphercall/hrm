import Icon from "@/components/ui/Icon";
import { employeeFacilityContent } from "../config/content";

/** ধাপের অবস্থান এবং Previous/Continue/Save control দেখায়। */
export default function EmployeeFacilityFormFooter({
  step,
  stepCount,
  edit,
  saving,
  submitDisabled,
  onPrevious,
}) {
  const content = employeeFacilityContent.form;

  return (
    <footer className="employee-form-footer">
      <span>
        {step + 1} / {stepCount}
      </span>
      <div>
        {step > 0 && (
          <button
            type="button"
            className="employee-button"
            onClick={onPrevious}
          >
            {content.previous}
          </button>
        )}
        <button
          type="submit"
          className="employee-button primary"
          disabled={submitDisabled}
        >
          {saving
            ? content.saving
            : step < stepCount - 1
              ? content.continue
              : edit
                ? content.update
                : content.create}
          <Icon icon="heroicons:arrow-right" />
        </button>
      </div>
    </footer>
  );
}
