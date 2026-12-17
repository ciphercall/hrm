// Assessment group-এর ছোট summary value দেখাই.
export const MiniStat = ({ label, value }) => {
  return (
    <div className="px-3 py-1.5 text-center border-r border-slate-700 last:border-r-0">
      <span className="text-[10px] text-slate-500 dark:text-slate-400 mr-2">
        {label}
      </span>

      <span className="text-xs font-semibold">{value}</span>
    </div>
  );
};

export default MiniStat;
