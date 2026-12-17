import { useEffect, useState } from 'react';
import Td from '@/components/ui/table/Td';
import Th from '@/components/ui/table/Th';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import dayjs from 'dayjs';
import Button from '@/components/ui/Button';
import { Link } from 'react-router-dom';

// Services
import EmployeeService from '@/services/EmployeeService';
import MealService from '@/services/MealService';

// Redux
import { handleSidebarCollapsed } from '@/store/layout';
import { useDispatch } from 'react-redux';

const EmployeeMealTrack = () => {
  const [headers, setHeaders] = useState(['Dates']);
  const [list, setList] = useState([]);

  // Supp
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [dateRange, setDateRange] = useState([
    dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
    dayjs().format('YYYY-MM-DD'),
  ]);

  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  async function getSupp() {
    try {
      const empData = await new EmployeeService().getEmpFoundList();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      setEmployees(emps);
    } catch (err) {
      console.log(err);
    }
  }

  async function getData(s, e, empId) {
    setLoading(true);
    try {
      s = dayjs(s).format('YYYY-MM-DD');
      e = dayjs(e).format('YYYY-MM-DD');

      const data = await new MealService().getEmployeeMealTrack(s, e, empId);
      const tempHeaders = data?.map((item) => item?.date);
      setList(data);
      setHeaders([...tempHeaders]);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getSupp();
    // getData('2024-04-01', '2024-04-21', 19);

    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div>
      <h4>Employee Meal Track</h4>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <h4 className='col-span-2'>Select Employee</h4>

        <div className='mt-2'>
          <label className='form-label'>Select Employee</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={employees}
            value={selectedEmployee}
            onChange={setSelectedEmployee}
          />
        </div>

        <div className='my-2'>
          <label className='form-label' for='range-picker'>
            Range
          </label>
          <Flatpickr
            value={dateRange}
            id='range-picker'
            placeholder={`${dayjs()
              .subtract(1, 'month')
              .format('YYYY-MM-DD')} to ${dayjs().format('YYYY-MM-DD')}`}
            className='form-control py-2'
            onChange={(date) => setDateRange(date)}
            options={{
              mode: 'range',
              defaultDate: [
                dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
                dayjs().format('YYYY-MM-DD'),
              ],
            }}
          />
        </div>

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            disabled={!selectedEmployee}
            isLoading={loading}
            onClick={() =>
              getData(dateRange[0], dateRange[1], selectedEmployee?.value)
            }
          >
            Load
          </Button>
        </div>
      </div>
      {list?.length > 0 ? (
        <div className='overflow-x-auto'>
          <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
            <thead>
              <tr>
                <Th className='py-2 text-sm'>Date</Th>
                {headers?.map((column, i) => (
                  <Th className='py-2 text-sm' key={i}>
                    {dayjs(column).format('DD/MM/YY')}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody className='bg-white'>
              <tr>
                <Td className={'py-2 text-xs'}>Sector and Count</Td>
                {list?.map((item, i) => (
                  <Td key={i} className='py-2 text-sm'>
                    {item?.counts?.map((count, j) => (
                      <div>{count}</div>
                    ))}
                  </Td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}
      <div className='flex justify-end my-2 gap-4'>
        <Link
          to={`/_print/emp-meal-track-print?employeeId=${
            selectedEmployee?.value
          }&startDate=${dayjs(dateRange?.[0]).format(
            'YYYY-MM-DD'
          )}&endDate=${dayjs(dateRange?.[1]).format('YYYY-MM-DD')}`}
        >
          <Button
            text={'Print Employee Meal Track'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
    </div>
  );
};

export default EmployeeMealTrack;
