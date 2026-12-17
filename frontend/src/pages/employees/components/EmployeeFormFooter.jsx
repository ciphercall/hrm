import Icon from "@/components/ui/Icon";
import { employeeContent } from "../config/content";

/** ধাপের সংখ্যা এবং আগের/পরের ধাপের action দেখায়। */
export default function EmployeeFormFooter({ edit, saving }) {
  const { form } = employeeContent;

  return (
    <footer className="employee-form-footer">
      <div>
        <button type="submit" className="employee-button primary">
          {saving ? form.saving : edit ? form.update : form.create}
          <Icon icon="heroicons:check" />
        </button>
      </div>
    </footer>
  );
}
