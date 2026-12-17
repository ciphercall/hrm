// General imports
import React, { useState, useMemo, useEffect } from 'react';
import GlobalFilter from '../table/react-tables/GlobalFilter';
import Card from '@/components/ui/Card';
import Icon from '@/components/ui/Icon';
import Tooltip from '@/components/ui/Tooltip';
import Modal from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Textinput from '@/components/ui/Textinput';
import Fileinput from '@/components/ui/Fileinput';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import { toast } from 'react-toastify';
import EffectModal from '@/components/ui/EffectModal';
// New data table
import DataTable from 'react-data-table-component';
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/components/ui/data-table-component/CustomTheme';
//  for CSV
import ExportCSV from '@/components/ui/data-table-component/ExportCSV';
// for custom styles
import customStyles from '@/components/ui/data-table-component/CustomStyles';
import Select2 from 'react-select';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import Loading from '@/components/Loading';
import UpdateMealStatus from '@/components/encaps/meal/UpdateMealStatus';
import DeleteMealDialog from '@/components/encaps/meal/DeleteMealDialog';
// Serviecs
import MealService from '@/services/MealService';
import SectorService from '@/services/SectorService';
import Renderer from '@/components/ui/authorization/Renderer';
import permissions from '@/constant/permissions';
import QSURL from '@/services/QSURL';
import pgHelp from '@/services/PaginationHelper';

