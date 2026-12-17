import { detailFields } from "../androidFaceFields";

// expandable registry row-তে Android registration-এর অতিরিক্ত তথ্য দেখায়।
export default function AndroidFaceExpanded({ data }) {
  return (
    <div className="android-face-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
