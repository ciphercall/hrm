// Employee rank অনুযায়ী medal color badge দেখাই.
export const RankBadge = ({ rank }) => {
  const numericRank = Number(rank || 0);

  let badgeClass = "bg-slate-500/10 text-slate-400 border-slate-500/30";

  // Gold
  if (numericRank === 1) {
    badgeClass = "bg-amber-500/15 text-amber-500 border-amber-500/30";
  }

  // Silver
  else if (numericRank === 2) {
    badgeClass = "bg-slate-400/15 text-slate-300 border-slate-400/30";
  }

  // Bronze
  else if (numericRank === 3) {
    badgeClass = "bg-orange-500/15 text-orange-500 border-orange-500/30";
  }

  return (
    <span
      className={`
        inline-flex
        items-center
        justify-center
        min-w-[40px]
        px-2
        py-1
        rounded-md
        border
        text-[11px]
        font-bold
        ${badgeClass}
      `}
    >
      {numericRank ? `#${numericRank}` : "-"}
    </span>
  );
};

export default RankBadge;
