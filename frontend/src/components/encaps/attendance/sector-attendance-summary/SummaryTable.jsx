import Td from "@/components/ui/table/Td";
import Th from "@/components/ui/table/Th";
import React from "react";

const SummaryTable = ({ headers = [], employees = [] }) => {
  if (headers.length < 0) {
    return (
      <div>
        <h3 className="text-center">No data loaded</h3>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse">
        <thead>
          <tr>
            <Th className="py-2 text-base">SN</Th>
            <Th className="py-2 text-base">Employee</Th>
            {headers?.map((column, i) => (
              <Th className="py-2 text-base" key={i}>
                {column}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {employees?.map((emp, i) => (
            <tr key={i}>
              <Td className="">{i + 1}</Td>
              <Td className="py-2 text-base">
                {emp.empId}-{emp?.empName}
              </Td>

              {emp?.history?.map((his, j) => (
                <Td key={j} className="py-2 text-base">
                  {his}
                </Td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SummaryTable;
