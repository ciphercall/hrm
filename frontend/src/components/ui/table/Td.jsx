import React from "react";

const Td = ({ children, className = "" }) => {
  return (
    <td
      className={`table-td border border-slate-400 dark:bg-slate-800 dark:border-slate-700 max-w-[60px] break-words p-2 text-center normal-case print:text-black-800 ${className}`}
    >
      {children}
    </td>
  );
};

export default Td;
