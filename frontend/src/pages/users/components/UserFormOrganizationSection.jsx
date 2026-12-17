import Icon from "@/components/ui/Icon";
import UserFormSelectField from "./UserFormSelectField";

// কর্মী, sector ও zone assignment-এর select-গুলো দেখায়।
export default function UserFormOrganizationSection({
  choices,
  selected,
  onSelectionChange,
  loading,
}) {
  return (
    <section className="user-form-card">
      <div className="user-form-card-heading">
        <span className="user-form-icon">
          <Icon icon="heroicons:building-office-2" />
        </span>
        <div>
          <h2>Organization access</h2>
          <p>Connect this account to employees, sectors and zones.</p>
        </div>
      </div>
      <div className="user-form-grid user-form-grid-two">
        <UserFormSelectField
          label="Employee"
          value={selected.employee}
          options={choices.employees}
          onChange={(value) => onSelectionChange("employee", value)}
          placeholder="Search employees"
          disabled={loading}
        />
        <UserFormSelectField
          label="Sectors"
          value={selected.sectors}
          options={choices.sectors}
          onChange={(value) => onSelectionChange("sectors", value)}
          multiple
          placeholder="Search and select sectors"
          disabled={loading}
        />
        <UserFormSelectField
          label="Zones"
          value={selected.zones}
          options={choices.zones}
          onChange={(value) => onSelectionChange("zones", value)}
          multiple
          placeholder="Search and select zones"
          disabled={loading}
        />
      </div>
    </section>
  );
}
