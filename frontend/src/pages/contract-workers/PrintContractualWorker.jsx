import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import ContractualWorkerService from "@/services/ContractualWorkerService";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";

const columns = [
  "ID",
  "Worker Id",
  "Name",
  "Mobile",
  "Address",
  "Type",
  "Pay Cycle",
  "Pay Amount",
  "DOJ",
  "Note",
  "Ref By",
  "Status",
];

const PrintContractualWorker = () => {
  // Employees list
  const [list, setList] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let start, end, filterWorkerType, fStatus, fName, fMobile, conWorkerId;
      // if sp exists then take the values conditionally
      if (sp) {
        filterWorkerType = sp.get("filterWorkerType");
        fStatus = sp.get("fStatus");
        fName = sp.get("fName");
        fMobile = sp.get("fMobile");
        conWorkerId = sp.get("conWorkerId");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ContractualWorkerService().getAll(
        start,
        end,
        filterWorkerType,
        fStatus,
        fName,
        fMobile,
        conWorkerId
      );
      setList(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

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
        <Link to="/contractual-workers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="bg-primary-600 btn-sm"
            textColor="text-black"
          />
        </Link>
      </div>

      <table className="mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {list.map((cwr, i) => (
            <tr key={i}>
              <Td>{cwr.id}</Td>
              <Td>{cwr.conWorkerId}</Td>
              <Td>{cwr.name}</Td>
              <Td>{cwr.mobile}</Td>
              <Td>{cwr.address}</Td>
              <Td>{cwr.workerType}</Td>
              <Td>{cwr.paymentCycle}</Td>
              <Td>{cwr.paymentAmount}</Td>
              <Td>{cwr.joinDate}</Td>
              <Td>{cwr.note}</Td>
              <Td>{cwr.referBy}</Td>
              <Td>{cwr.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintContractualWorker;
