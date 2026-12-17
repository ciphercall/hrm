import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import EmployeeService from "@/services/EmployeeService";
import MealService from "@/services/MealService";
import Flatpickr from "react-flatpickr";
import ReactSelect from "react-select";

const PrintEmployeeMealTrack = () => {
  const [headers, setHeaders] = useState(["Dates"]);
  const [list, setList] = useState([]);

  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [dateRange, setDateRange] = useState([
    dayjs().subtract(1, "month").format("YYYY-MM-DD"),
    dayjs().format("YYYY-MM-DD"),
  ]);
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);

  async function getData(s, e, empId) {
    setLoading(true);
    try {
      s = dayjs(s).format("YYYY-MM-DD");
      e = dayjs(e).format("YYYY-MM-DD");

      const data = await new MealService().getEmployeeMealTrack(s, e, empId);
      const tempHeaders = data?.map((item) => item?.date);
      setList(data);
      setHeaders([...tempHeaders]);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  async function init(sp) {
    try {
      const empList = await new EmployeeService().getEmpList();
      setEmployees(empList);

      const employeeId = sp.get("employeeId");
      const start = sp.get("startDate");
      const end = sp.get("endDate");

      await getData(start, end, employeeId);
    } catch (err) {
      console.log(err);
      setErrors(err);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    init(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />
      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className='bg-success-600 btn-sm'
          textColor='text-black'
        />
        <Link to='/employee-meal-track'>
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <div className='overflow-x-auto'>
        <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
          <thead>
            <tr>
              <Th className='py-2 text-sm'>Date</Th>
              {headers?.map((column, i) => (
                <Th className='py-2 text-sm' key={i}>
                  {dayjs(column).format("DD/MM/YY")}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody className='bg-white'>
            <tr>
              <Td className={"py-2 text-xs"}>Sector and Count</Td>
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
    </div>
  );
};

export default PrintEmployeeMealTrack;
