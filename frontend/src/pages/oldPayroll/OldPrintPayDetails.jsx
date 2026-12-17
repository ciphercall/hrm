import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "../../components/ui/Icon.jsx";
import Card from "../../components/ui/Card.jsx";
import BasicArea from "../chart/appex-chart/BasicArea.jsx";
import Button from "../../components/ui/Button.jsx";
import dayjs from "dayjs";
import PayrollService from "../../services/PayrollService.js";
import KeyValuePair from "../../components/ui/KeyValuePair.jsx";
import LetterHead from "../../components/encaps/print/LetterHead.jsx";


const OldPrintPayDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [data, setData] = useState(null);

  async function getOne(id) {
    try {
      const data = await new PayrollService().getOne(id);
      setData(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
  }, []);

  return (
    <>
      <div className="text-left">
      <LetterHead />
        <div className="flex print:hidden gap-4">
          <Button
            onClick={() => print()}
            text={"Print"}
            icon={"heroicons:printer"}
            className="bg-success-600 btn-sm"
            textColor="text-black"
          />
          <Link to="/old-payroll">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-600"
              textColor="text-black"
            />
          </Link>
        </div>
        <br />
        <Card>
          <div className="flex justify-between flex-wrap space-y-4 px-6 pt-6 bg-slate-50 dark:bg-slate-800 pb-6 rounded-t-md">
            <div className="space-y-[2px]">
              <span className="block text-slate-900 dark:text-slate-300 font-medium leading-5 text-xl mb-4">
                Pay Slip:
              </span>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Barcode: {data?.barCode}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Employee: {data?.employee?.first_name}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Date: {dayjs(data?.date).format("dddd, MMMM D, YYYY")}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Sector: {data?.sector?.name}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {/* <KeyValuePair name={"Month"} value={data?.month} /> */}
            <KeyValuePair name={"Basic"} value={data?.basics} />
            <KeyValuePair name={"House"} value={data?.houses} />
            <KeyValuePair name={"Medical"} value={data?.medicals} />
            <KeyValuePair name={"Food"} value={data?.foods} />
            <KeyValuePair name={"Gross Salary"} value={data?.sGross} />
            <KeyValuePair name={"Absence Days"} value={data?.absentDays} />
            <KeyValuePair
              name={"Absence Deduction"}
              value={data?.absenceDeduction}
            />
            <KeyValuePair name={"Provident Fund"} value={data?.providentFund} />
            <KeyValuePair name={"Net salary"} value={data?.netSalary} />
            <KeyValuePair name={"Tax"} value={data?.tax} />
            <KeyValuePair name={"Service Bill"} value={data?.serviceBill} />
            <KeyValuePair name={"Loan"} value={data?.loan} />
            <KeyValuePair name={"Punishment"} value={data?.punishment} />
            <KeyValuePair name={"Others"} value={data?.others} />
            <KeyValuePair name={"Mess Deposit"} value={data?.messDeposit} />

            <KeyValuePair name={"Net pay"} value={data?.netPay} />
            <KeyValuePair name={"Mess"} value={data?.mess} />
            <KeyValuePair name={"Status"} value={data?.status} />
            <KeyValuePair name={"Note"} value={data?.note} />
          </div>
          <div className="md:flex px-6 py-6 items-center justify-end">
            <div className="flex-none min-w-[270px] space-y-3">
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5">
                Others: {data?.others}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5">
                Others Payable: {data?.othersPayable}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5">
                Net Receivable: {data?.netReceivable}
              </div>
            </div>
          </div>
        </Card>
        <br />
      </div>
    </>
  );
};

export default OldPrintPayDetails;
