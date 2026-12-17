import EmployeeKpiService from "@/services/EmployeeKpiService";
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import dayjs from "dayjs";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const EmployeeKpiDetails = ({ details }) => {
  const params = useParams();
  const id = params.id;

  // State
  const [data, setData] = useState({});

  useEffect(() => {
    getOne(id);
  }, []);

  async function getOne(id) {
    try {
      const data = await new EmployeeKpiService().getOne(id);
      console.log(data);
      setData(data);
    } catch (err) {
      console.log(err);
    }
  }

  return (
    <>
      <div className="flex justify-end my-2 gap-4">
        <Link to="/employee-kpi">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500 "
          />
        </Link>
      </div>
      <br />
      <div className="text-left">
        <Card>
          <div className="flex justify-between flex-wrap space-y-4 px-6 pt-6 bg-slate-50 dark:bg-slate-800 pb-6 rounded-t-md">
            <div className="space-y-[2px]">
              <span className="block text-slate-900 dark:text-slate-300 font-medium leading-5 text-xl mb-4">
                Employee KPI Records:
              </span>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Employee: {data?.employee?.first_name}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                KPI Person: {data?.kpiPerson}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Selected Month: {data?.selectMonth}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-medium leading-5 ">
                Sector: {data?.sector?.name}
              </div>
            </div>
          </div>
          <div className="grid grid-cols gap-3">
            <KeyValuePair
              name={"Work Experience Officer"}
              value={data?.workExperienceOfficer}
            />
            <KeyValuePair
              name={"Work Experience Worker"}
              value={data?.workExperienceWorker}
            />
            <KeyValuePair
              name={"Total Employee Experience"}
              value={data?.totalEmpXp}
            />
            <KeyValuePair
              name={"Total Worker Experience"}
              value={data?.totalWorkerXp}
            />
            <KeyValuePair name={"Note"} value={data?.note} />
            <KeyValuePair name={"Status"} value={data?.status} />
          </div>
        </Card>
        <br />
      </div>
    </>
  );
};

export default EmployeeKpiDetails;
