import dayjs from 'dayjs';
import { useEffect, useState, Fragment } from 'react';

// Components
import Textinput from '@/components/ui/Textinput';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import Loading from '@/components/Loading';
import { toast } from 'react-toastify';
import Card from '@/components/ui/Card';
import Checkbox from '@/components/ui/Checkbox';
import SectorService from '@/services/SectorService';
import GuestService from '@/services/GuestService';
import MealService from '@/services/MealService';
import { Tab } from '@headlessui/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmployeeService from '@/services/EmployeeService';
import ReactSelect from 'react-select';

const buttons = [
  { title: 'Employee Meal' },
  { title: 'Guest Meal' },
  {
    title: 'Other Meals',
  },
];

const UpdateMeal = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [data, setData] = useState(null);

  // Supplementary data
  const [sectors, setSectors] = useState([]);
  const [guests, setGuests] = useState([]);

  // UX states
  const [loading, setLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const [selectedNew, setSelectedNew] = useState(null);

  // fields for initial filter
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [sectorId, setSectorId] = useState('');

  // Form states
  const [mealDetails, setMealDetails] = useState([]);
  const [guestMealDetails, setGuestMealDetails] = useState([]);
  const [otherMealsDetails, setOtherMealsDetails] = useState([]);
  const [outsideEmployees, setOutsideEmployees] = useState([]);

  const updateMealDetails = (index, newDetail) => {
    return mealDetails.map((detail, i) => {
      if (index === i) {
        return newDetail;
      } else {
        return detail;
      }
    });
  };

  const pushMealDetail = (details) => {
    if (!details) return;

    const newData = {
      empId: details?.empId,
      empName: details?.label,
      employeeId: details?.value?.toString(),
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      outside: 1,
    };

    // Validate here
    const found = mealDetails?.find(
      (detail) => detail?.employeeId === newData?.employeeId
    );

    if (found) {
      toast.error('Employee already added!');
      return;
    }

    setMealDetails([...mealDetails, newData]);
    setSelectedNew(null);
  };

  const removeMealDetail = (idx) => {
    setMealDetails((prev) => {
      const newDetails = mealDetails?.filter((item, i) => i !== idx);
      return newDetails;
    });
  };

  const updateGuestMealDetails = (index, newDetail) => {
    return guestMealDetails.map((detail, i) => {
      if (index === i) {
        return newDetail;
      } else {
        return detail;
      }
    });
  };

  const handleMealChange = (e, index, mealName) => {
    const newDetail = {
      ...mealDetails[index],
      [mealName]:
        e.target.value < 0 ? mealDetails[index][mealName] : e.target.value,
    };
    setMealDetails(updateMealDetails(index, newDetail));
  };

  const handleGuestMealChange = (e, index, mealName) => {
    const newDetail = {
      ...guestMealDetails[index],
      [mealName]:
        e.target.value < 0 ? guestMealDetails[index][mealName] : e.target.value,
    };
    setGuestMealDetails(updateGuestMealDetails(index, newDetail));
  };

  const updateOtherMealsDetails = (index, newDetail) => {
    return otherMealsDetails.map((detail, i) => {
      if (index === i) {
        return newDetail;
      } else {
        return detail;
      }
    });
  };

  const addNewOtherMeal = () => {
    setOtherMealsDetails([
      ...otherMealsDetails,
      { name: '', phone: '', breakfast: 0, lunch: 0, dinner: 0, note: '' },
    ]);
  };

  const removeOtherMeal = (idx) => {
    setOtherMealsDetails((prev) => {
      const newDetails = otherMealsDetails?.filter((item, i) => i !== idx);
      return newDetails;
    });
  };

  const handleOtherMealChange = (e, index, mealName) => {
    const newDetail = {
      ...otherMealsDetails[index],
      [mealName]:
        e.target.value < 0
          ? otherMealsDetails[index][mealName]
          : e.target.value,
    };
    setOtherMealsDetails(updateOtherMealsDetails(index, newDetail));
  };

  const handleEmployeeSelect = (selectedEmployee) => {
    if (selectedEmployee.sectorId === currentSectorId) {
      alert(
        'You cannot select an employee from the same sector as an outsider.'
      );
    } else {
      setSelectedOutsideEmployees([
        ...selectedOutsideEmployees,
        selectedEmployee,
      ]);
    }
  };

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSecList();
      const guestList = await new GuestService().getAll();

      const secs = secData?.map((sec) => ({
        label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        value: sec?.id,
      }));
      const guestOps = guestList?.map((guest) => ({
        label: guest?.name,
        value: guest?.id,
        sectors: guest?.sector,
      }));

      const outsideEmps =
        await new EmployeeService().employeeOptionsForOutsideMeal();

      setSectors(secs);
      setGuests(guestOps);
      setOutsideEmployees(outsideEmps);
    } catch (err) {
      console.log(err);
    }
  }

  async function handleUpdate() {
    setCreateLoading(true);
    try {
      await new MealService().update(
        id,
        { sectorId: data?.sectorId, note: data?.note, status: data?.status },
        mealDetails,
        guestMealDetails,
        otherMealsDetails,
        date
      );
      toast.success('Updated successfully!');
      navigate('/meals');
    } catch (err) {
      console.log(err);
      toast.error('Something went wrong!');
    }
    setCreateLoading(false);
  }

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new MealService().getOne(id);

      setData(data);

      // Populate the states
      setSectorId(data?.sector?.id);
      setDate(dayjs(data?.mDate).format('YYYY-MM-DD'));

      setMealDetails(data?.mealDetails || []);
      setGuestMealDetails(data?.guestMealDetails || []);
      setOtherMealsDetails(data?.otherMealsDetails || []);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getSupplements();
    getOne(id);
  }, []);

  if (loading) return <Loading />;

  return (
    <div>
      <div className='my-2 flex justify-end'>
        <Link to='/meals'>
          <Button
            text={'Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-500 btn-sm'
          />
        </Link>
      </div>

      <h4>Update Meal</h4>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Date'
          type='date'
          placeholder={dayjs().format('YYYY-MM-DD')}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Select
          label='Sector'
          placeholder='Select sector'
          value={sectorId}
          options={sectors}
          readonly
        />
      </div>

      <Tab.Group>
        <Tab.List className='lg:space-x-8 md:space-x-4 space-x-0 rtl:space-x-reverse'>
          {buttons.map((item, i) => (
            <Tab as={Fragment} key={i}>
              {({ selected }) => (
                <button
                  className={` text-sm font-medium mb-7 capitalize ring-0 foucs:ring-0 focus:outline-none px-2
              transition duration-150 before:transition-all before:duration-150 relative 
              before:absolute before:left-1/2 before:bottom-[-6px] before:h-[1.5px] before:bg-primary-500 
              before:-translate-x-1/2 
              
              ${
                selected
                  ? 'text-primary-500 before:w-full'
                  : 'text-slate-500 before:w-0 dark:text-slate-300'
              }
              `}
                >
                  {item.title}
                </button>
              )}
            </Tab>
          ))}
        </Tab.List>
        <Tab.Panels>
          <Tab.Panel>
            <div>
              <div className='grid lg:grid-cols-6 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                <div className=''>Employee ID</div>
                <div className=''>Name</div>
                <div className=''>Breakfast</div>
                <div className=''>Lunch</div>
                <div className=''>Dinner</div>
                <div className=''>Note</div>
              </div>

              {mealDetails?.map((mdt, i) => (
                <div
                  key={i}
                  className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                >
                  <div>{mdt?.empId}</div>
                  <div>{mdt?.empName}</div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='breakfast'
                      register={() => {}}
                      value={mdt.breakfast}
                      dataIndex={i}
                      onChange={(e) => handleMealChange(e, i, 'breakfast')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='lunch'
                      register={() => {}}
                      value={mdt.lunch}
                      dataIndex={i}
                      onChange={(e) => handleMealChange(e, i, 'lunch')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='dinner'
                      register={() => {}}
                      value={mdt.dinner}
                      dataIndex={i}
                      onChange={(e) => handleMealChange(e, i, 'dinner')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='Note'
                      type='text'
                      name='note'
                      register={() => {}}
                      value={mdt.note}
                      dataIndex={i}
                      onChange={(e) => handleMealChange(e, i, 'note')}
                    />
                  </div>
                  <div>
                    <Button
                      className='btn-danger btn-sm'
                      onClick={() => removeMealDetail(i)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}

              <div className='grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
                <h4 className='col-span-2'>Add Outside Employee</h4>

                <ReactSelect
                  className='react-select'
                  classNamePrefix='select'
                  options={outsideEmployees}
                  onChange={setSelectedNew}
                  value={selectedNew}
                />

                <div className='flex items-end'>
                  <Button
                    className='btn btn-primary btn-sm'
                    disabled={!selectedNew}
                    onClick={() => pushMealDetail(selectedNew)}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </Tab.Panel>
          <Tab.Panel>
            <div>
              <div className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                <div className=''>Guest ID</div>
                <div className=''>Name</div>
                <div className=''>Guest Type</div>
                <div className=''>Breakfast</div>
                <div className=''>Lunch</div>
                <div className=''>Dinner</div>
                <div className=''>Note</div>
              </div>

              {guestMealDetails?.map((gst, i) => (
                <div
                  key={i}
                  className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                >
                  <div>{gst?.guestId}</div>
                  <div>{gst?.guestName}</div>
                  <div>{gst?.guestType}</div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='breakfast'
                      register={() => {}}
                      value={gst.breakfast}
                      dataIndex={i}
                      onChange={(e) => handleGuestMealChange(e, i, 'breakfast')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='lunch'
                      register={() => {}}
                      value={gst.lunch}
                      dataIndex={i}
                      onChange={(e) => handleGuestMealChange(e, i, 'lunch')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='dinner'
                      register={() => {}}
                      value={gst.dinner}
                      dataIndex={i}
                      onChange={(e) => handleGuestMealChange(e, i, 'dinner')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='Note'
                      type='text'
                      name='note'
                      register={() => {}}
                      value={gst.note}
                      dataIndex={i}
                      onChange={(e) => handleGuestMealChange(e, i, 'note')}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Tab.Panel>
          <Tab.Panel>
            <div>
              <div className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                <div className=''>Name</div>
                <div className=''>Phone No. </div>
                <div className='grid grid-cols-1'>
                  <div className=''>Breakfast</div>
                  <div className=''>
                    <Textinput
                      placeholder='1'
                      type='number'
                      register={() => {}}
                      onChange={(e) =>
                        setAll(
                          setOtherMealsDetails,
                          'breakfast',
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>
                <div className='grid grid-cols-1'>
                  <div className=''>Lunch</div>
                  <div className=''>
                    <Textinput
                      placeholder='1'
                      type='number'
                      register={() => {}}
                      onChange={(e) =>
                        setAll(setOtherMealsDetails, 'lunch', e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className='grid grid-cols-1'>
                  <div className=''>Dinner</div>
                  <div className=''>
                    <Textinput
                      placeholder='1'
                      type='number'
                      register={() => {}}
                      onChange={(e) =>
                        setAll(setOtherMealsDetails, 'dinner', e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className=''>Note</div>
              </div>

              {otherMealsDetails?.map((item, i) => (
                <div
                  key={i}
                  className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                >
                  <div>
                    <Textinput
                      placeholder='Name'
                      name='name'
                      register={() => {}}
                      value={item.name}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'name')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='Phone Number'
                      type='number'
                      name='phone'
                      register={() => {}}
                      value={item.phone}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'phone')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='breakfast'
                      register={() => {}}
                      value={item.breakfast}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'breakfast')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='lunch'
                      register={() => {}}
                      value={item.lunch}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'lunch')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='1'
                      type='number'
                      name='dinner'
                      register={() => {}}
                      value={item.dinner}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'dinner')}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder='Note'
                      type='text'
                      name='note'
                      register={() => {}}
                      value={item.note}
                      dataIndex={i}
                      onChange={(e) => handleOtherMealChange(e, i, 'note')}
                    />
                  </div>
                  <div>
                    <Button
                      className='btn-danger btn-sm'
                      onClick={() => removeOtherMeal(i)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <Button
              className='btn btn-primary btn-sm my-2'
              onClick={() => addNewOtherMeal()}
            >
              Add
            </Button>
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>

      <div className='flex justify-end my-2'>
        <Button
          text='Update'
          isLoading={createLoading}
          disabled={createLoading}
          onClick={() => handleUpdate()}
        />
      </div>
    </div>
  );
};

export default UpdateMeal;
