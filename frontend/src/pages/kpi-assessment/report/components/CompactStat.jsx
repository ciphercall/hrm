// Overall report-এর একটি সংখ্যা ও label card-এ দেখাই.
export const CompactStat = ({ label, value }) => {
  return (
    <div className="px-3 py-2 text-center border-r border-b xl:border-b-0 border-slate-600 last:border-r-0">
      <div className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </div>

      <div className="text-sm font-bold leading-tight mt-0.5">{value}</div>
    </div>
  );
};

export default CompactStat;