const MealIndex = () => {
  const COLUMNS = [
    {
      name: 'ID',
      selector: row => row?.id,
      sortable: true,
      width: '4.5rem'
    },
    {
      name: 'Meal ID',
      selector: row => row?.mealId,
      sortable: true
    },
    {
      name: 'Sector',
      selector: row => row?.sector,
      sortable: true
    },
    {
      name: 'M Date',
      selector: row => row?.date,
      sortable: true,
      format: row => dayjs(row?.date)?.format('MMMM D, YYYY'),
      wrap: true
    },
    {
      name: 'E Breakfast',
      selector: row => row?.bTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'E Lunch',
      selector: row => row?.lTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'E Dinner',
      selector: row => row?.dTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'E Total',
      selector: row => row?.empTotal,
      sortable: true
    },
    {
      name: 'G Breakfast',
      selector: row => row?.guestBTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'G Lunch',
      selector: row => row?.guestLTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'G Dinner',
      selector: row => row?.guestDTotal,
      sortable: true,
      width: '9rem'
    },
    {
      name: 'G Total',
      selector: row => row?.guestTotal,
      sortable: true
    },
    {
      name: 'O Total',
      selector: row => row?.otherMealsCount,
      sortable: true
    },
    {
      name: 'Total',
      selector: row => row?.total,
      sortable: true
    },
    {
      name: 'Status',
      selector: row => row?.status,
      cell: row => {
        //  Meal details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new MealService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.meal.approved]}
            status={row?.status?.status}
          >
            <UpdateMealStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      }
    },
    {
      name: 'Action',
      selector: row => row?.id,
      cell: row => {
        const today = dayjs(); 
        const postingDate = dayjs(row?.mDate); 
        const nextMonthFirstDay = postingDate.endOf('month').add(2, 'day'); 
        const isEditable = today.isBefore(nextMonthFirstDay);
    
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.meal.read]}>
              <Link to={`/view-meal/${row.id}`}>
                <Tooltip
                  content="View"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button type="button" className={`action-btn bg-success-600`}>
                    <Icon icon="heroicons:eye" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            {isEditable && (
              <Renderer permissions={[permissions.meal.update]}>
                <Link to={`/update-meal/${row.id}`}>
                  <Tooltip
                    content="Update"
                    placement="top"
                    arrow
                    animation="shift-away"
                    theme="warning"
                  >
                    <button type="button" className={`action-btn bg-warning-600`}>
                      <Icon icon="heroicons:pencil-square" />
                    </button>
                  </Tooltip>
                </Link>
              </Renderer>
            )}
            <Renderer permissions={[permissions.meal.delete]}>
              <DeleteMealDialog id={row.id} name={''} onSuccess={getAll} />
            </Renderer>
          </div>
        );
      }
    }
    
  ]?.map(item => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  const [meals, setMeals] = useState([]);

  // UX states
  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector(state => state.layout);

  // Pagination
  const [totalCount, setTotalCount] = useState(0);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  async function getAll(
    filterMealId,
    filterSector,
    filterStatus,
    start,
    end,
    page
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');

      const { data, totalCount } = await new MealService().getPaginatedResponse(
        filterMealId,
        filterSector,
        filterStatus,
        start,
        end,
        page
      );

      setMeals(data);
      setTotalCount(totalCount);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const secData = await new SectorService().getAll();

      const optSectors = sectors?.map(item => ({
        label: item?.name,
        value: item?.id
      }));

      const secList = secData?.map(sec => ({
        label: sec?.name,
        value: sec?.id
      }));

      setSectors(optSectors);
      setSectors(secList);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      meals?.map(meal => ({
        ...meal,
        sector: meal?.sectorName || meal?.sector?.name,
        date: dayjs(meal?.mDate).format('MMMM D, YYYY'),
        empTotal:
          parseInt(meal?.bTotal) +
          parseInt(meal?.lTotal) +
          parseInt(meal?.dTotal),
        guestBTotal: meal?.guestBTotal,
        guestLTotal: meal?.guestLTotal,
        guestDTotal: meal?.guestDTotal,
        guestTotal:
          parseInt(meal?.guestBTotal) +
            parseInt(meal?.guestLTotal) +
            parseInt(meal?.guestDTotal) || 0,
        total:
          parseInt(meal?.bTotal) +
          parseInt(meal?.lTotal) +
          parseInt(meal?.dTotal) +
          (parseInt(meal?.guestBTotal) +
            parseInt(meal?.guestLTotal) +
            parseInt(meal?.guestDTotal) || 0) +
          parseInt(meal?.otherMealsCount),
        status: { id: meal?.id, status: meal?.status },
        action: meal?.id
      })),
    [meals]
  );

  // Filtering state
  const [filterMealId, setFilterMealId] = useState('');
  const [filterSector, setFilterSector] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // if (loadingGet) return <Loading />;

  return (
    <div>
      <h4 className='my-2'>Search Meal</h4>
      {/* TODO put filter here with meal, sector, status */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Meal Id'
          type='text'
          placeholder={'Meal Id'}
          value={filterMealId}
          onChange={e => setFilterMealId(e.target.value)}
        />
        <div>
          <label className='form-label'>Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterSector}
            onChange={setFilterSector}
          />
        </div>
        <Select
          label={'Status'}
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          options={[
            { label: 'Approved', value: 'Approved' },
            { label: 'Declined', value: 'Declined' },
            { label: 'Pending', value: 'Pending' }
          ]}
        />
        <div className='my-2'>
          <label className='form-label'>Start date</label>
          <Flatpickr
            value={start}
            className='form-control py-2'
            onChange={date => setStart(date)}
          />
        </div>

        <div className='my-2'>
          <label className='form-label'>End date</label>
          <Flatpickr
            value={end}
            className='form-control py-2'
            onChange={date => setEnd(date)}
          />
        </div>
        <div></div>

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterMealId,
                filterSector?.value,
                filterStatus,
                start,
                end
              )
            }
          >
            Search
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.meal.print]}>
          <Link
            to={new QSURL('/_print/mealp')
              .append('filterMealId', filterMealId)
              .append('filterSector', filterSector?.value)
              .append('filterStatus', filterStatus)
              .append('start', start ? dayjs(start).format('YYYY-MM-DD') : '')
              .append('end', end ? dayjs(end).format('YYYY-MM-DD') : '')
              .get()}
          >
            <Button
              text={'Print'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.meal.create]}>
          <Link to='/create-meal'>
            <Button
              text={'add'}
              icon={'heroicons:plus'}
              className='bg-primary-500 btn-sm'
            />
          </Link>
        </Renderer>
      </div>
      <Card>
        <ExportCSV data={meals} />
        <DataTable
          theme={darkMode ? 'solarized' : 'default'}
          title='Manage Meal'
          columns={columns}
          fixedHeader
          fixedHeaderScrollHeight='800px'
          data={data}
          customStyles={customStyles}
          pagination
          paginationServer
          progressPending={getLoading}
          progressComponent={<Loading />}
          paginationTotalRows={totalCount}
          paginationPerPage={31}
          paginationRowsPerPageOptions={pgHelp.getPaginationRowsOptions(
            totalCount,
            data?.length
          )}
          onChangePage={page =>
            getAll(
              filterMealId,
              filterSector?.value,
              filterStatus,
              start,
              end,
              page
            )
          }
        />
      </Card>
    </div>
  );
};

export default MealIndex;
