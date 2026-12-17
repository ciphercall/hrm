// Assessment metadata-র label এবং value পাশাপাশি দেখাই.
export const InlineInfo = ({ label, value }) => {
  return (
    <div className="flex items-center gap-1 min-w-0">
      <span className="font-semibold whitespace-nowrap">{label}:</span>

      <span className="truncate">{value}</span>
    </div>
  );
};

export default InlineInfo;
