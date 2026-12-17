import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import Flatpickr from 'react-flatpickr';
import ReactSelect from 'react-select';
import Button from '@/components/ui/Button';
import Textinput from '@/components/ui/Textinput';
import { toast } from 'react-toastify';
import Th from '@/components/ui/table/Th';
import Td from '@/components/ui/table/Td';

// Services
import SectorService from '@/services/SectorService';
import EmployeeFacilityService from '@/services/EmployeeFacilityService';
import Renderer from '@/components/ui/authorization/Renderer';
import permissions from '@/constant/permissions';
import MealService from '@/services/MealService';

// Redux
import { handleSidebarCollapsed } from '@/store/layout';
import { useDispatch } from 'react-redux';

const columns = ['Date', 'Breakfast', 'Lunch', 'Dinner'];

const IndividualMealUpdate = () => {
  const [trackList, setTrackList] = useState([]);

  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [employee, setEmployee] = useState(null);
  const [sector, setSector] = useState(null);
  const [dateRange, setDateRange] = useState([
    dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
    dayjs().format('YYYY-MM-DD'),
  ]);

  const [loading, setLoading] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);

  const dispatch = useDispatch();

  const handleUpdate = (idx, fieldName, newVal) => {
    return trackList?.map((item, i) => {
      if (idx === i)
        return {
          ...item,
          [fieldName]: newVal,
        };
      return { ...item };
    });
  };

  const handleTrackListChange = (idx, fieldName, e) => {
    const updatedList = handleUpdate(idx, fieldName, e.target.value);
    setTrackList(updatedList);
  };

  async function init() {
    try {
      const secData = await new SectorService().getSecList();
      const empData = await new EmployeeFacilityService().getLeaveEmpList();

      const secList = secData?.map((sec) => ({
        value: sec?.id,
        label: sec?.name,
      }));
      const empList = empData?.map((emp) => ({
        value: emp?.employeeId,
        label: `${emp?.empId}-${emp?.employeeName}`,
      }));

      setSectors(secList);
      setEmployees(empList);
    } catch (err) {
      console.log(err);
    }
  }

  async function updateMeal() {
    setUpdateLoading(true);
    try {
      const payload = {
        employeeId: employee?.value,
        payload: trackList?.map((item) => ({
          mealId: item?.mealId,
          breakfast: item?.newBreakfast,
          lunch: item?.newLunch,
          dinner: item?.newDinner,
        })),
      };

      const msg = await new MealService().updateIndividual(payload);

      toast.success('Updated successfully!');
      await getData(
        sector?.value,
        employee?.value,
        dayjs(dateRange?.[0]).format('YYYY-MM-DD'),
        dayjs(dateRange?.[1]).format('YYYY-MM-DD')
      );
    } catch (err) {
      toast.error('Error updating!');
    }
    setUpdateLoading(false);
  }

  async function getData(sectorId, employeeId, from, to) {
    setLoading(true);
    try {
      const dataList = await new MealService().trackBeforeUpdate(
        dayjs(from).format('YYYY-MM-DD'),
        dayjs(to).format('YYYY-MM-DD'),
        sectorId,
        employeeId
      );
      const dataList2 = dataList.map((item) => ({
        ...item,
        newBreakfast: item?.breakfast,
        newLunch: item?.lunch,
        newDinner: item?.dinner,
      }));

      setTrackList(dataList2);
    } catch (err) {
      toast.error('Error getting data Can Not Update!');
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    init();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div>
      <h3>Update Employee Meal</h3>

      {/* Select employee, select sector, select date range, get data by clicking button */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div>
          <label>Select Sector</label>
          <ReactSelect
            className='react-select my-2'
            classNamePrefix='select'
            value={sector}
            options={sectors}
            onChange={setSector}
          />
        </div>
        <div>
          <label>Select Employee</label>
          <ReactSelect
            className='react-select my-2'
            classNamePrefix='select'
            value={employee}
            options={employees}
            onChange={setEmployee}
          />
        </div>
        <div>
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
              defaultDate: [dayjs().subtract(1, 'month'), dayjs()],
            }}
          />
        </div>

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={loading}
            disabled={!sector || !employee}
            onClick={() =>
              getData(
                sector?.value,
                employee?.value,
                dateRange?.[0],
                dateRange?.[1]
              )
            }
          >
            Load Data
          </Button>
        </div>
      </div>
      <table className='w-full'>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <Th key={i}>{col}</Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trackList.map((item, i) => (
            <tr key={i}>
              <Td>{dayjs(item.date).format('MMMM D, YYYY')}</Td>
              <Td>
                <div className='flex gap-4'>
                  <Textinput
                    type={'number'}
                    value={item?.breakfast}
                    register={() => {}}
                    onChange={(e) => {}}
                    readonly
                  />
                  <Textinput
                    type={'number'}
                    value={item?.newBreakfast}
                    register={() => {}}
                    onChange={(e) =>
                      handleTrackListChange(i, 'newBreakfast', e)
                    }
                  />
                </div>
              </Td>

              <Td>
                <div className='flex gap-4'>
                  <Textinput
                    type={'number'}
                    value={item?.lunch}
                    register={() => {}}
                    onChange={(e) => {}}
                    readonly
                  />

                  <Textinput
                    type={'number'}
                    value={item?.newLunch}
                    register={() => {}}
                    onChange={(e) => handleTrackListChange(i, 'newLunch', e)}
                  />
                </div>
              </Td>

              <Td>
                <div className='flex gap-4'>
                  <Textinput
                    type={'number'}
                    value={item?.dinner}
                    register={() => {}}
                    onChange={(e) => {}}
                    readonly
                  />

                  <Textinput
                    type={'number'}
                    value={item?.newDinner}
                    register={() => {}}
                    onChange={(e) => handleTrackListChange(i, 'newDinner', e)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>

      <Renderer permissions={[permissions.meal.individualUpdate]}>
        <div className='flex justify-end my-4'>
          <Button
            text='Update'
            className='bg-primary-500 btn-primary'
            onClick={() => updateMeal()}
            isLoading={updateLoading}
            disabled={updateLoading}
          />
        </div>
      </Renderer>
    </div>
  );
};

export default IndividualMealUpdate;
