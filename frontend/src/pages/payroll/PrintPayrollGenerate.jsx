import { useState, useEffect } from "react";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import dayjs from "dayjs";

import { Link, useLocation, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import SectorService from "@/services/SectorService";

const columns = [
  "SN",
  "Employee",
  "Salary Structure",
  "Gross",
  "Days",
  "Absence",
  "Emp Dep",
  "Net Salary",
  "Tax",
  "Svc Bill",
  "Loan",
  "Punish",
  "Net Pay",
  "Meal Cost",
  "Others",
  "Ot Payable",
  "Mess Dep",
  "Adj",
  "Net Rec",
  "Signature",
];

const PrintPayrollGenerate = () => {
  const [payrollInput, setPayrollInput] = useState([]);
  const [sectorName, setSectorName] = useState("");
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const sectorId = searchParams.get("sectorId");
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  async function initV2() {
    setPayrollInput([...location?.state]);

    if (sectorId) {
      try {
        const sectorService = new SectorService();
        const sector = await sectorService.getOne(sectorId);
        setSectorName(sector?.name || ""); // Ensure you handle cases where sector name might not be available
      } catch (err) {
        console.error("Failed to fetch sector details:", err);
      }
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    initV2();
  }, [sectorId, location?.state]);

  return (
    <div>
      <LetterHead />

      <div className="flex print:hidden gap-4">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="bg-success-600 btn-sm"
          textColor="text-black"
        />
        <Link to="/generate-payroll">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="bg-primary-600 btn-sm"
            textColor="text-black"
          />
        </Link>
      </div>
      <br />
      <h4>
        Payrolls for {dayjs(`${year}-${month}-01`).format("MMMM, YYYY")}{" "}
        {sectorName}
      </h4>
      <h5>Salary By Bank</h5>
      <table className="min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700 print:text-black-500">
        <thead className=" border-t border-slate-100 dark:border-slate-800 print:text-black-500">
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700 print:text-black-500">
          {payrollInput
            .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
            .map((prl, i) => (
              <tr key={i}>
                <Td className="">{i + 1}</Td>
                <Td className="text-center text-xs">
                  {prl.employeeName} {dayjs(prl.doj).format("MMM D, YYYY")}
                </Td>
                <Td className="">
                  B={prl.basics}, H={prl.houses}, M={prl.medicals}, F=
                  {prl.foods}
                </Td>
                <Td className="text-center ">{prl.sGross}</Td>
                <Td className="text-center text-xs">
                  P={prl.presentDays}, L={prl.leaves}, H={prl.holidays}, HP=
                  {prl?.holidayDuty}, A={prl.absentDays}, Total=
                  {Number(prl.presentDays) +
                    Number(prl.leaves) +
                    Number(prl.holidays) +
                    Number(prl.absentDays) +
                    Number(prl?.holidayDuty)}
                </Td>
                <Td className="">{prl.absenceDeduction}</Td>
                <Td className="">{prl.providentFund}</Td>
                <Td className="">{prl.netSalary}</Td>
                <Td className="">{prl.tax}</Td>
                <Td className="">{prl.serviceBill}</Td>
                <Td className="">{prl.loan}</Td>
                <Td className="">{prl.punishment}</Td>

                <Td>{prl.netPay}</Td>
                <Td className="">{prl.mess}</Td>
                <Td className="">{prl.others || 0}</Td>

                <Td className="">{prl.othersPayable || 0}</Td>
                <Td className="">{prl.messDeposit}</Td>

                <Td className="text-center">{prl.adjustment}</Td>
                <Td className="text-center">{prl.netReceivable}</Td>
                <Td className="text-center"></Td>
              </tr>
            ))}
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
          <tr className="font-bold text-xs">
            <td className="text-center font-bold py-2" colSpan="3">
              Total
            </td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.sGross)),
                  0
                )}
            </Td>
            <Td className="text-center py-2"></Td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.absenceDeduction)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.providentFund)),
                  0
                )}
            </Td>
            <Td>
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netSalary)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.tax)), 0)}
            </Td>
            <Td>
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.serviceBill)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.loan)), 0)}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.punishment)),
                  0
                )}
            </Td>

            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netPay)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.mess)), 0)}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.others)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.othersPayable)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.messDeposit)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                  0
                )}
            </Td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() === "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netReceivable)),
                  0
                )}
            </Td>
          </tr>
        </tbody>
      </table>

      <h5 className="my-4">Salary By Cash Or Others</h5>
      <table className="min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700 print:text-black-500">
        <thead className=" border-t border-slate-100 dark:border-slate-800 print:text-black-500">
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700 print:text-black-500">
          {payrollInput
            .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
            .map((prl, i) => (
              <tr key={i}>
                <Td className="">{i + 1}</Td>
                <Td className="text-center text-xs">
                  {prl.employeeName} {dayjs(prl.doj).format("MMM D, YYYY")}{" "}
                </Td>
                <Td className="">
                  B={prl.basics}, H={prl.houses}, M={prl.medicals}, F=
                  {prl.foods}
                </Td>
                <Td className="text-center ">{prl.sGross}</Td>
                <Td className="text-center text-xs">
                  P={prl.presentDays}, L={prl.leaves}, H={prl.holidays}, HP=
                  {prl?.holidayDuty}, A={prl.absentDays}, Total=
                  {Number(prl.presentDays) +
                    Number(prl.leaves) +
                    Number(prl.holidays) +
                    Number(prl.absentDays) +
                    Number(prl?.holidayDuty)}
                </Td>
                <Td className="">{prl.absenceDeduction}</Td>
                <Td className="">{prl.providentFund}</Td>
                <Td className="">{prl.netSalary}</Td>
                <Td className="">{prl.tax}</Td>
                <Td className="">{prl.serviceBill}</Td>
                <Td className="">{prl.loan}</Td>
                <Td className="">{prl.punishment}</Td>

                <Td>{prl.netPay}</Td>
                <Td className="">{prl.mess}</Td>
                <Td className="">{prl.others || 0}</Td>

                <Td className="">{prl.othersPayable || 0}</Td>
                <Td className="">{prl.messDeposit}</Td>

                <Td className="text-center">{prl.adjustment}</Td>
                <Td className="text-center">{prl.netReceivable}</Td>
                <Td className="text-center"></Td>
              </tr>
            ))}
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
          <tr className="font-bold text-xs">
            <td className="text-center font-bold py-2" colSpan="3">
              Total
            </td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.sGross)),
                  0
                )}
            </Td>
            <Td className="text-center py-2"></Td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.absenceDeduction)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.providentFund)),
                  0
                )}
            </Td>
            <Td>
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netSalary)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.tax)), 0)}
            </Td>
            <Td>
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.serviceBill)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.loan)), 0)}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.punishment)),
                  0
                )}
            </Td>

            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netPay)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce((prev, curr, idx) => (prev += Number(curr?.mess)), 0)}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.others)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.othersPayable)),
                  0
                )}
            </Td>
            <Td className="py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.messDeposit)),
                  0
                )}
            </Td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                  0
                )}
            </Td>
            <Td className="text-center py-2">
              {payrollInput
                .filter((prl) => prl.paymentMethod?.toLowerCase() !== "bank")
                ?.reduce(
                  (prev, curr, idx) => (prev += Number(curr?.netReceivable)),
                  0
                )}
            </Td>
          </tr>

          <tr className="font-bold text-xs">
            <td className="text-center font-bold py-2" colSpan="3">
              Grand Total
            </td>
            <Td className="text-center py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.sGross)),
                0
              )}
            </Td>
            <Td className="text-center py-2"></Td>
            <Td className="text-center py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.absenceDeduction)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.providentFund)),
                0
              )}
            </Td>
            <Td>
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.netSalary)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.tax)),
                0
              )}
            </Td>
            <Td>
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.serviceBill)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.loan)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.punishment)),
                0
              )}
            </Td>

            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.netPay)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.mess)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.others)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.othersPayable)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.messDeposit)),
                0
              )}
            </Td>
            <Td className="py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                0
              )}
            </Td>
            <Td className="text-center py-2">
              {payrollInput?.reduce(
                (prev, curr, idx) => (prev += Number(curr?.netReceivable)),
                0
              )}
            </Td>
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-3 gap-6">
        <div>
          {" "}
          <Signature name="Prepared By" />
        </div>
        <div>
          {" "}
          <Signature name="Authorized By" />
        </div>{" "}
        <div>
          {" "}
          <Signature name="Managing Director" />
        </div>
      </div>
    </div>
  );
};

export default PrintPayrollGenerate;
