// Table row expand করলে SMS gateway এবং message template-এর সম্পূর্ণ তথ্য দেখায়।
function ExpandedSMS({ data }) {
  const values = [
    ["API key", data.apiKey],
    ["Gateway URL", data.url],
    ["Language", data.language],
    ["Message type", data.type],
    ["Header text (English)", data.headerTxtEn],
    ["Header text (Bangla)", data.headerTxtBn],
    ["Footer text (English)", data.footerTxtEn],
    ["Footer text (Bangla)", data.footerTxtBn],
  ];
  return (
    <div className="sms-expanded">
      {values.map(([label, value]) => (
        <div key={label}>
          <strong>{label}</strong>
          <p>{value || "—"}</p>
        </div>
      ))}
    </div>
  );
}

export default ExpandedSMS;
