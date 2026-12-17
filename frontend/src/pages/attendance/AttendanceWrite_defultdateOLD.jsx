import dayjs from "dayjs";
import { useEffect, useState } from "react";

// Components
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import { toast } from "react-toastify";
import Card from "@/components/ui/Card";
import { Link, useNavigate } from "react-router-dom";

// Services
import ShiftService from "@/services/ShiftService";
import SectorService from "@/services/SectorService";
import AttendanceService from "@/services/AttendanceService";
import LeaveTypeService from "@/services/LeaveTypeService";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
const AttendanceWrite = () => {
  // Supplementary fields
  const [shifts, setShifts] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);

  // fields for initial filter
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [sectorId, setSectorId] = useState("");
  const [shiftId, setShiftId] = useState("");

  // Associated UX
  const [loading, setLoading] = useState(false);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [attendance, setAttendance] = useState([]);

  // State to control the warning message when "Leave" is selected
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    const index = parseInt(e.target.getAttribute("dataIndex"));

    setAttendance((currentAttendance) => {
      const updatedAttendance = currentAttendance.map((item, idx) => {
        if (idx === index) {
          return {
            ...item,
            [name]: value,
          };
        }
        return item;
      });

      return updatedAttendance;
    });
  };

  const handleAttendanceTypeChange = (index, value) => {
    if (value === "Leave") {
      // Show the warning message when "Leave" is selected
      setShowLeaveWarning(true);
    } else {
      setShowLeaveWarning(false); // Hide the warning message if any other type is selected
      setAttendance((currentAttendance) => {
        const updatedAttendance = currentAttendance.map((item, idx) => {
          if (idx === index) {
            return {
              ...item,
              attendanceType: value,
            };
          }
          return item;
        });
        return updatedAttendance;
      });
    }
  };

  const setAll = (field, value) => {
    setAttendance((prevAttendance) => {
      const updatedAtt = prevAttendance?.map((item) => ({
        ...item,
        [field]: value,
      }));

      return updatedAtt;
    });
  };

  async function getAll() {
    setLoading(true);
    try {
      const svc = new AttendanceService();

      // call validate api
      await svc.validateOnLoad(sectorId, shiftId, date);
      const data = await svc.mergeForCreate(date, shiftId, sectorId);
      setAttendance(data);
    } catch (err) {
      setAttendance([]);
      const errMessage =
        err?.response?.data?.message || err?.message || "Something went wrong!";
      toast.error(errMessage);
    }
    setLoading(false);
  }

  async function getSupplements() {
    try {
      const shiftData = await new ShiftService().getAll();
      const secData = await new SectorService().getSecList();
      const leaveTypeData = await new LeaveTypeService().getAll();

      const shiftOptions = shiftData?.map((item) => ({
        label: `${item?.shiftName}-${item?.sector?.name}`,
        value: item?.id,
        sectorId: item?.sector?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sec?.name} (${!!Number(sec?.isFarm) ? "Farm" : "Not Farm"})`,
        value: sec?.id,
      }));

      const leaveOps = leaveTypeData?.map((item) => ({
        label: item?.lName,
        value: item?.id,
      }));

      setShifts(shiftOptions);
      setSectors(secs);
      setLeaveTypes(leaveOps);
    } catch (err) {
      console.log(err);
    }
  }

  async function create() {
    setLoadingCreate(true);
    try {
      const data = await new AttendanceService().create(
        attendance,
        date,
        sectorId,
        shiftId
      );

      toast.success("Attendance created!");
      navigate("/attendance");
    } catch (err) {
      const msg = err?.response?.data?.message || "Something went wrong!";
      toast.error(msg);
      console.log(err);
    }
    setLoadingCreate(false);
  }

  async function getDefaultDate(sectorId, shiftId) {
    if (!sectorId || !shiftId) return;
    try {
      const date = await new AttendanceService().getDefaultDate(
        sectorId,
        shiftId
      );
      setDate(date);
    } catch (err) {
      console.log(err);
      toast.error(err?.response?.data?.message || "Something went wrong!");
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  useEffect(() => {
    setShiftId("");
  }, [sectorId]);

  useEffect(() => {
    getDefaultDate(sectorId, shiftId);
  }, [shiftId]);

  return (
    <div>
      {/* Display the warning message when the user selects "Leave" */}
      {showLeaveWarning && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-900 p-4 mb-4">
          {/* <p>You cannot select the "Leave" option manually. It must be set automatically via the API.</p> */}
          <p className="solaiman-text  text-xl">
            আপনি সাধারণ ভাবে "লিভ" তৈরি করতে পারবেন না , অনুগ্রহ করে লিভ অপশন
            থেকে লিভ তৈরি করুন ।{" "}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <Link to="/attendance">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4>Create Attendance</h4>
      <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-900 p-4 mb-4 text-center">
        <p className="font-bold solaiman-text text-xl">
          * দৈনন্দিন এর হাজিরা ৪৮ ঘন্টার মধ্যে দিতে হবে নতুবা আর দিতে পারবেন না
          *
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500">
        <Select
          label="Sector"
          placeholder="Select sector"
          value={sectorId}
          options={sectors}
          onChange={(e) => setSectorId(e.target.value)}
        />
        <Select
          label="Shift"
          placeholder="Select shift"
          value={shiftId}
          options={shifts?.filter(
            (sft) => parseInt(sft?.sectorId) === parseInt(sectorId)
          )}
          onChange={(e) => setShiftId(e.target.value)}
        />
        <Textinput
          label="Date"
          type="date"
          placeholder={dayjs().format("YYYY-MM-DD")}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          disabled
        />
        <div className="flex items-end">
          <Button
            className="btn btn-primary btn-sm"
            disabled={!shiftId || !sectorId || !date}
            isLoading={loading}
            onClick={() => getAll()}
          >
            Load Attendance
          </Button>
        </div>
      </div>

      <div className="gap-5 mt-2">
        {loading ? (
          <Loading />
        ) : (
          <Card title="Attendance List" noborder>
            <div>
              <div className="grid lg:grid-cols-8 md:grid-cols-4 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4">
                <div className="grid grid-cols-1">Employee ID</div>
                <div className="grid grid-cols-1">Name</div>
                <div className="grid grid-cols-1">In Time</div>
                <div className="grid grid-cols-1">Out Time</div>
                <div className="grid grid-cols-1">Over Time (hours)</div>
                <div className="grid grid-cols-1">
                  <div>Attendance</div>
                  <div>
                    <Select
                      placeholder="Attendance"
                      options={[
                        { value: "Present", label: "Present" },
                        { value: "Absent", label: "Absent" },
                        { value: "Leave", label: "Leave" },
                        { value: "Holiday", label: "Holiday" },
                      ]}
                      onChange={(e) => setAll("attendanceType", e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1">Leave Type</div>
                <div className="grid grid-cols-1">
                  <div>Meditation</div>
                  <div className="">
                    <Select
                      placeholder="Select Meditation"
                      options={[
                        { value: "", label: "Meditation" },
                        { value: "Present", label: "Present" },
                        { value: "Authorized Absence", label: "Auth Abs" },
                        { value: "Absent", label: "Absent" },
                      ]}
                      onChange={(e) => setAll("meditation", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {attendance?.map((att, i) => (
                <div
                  key={i}
                  className="grid lg:grid-cols-8 md:grid-cols-4 sm:grid-cols-2 p-4 gap-4"
                >
                  <div>{att?.empId}</div>
                  <div>{att?.empName}</div>
                  <div>
                    <Textinput
                      dataIndex={i}
                      value={att?.inTime}
                      type="time"
                      placeholder="08:00"
                      name="inTime"
                      register={() => {}}
                      onChange={(e) => handleChange(e)}
                    />
                  </div>
                  <div>
                    <Textinput
                      dataIndex={i}
                      value={att?.outTime}
                      type="time"
                      placeholder="08:00"
                      name="outTime"
                      register={() => {}}
                      onChange={(e) => handleChange(e)}
                    />
                  </div>
                  <div>
                    <Textinput
                      dataIndex={i}
                      value={att?.overTime}
                      placeholder="Enter Over time"
                      name="overTime"
                      register={() => {}}
                      onChange={(e) => handleChange(e)}
                    />
                  </div>
                  <div>
                    <Select
                      placeholder="Attendance"
                      name="attendanceType"
                      value={att?.attendanceType || ""}
                      dataIndex={i}
                      options={[
                        { value: "Present", label: "Present" },
                        { value: "Absent", label: "Absent" },
                        { value: "Leave", label: "Leave", disabled: true },
                        { value: "Holiday", label: "Holiday" },
                      ]}
                      register={() => {}}
                      onChange={(e) =>
                        handleAttendanceTypeChange(i, e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Select
                      dataIndex={i}
                      name="leaveTypeId"
                      placeholder="Leave Type"
                      value={att?.leaveTypeId}
                      options={leaveTypes}
                      register={() => {}}
                      onChange={(e) => handleChange(e)}
                    />
                  </div>
                  <div className="flex justify-center items-start">
                    <Select
                      dataIndex={i}
                      name="meditation"
                      register={() => {}}
                      placeholder="Meditation"
                      options={[
                        { value: "Present", label: "Present" },
                        { value: "Authorized Absence", label: "Auth Abs" },
                        { value: "Absent", label: "Absent" },
                      ]}
                      value={att?.meditation}
                      onChange={(e) => handleChange(e)}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end my-2">
              <Button
                text="Save"
                className="bg-primary-500 btn-primary"
                onClick={() => create()}
                isLoading={loadingCreate}
                disabled={loadingCreate || attendance.length === 0}
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AttendanceWrite;
