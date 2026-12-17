import { useState, useEffect } from "react";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import UserService from "@/services/UserService";

import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import { getRoleNames, getUserType } from "./userData";

const columns = [
  "ID",
  "Name",
  "Username",
  "Email",
  "Emp Name",
  "Emp ID",
  "Emp Count",
  "U Type",
  "Email Verified",
  "Roles",
  "Sup Admin",
  "Admin",
  "Banned",
  // 'Company',
  // 'Department',
  // 'Designation',
  "Status",
];
const showValue = (value) =>
  value === null || value === undefined || value === "" ? "N/A" : value;

const PrintUser = () => {
  const [users, setUsers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      let filterUser, filterEmail, filterEmployee, filterZone;

      // if sp exists then take the values conditionally
      if (sp) {
        filterUser = sp.get("filterUser");
        filterEmail = sp.get("filterEmail");
        filterEmployee = sp.get("filterEmployee");
        filterZone = sp.get("filterZone");
      }

      const data = await new UserService().getAll(
        filterUser,
        filterEmail,
        filterEmployee,
        filterZone
      );

      setUsers(data);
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

        <Link to="/users">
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
          {users.map((usr, i) => (
            <tr key={i}>
              <Td>{showValue(usr.id)}</Td>

              <Td>{usr.name || usr.username || `User #${usr.id}`}</Td>

              <Td>{showValue(usr.username)}</Td>

              <Td>{showValue(usr.email)}</Td>
              <Td>{showValue(usr.employeeName)}</Td>
              <Td>{showValue(usr.employeeId ?? usr.employee_id)}</Td>
              <Td>{showValue(usr.employeeCount)}</Td>
              <Td>{getUserType(usr)}</Td>
              <Td>
                {usr.email_verified_at
                  ? new Date(usr.email_verified_at).toLocaleDateString()
                  : "Not verified"}
              </Td>
              <Td>{getRoleNames(usr) === "—" ? "N/A" : getRoleNames(usr)}</Td>

              <Td>{!!Number(usr.isSuperAdmin) ? "Yes" : "No"}</Td>

              <Td>{!!Number(usr.isAdmin) ? "Yes" : "No"}</Td>

              <Td>{!!Number(usr.isBanned) ? "Yes" : "No"}</Td>

              {/* <Td>{usr.company}</Td>

              <Td>{usr.department}</Td>

              <Td>{usr.designation}</Td> */}

              <Td>{!!Number(usr?.status) ? "Active" : "Inactive"}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintUser;
