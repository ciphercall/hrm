import Td from "@/components/ui/table/Td";
import Th from "@/components/ui/table/Th";
import React from "react";

const SummaryTable = ({ headers = [], list = [] }) => {
  if (headers.length < 0) {
    return (
      <div>
        <h3 className="text-center">No data loaded</h3>
      </div>
    );
  }

  // Calculate column sums
  const columnSums = headers.map((_, columnIndex) => {
    return list.reduce((sum, item) => {
      const value = item.history[columnIndex];
      return sum + (Number(value) || 0);
    }, 0);
  });

  return (
    <div className="overflow-x-auto">
      <table className="mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse">
        <thead>
          <tr>
            <Th className="py-2 text-base">SN</Th>
            <Th className="py-2 text-sm">Employee</Th>
            {headers.map((column, i) => (
              <Th className="py-2 text-sm" key={i}>
                {column}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody className="">
          {list.map((item, i) => (
            <tr key={i}>
              <Td className="">{i + 1}</Td>
              <Td className={"py-2 text-xs"}>
                {item.name}
                {item.outsider ? (
                  <span className="text-red-500"> Outsider</span>
                ) : null}
              </Td>

              {item.history.map((his, j) => (
                <Td key={j} className="py-2 text-sm">
                  {his}
                </Td>
              ))}
            </tr>
          ))}
          <tr>
            <td colSpan={2} className="text-center">
              Total
            </td>
            {columnSums.map((sum, i) => (
              <Td key={i} className="py-2 text-sm">
                {sum}
              </Td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default SummaryTable;
