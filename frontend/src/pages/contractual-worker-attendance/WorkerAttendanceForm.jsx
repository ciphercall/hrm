import React, { useEffect, useState } from "react";
import Flatpickr from "react-flatpickr";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import Button from "@/components/ui/Button";
import { Link, useNavigate, useParams } from "react-router-dom";
import Checkbox from "@/components/ui/Checkbox";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import WorkerAttendanceService from "@/services/WorkerAttendanceService";
import { toast } from "react-toastify";
import "@/pages/employees/css/Employees.css";
import "./WorkerAttendanceForm.css";

const attendanceValues = {
  0.5: "0.5_halfpresent",
  1: "1.0_fullpresent",
  "1.0": "1.0_fullpresent",
  1.5: "1.5_onehalfpresent",
  2: "2.0_doublepresent",
  "2.0": "2.0_doublepresent",
  absent: "absent",
};

const WorkerAttendanceForm = ({ edit = false }) => {
  const { id } = useParams();
  const [recordLoading, setRecordLoading] = useState(edit);
  const [recordError, setRecordError] = useState("");
  const [recordRetry, setRecordRetry] = useState(0);
  // Form states
  const [attendanceInput, setAttendanceInput] = useState([]);
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [selectedSector, setSelectedSector] = useState(null);

  // Supplementary states
  const [workers, setWorkers] = useState([]);
  const [sectors, setSectors] = useState([]);

  // filtering state
  const [fName, setFName] = useState("");
  const [fMobile, setFMobile] = useState("");
  const [attDate, setAttDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [fWorkerType, setFWorkerType] = useState("");

  // UX states
  const [getLoading, setGetLoading] = useState(false);
  const [crLoading, setCrLoading] = useState(false);

  //state workerName disabled
  const [searchPerformed, setSearchPerformed] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (crLoading || recordLoading || recordError) return;
    if (!selectedSector?.value || !dayjs(date).isValid()) {
      toast.error("Choose a sector and a valid attendance date.");
      return;
    }

    // Define valid attendance values
    {
      // Check if all workers have a valid attendance selection
      const validAttendanceOptions = [
        "0.5_halfpresent",
        "1.0_fullpresent",
        "1.5_onehalfpresent",
        "2.0_doublepresent",
        "absent",
      ];

      const isAttendanceValid =
        attendanceInput.length > 0 &&
        attendanceInput.every((detail) =>
          validAttendanceOptions.includes(detail.workAttendance)
        );

      if (!isAttendanceValid) {
        toast.error(
          "Select at least one worker and choose attendance for each worker."
        );
        return; // Prevent submission if validation fails
      }
    }

    setCrLoading(true);
    try {
      const totalPresent = attendanceInput.reduce((sum, detail) => {
        const value =
          detail.workAttendance === "absent"
            ? 0
            : Number(String(detail.workAttendance).split("_")[0]) || 0;
        return sum + value;
      }, 0);
      const totalMeals = attendanceInput.reduce(
        (sum, detail) =>
          sum +
          (Number(detail.breakfast) || 0) +
          (Number(detail.lunch) || 0) +
          (Number(detail.dinner) || 0),
        0
      );
      const payload = {
        sectorId: selectedSector?.value,
        totalMeals,
        totalPresent,
        cwDate: dayjs(date).format("YYYY-MM-DD"),
        paymentStatus: "unpaid",
        status: "pending",
        details: attendanceInput?.map((detail) => ({
          ...detail,
          workerType: detail?.workerType || "",
          workAttendance:
            detail?.workAttendance === "absent"
              ? "absent"
              : (detail?.workAttendance || "").substring(0, 3),
        })),
      };

      const service = new WorkerAttendanceService();
      if (edit) await service.update(id, { ...payload, _method: "PATCH" });
      else await service.create(payload);
      toast.success(`Attendance ${edit ? "updated" : "created"} successfully!`);
      navigate("/worker-attendances");
    } catch (err) {
      console.log(err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Internal server error!";
      toast.error(msg);
    }
    setCrLoading(false);
  }

  async function getSupp() {
    try {
      const secList = await new SectorService().getSecList();
      const secOps = secList?.map((sec) => ({
        value: sec?.id,
        label: sectorLabel(sec),
        code: sec?.sectorCode,
      }));
      setSectors(secOps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupp();
  }, []);

  useEffect(() => {
    if (!edit) return;
    let active = true;
    setRecordLoading(true);
    setRecordError("");
    setAttendanceInput([]);
    new WorkerAttendanceService()
      .getOne(id)
      .then((data) => {
        if (!active) return;
        if (!data) throw new Error("Attendance record was not found.");
        setSelectedSector({
          value: data.sector?.id ?? data.sectorId,
          label: data.sector?.name || "Selected sector",
        });
        const recordedDate = dayjs(data.cwDate).format("YYYY-MM-DD");
        setDate(recordedDate);
        setAttDate(recordedDate);
        setAttendanceInput(
          (data.details || []).map((item) => ({
            conWorkerId: item.contractualWorker?.id ?? item.conWorkerId,
            name: item.contractualWorker?.name ?? item.name,
            workerType:
              item.workerType || item.contractualWorker?.workerType || "",
            breakfast: item.breakfast ?? 0,
            lunch: item.lunch ?? 0,
            dinner: item.dinner ?? 0,
            workAttendance:
              attendanceValues[String(item.workAttendance).toLowerCase()] ||
              "absent",
          }))
        );
      })
      .catch((error) => {
        if (active)
          setRecordError(
            error?.response?.data?.message ||
              error.message ||
              "Unable to load attendance."
          );
      })
      .finally(() => {
        if (active) setRecordLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edit, id, recordRetry]);

  async function getWorkers(date, name, mobile, workerType) {
    setGetLoading(true);
    try {
      const data = await new ContractualWorkerService().getList(
        dayjs(date).format("YYYY-MM-DD"),
        name,
        mobile,
        workerType
      );

      setWorkers(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // const handleSelectWorker = (e, worker) => {
  //   const toAdd = e?.target?.checked;
  //   const workerId = Number(worker?.id);
  //   const targetedWorker = workers?.find(
  //     (worker) => Number(worker?.id) === workerId
  //   );
  //   const temp = {
  //     conWorkerId: workerId,
  //     name: targetedWorker?.name,
  //     workerType: targetedWorker?.workerType,
  //     breakfast: 0,
  //     lunch: 0,
  //     dinner: 0,
  //     workAttendance: "1.0_fullpresent",
  //   };

  //   toAdd
  //     ? setAttendanceInput((prev) =>
  //         prev.some((item) => String(item.conWorkerId) === String(workerId))
  //           ? prev
  //           : [...prev, temp]
  //       )
  //     : setAttendanceInput((prev) =>
  //         prev?.filter(
  //           (worker) => String(worker?.conWorkerId) !== String(workerId)
  //         )
  //       );
  // };

  const handleSelectWorker = (e, worker) => {
    const toAdd = e?.target?.checked;

    if (!edit && toAdd && worker?.isPresent === true) {
      toast.error(
        `${worker?.name} already has attendance on ${dayjs(date).format("DD-MM-YYYY")}.`
      );
      return;
    }

    const workerId = Number(worker?.id);
    const targetedWorker = workers?.find(
      (worker) => Number(worker?.id) === workerId
    );
    const temp = {
      conWorkerId: workerId,
      name: targetedWorker?.name,
      workerType: targetedWorker?.workerType,
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      workAttendance: "1.0_fullpresent",
    };

    toAdd
      ? setAttendanceInput((prev) =>
          prev.some((item) => String(item.conWorkerId) === String(workerId))
            ? prev
            : [...prev, temp]
        )
      : setAttendanceInput((prev) =>
          prev?.filter(
            (worker) => String(worker?.conWorkerId) !== String(workerId)
          )
        );
  };

  const handleSearch = async () => {
    setGetLoading(true);
    //await getWorkers(attDate, fName, fMobile, fWorkerType);
    await getWorkers(date, fName, fMobile, fWorkerType);
    setGetLoading(false);

    setSearchPerformed(true);
  };

  const isWorkerSelected = (workerId) => {
    const targetedWorker = attendanceInput?.find(
      (worker) => String(worker?.conWorkerId) === String(workerId)
    );
    return Boolean(targetedWorker);
  };

  const updateAttendanceInput = (index, newInput) => {
    return attendanceInput.map((detail, i) => {
      if (index === i) {
        return newInput;
      } else {
        return detail;
      }
    });
  };

  const handleChange = (e, index, fieldName) => {
    const newPayload = {
      ...attendanceInput[index],
      [fieldName]: e?.target?.value,
    };

    setAttendanceInput(updateAttendanceInput(index, newPayload));
  };

  const removeAttInput = (idx) => {
    setAttendanceInput((prevInput) =>
      prevInput?.filter((item, i) => i !== idx)
    );
  };

  // const handleDateChange = (date) => {
  //   const selectedDate = Array.isArray(date) ? date[0] : date;
  //   if (!selectedDate) return;
  //   const formattedDate = dayjs(selectedDate).format("YYYY-MM-DD");
  //   setDate(formattedDate);
  //   setAttDate(formattedDate);
  // };

  const handleDateChange = (dates) => {
    const selectedDate = Array.isArray(dates) ? dates[0] : dates;
    if (!selectedDate) return;

    const formattedDate = dayjs(selectedDate).format("YYYY-MM-DD");

    setDate(formattedDate);
    setAttDate(formattedDate);
    setWorkers([]);
    setSearchPerformed(false);
  };

  return (
    <div className="employee-form-page worker-attendance-form-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">WORKER ATTENDANCE</span>
          <h1>{edit ? "Update" : "Create"} Worker Attendance</h1>
          <p>
            Choose a sector and date, then select workers and record attendance.
          </p>
        </div>
        <Link className="employee-button" to="/worker-attendances">
          <span aria-hidden="true">←</span> Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat worker-attendance-form-layout">
        <section className="employee-form-content">
          <header>
            <h2>Worker attendance details</h2>
            <p>
              Choose a sector and date, load workers, then record attendance and
              meals.
            </p>
          </header>
          {recordLoading && <p role="status">Loading attendance…</p>}
          {recordError && (
            <div className="employee-error" role="alert">
              {recordError}
              <button
                type="button"
                onClick={() => setRecordRetry((value) => value + 1)}
              >
                Retry
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <fieldset
              disabled={recordLoading || crLoading || Boolean(recordError)}
            >
              <div>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-5 pt-10">
                  <div className="">
                    <label className="form-label">Sector</label>
                    <ReactSelect
                      className="react-select"
                      classNamePrefix="select"
                      options={sectors}
                      value={selectedSector}
                      onChange={setSelectedSector}
                      required
                    />
                  </div>

                  <div className="">
                    <label className="form-label">Attendance Date</label>
                    <Flatpickr
                      value={date}
                      className="form-control py-2"
                      onChange={(date) => handleDateChange(date)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-1 gap-5 pt-10">
                  <h3>Search and select workers</h3>

                  <div className="worker-attendance-search-panel grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4 my-4">
                    <Textinput
                      label="Name"
                      placeholder="Name"
                      value={fName}
                      onChange={(e) => setFName(e.target.value)}
                    />

                    <Textinput
                      label="Mobile No."
                      placeholder="Mobile No."
                      value={fMobile}
                      onChange={(e) => setFMobile(e.target.value)}
                    />

                    <Select
                      value={fWorkerType}
                      onChange={(e) => setFWorkerType(e.target.value)}
                      label="Select Worker Type"
                      placeholder="Worker Type"
                      options={[
                        "Construction",
                        "Plumbing",
                        "Cleaning",
                        "Woodwork",
                        "Maintence",
                        "Fertilizer Labour",
                        "Painter",
                      ].map((item) => ({
                        value: item?.toLowerCase(),
                        label: item,
                      }))}
                    />

                    <div className="">
                      <label className="form-label">Attendance Date</label>
                      <Flatpickr
                        value={attDate}
                        className="form-control py-2"
                        onChange={(dates) => {
                          if (dates[0])
                            setAttDate(dayjs(dates[0]).format("YYYY-MM-DD"));
                        }}
                      />
                    </div>

                    <div className="flex items-end">
                      <Button
                        type="button"
                        className="btn btn-primary btn-sm"
                        isLoading={getLoading}
                        disabled={getLoading || !fWorkerType || !attDate}
                        onClick={handleSearch}
                      >
                        Search
                      </Button>
                    </div>
                  </div>

                  <div className="worker-attendance-picker p-4 grid grid-cols-1 md:grid-cols-3 max-h-[300px] overflow-y-auto">
                    {workers?.map((worker, i) => (
                      <Checkbox
                        value={isWorkerSelected(worker?.id)}
                        label={`(${worker?.conWorkerId}) ${worker?.name} ${
                          worker?.isPresent ? " - P" : ""
                        }`}
                        onChange={(e) => handleSelectWorker(e, worker)}
                        key={i}
                        // disabled={!searchPerformed}
                        disabled={
                          !searchPerformed ||
                          (!edit && worker?.isPresent === true)
                        }
                      />
                    ))}
                  </div>

                  <div className="">
                    <div className="worker-attendance-table-header bg-blue-500 text-white py-2 px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 rounded-md">
                      <p>Worker</p>
                      <p>Worker Type</p>
                      <p>Attendance</p>
                      <p>Breakfast</p>
                      <p>Lunch</p>
                      <p>Dinner</p>
                      <p>Action</p>
                    </div>
                    {attendanceInput?.map((detail, i) => (
                      <div
                        key={detail.conWorkerId}
                        className="py-2 px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7"
                      >
                        <div>{detail?.name}</div>
                        <div>{detail?.workerType}</div>
                        <Select
                          placeholder="Attendance"
                          options={[
                            {
                              label: "Select Attendance",
                              value: "select_attendance",
                              disabled: true,
                            }, // Placeholder option
                            {
                              label: "0.5 Half Present",
                              value: "0.5_halfpresent",
                            },
                            {
                              label: "1.0 Full Present",
                              value: "1.0_fullpresent",
                            },
                            {
                              label: "1.5 One Half Present",
                              value: "1.5_onehalfpresent",
                            },
                            {
                              label: "2.0 Double Present",
                              value: "2.0_doublepresent",
                            },
                            { label: "Absent", value: "absent" },
                          ]}
                          value={detail?.workAttendance}
                          onChange={(e) => handleChange(e, i, "workAttendance")}
                        />

                        <Textinput
                          placeholder="Breakfast"
                          type="number"
                          value={detail?.breakfast}
                          onChange={(e) => handleChange(e, i, "breakfast")}
                        />
                        <Textinput
                          placeholder="Lunch"
                          value={detail?.lunch}
                          type="number"
                          onChange={(e) => handleChange(e, i, "lunch")}
                        />
                        <Textinput
                          placeholder="Dinner"
                          type="number"
                          value={detail?.dinner}
                          onChange={(e) => handleChange(e, i, "dinner")}
                        />
                        <div className="flex justify-center items-start">
                          <Button
                            type="button"
                            className="btn-sm btn-danger"
                            onClick={() => removeAttInput(i)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="worker-attendance-submit-row mt-10">
                <Button
                  text={edit ? "Update attendance" : "Save attendance"}
                  className="employee-button primary"
                  isLoading={crLoading}
                  disabled={crLoading}
                  type="submit"
                />
              </div>
            </fieldset>
          </form>
        </section>
      </div>
    </div>
  );
};

export default WorkerAttendanceForm;
