import { detailFields } from "../deviceFields";

// টেবিলের expand অংশে নির্বাচিত ডিভাইসের অতিরিক্ত তথ্য দেখায়।
export default function DeviceExpandedDetails({ data }) {
  return (
    <div className="device-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
