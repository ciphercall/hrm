import React from "react";
import dayjs from "dayjs";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const TerminationDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const trmDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair
        value={
          <div>
            <span>
              <a
                href={details?.attachment}
                target="_blank"
                className="hover:text-primary-500 hover:underline"
              >
                Attachment
              </a>
            </span>
          </div>
        }
        name="Attachment PDF File"
      />

      <KeyValuePair value={trmDetails} name="Employee" />
      <KeyValuePair value={details?.sector?.name} name="Sector" />
      <KeyValuePair value={details?.terminationType} name="Termination Type" />
      <KeyValuePair
        value={dayjs(details?.noticeDate).format("MMMM D, YYYY")}
        name="Notice Date"
      />
      <KeyValuePair
        value={dayjs(details?.terminationDate).format("MMMM D, YYYY")}
        name="Termination Date"
      />
      <KeyValuePair value={details?.pfStatus} name="ProvidentFund Status" />
      <KeyValuePair value={details?.salaryStatus} name="Salary Status" />
      <KeyValuePair
        value={details?.attendanceStatus}
        name="Attendance Status"
      />
      <KeyValuePair value={details?.messStatus} name="Mess Status" />
      <KeyValuePair value={details?.serviceStatus} name="Service Status" />
      <KeyValuePair value={details?.others} name="Others" />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default TerminationDetails;
