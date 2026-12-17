import Td from '@/components/ui/table/Td';
import Th from '@/components/ui/table/Th';
import React from 'react';

const MealCostSummaryTable = ({ headers = [], list = [], avgCost }) => {
  if (headers.length === 0) {
    return (
      <div>
        <h3 className='text-center'>No data loaded</h3>
      </div>
    );
  }

  // Calculate column sums, excluding the "O.S" column
  const columnSums = headers.map((header, columnIndex) => {
    if (header === 'O.S') {
      return ''; // Skip calculation for "O.S" and return an empty string or null
    }

    let sum = list.reduce((sum, item) => {
      const value = item.history[columnIndex];

      // Check if the value is a string before trying to use `replace`
      const numericValue =
        typeof value === 'string'
          ? parseFloat(value.replace(/[^\d.-]/g, ''))
          : Number(value) || 0;

      return sum + numericValue;
    }, 0);

    // Append "/-" to the sum for the "T.A" column
    if (header === 'T.A') {
      return Math.round(sum) + '/-';
    }
    return sum;
  });

  return (
    <div className='overflow-x-auto'>
      <div>
        Meal Cost : {avgCost} {/* Print the avgCost here */}
      </div>
      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            <Th className='py-2 text-base'>SN</Th>
            <Th className='py-2 text-sm'>Employee</Th>
            {headers.map((column, i) => (
              <Th className='py-2 text-sm' key={i}>
                {column}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((item, i) => (
            <tr key={i}>
              <Td>{i + 1}</Td>
              <Td className='py-2 text-xs'>
                {item.name}
                {item.outsider && (
                  <span className='text-red-500'> Outsider</span>
                )}
              </Td>
              {item.history.map((his, j) => (
                <Td key={j} className='py-2 text-sm'>
                  {his}
                </Td>
              ))}
            </tr>
          ))}
          <tr>
            <td colSpan={2} className='text-center'>
              Total
            </td>
            {columnSums.map((sum, i) => (
              <Td key={i} className='py-2 text-sm'>
                {sum}
              </Td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default MealCostSummaryTable;


// export default MealCostSummaryTable;
