import { detailFields } from "../facilityFields";

/** Expand করা row-তে facility-এর অতিরিক্ত তথ্য দেখায়। */
export default function EmployeeFacilityExpandedDetails({ data }) {
  return (
    <div className="facility-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
