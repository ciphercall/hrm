import GenerateHeader from "./GenerateHeader";
import GenerateTable from "./GenerateTable";

class GenerateMap {
  constructor(attendance = []) {
    this.attendance = attendance;
  }

  generateFake() {
    const employees = [
      { empId: 1, empName: "Nabil" },
      { empId: 2, empName: "Jason" },
      { empId: 3, empName: "Ador" },
      { empId: 4, empName: "Bruce" },
    ];

    const attendanceTypes = ["Present", "Absent", "Holiday", "Leave"];

    function getRandomEmployees() {
      const numOfEmployees = Math.floor(Math.random() * 2) + 3; // Random number between 3 and 4
      const randomIndexes = Array.from({ length: numOfEmployees }, () =>
        Math.floor(Math.random() * employees.length)
      );
      return employees
        .filter((_, i) => randomIndexes.includes(i))
        .slice(0, numOfEmployees);
    }

    function assignAttendanceTypes(employees) {
      return employees.map((employee) => ({
        ...employee,
        attendanceType:
          attendanceTypes[Math.floor(Math.random() * attendanceTypes.length)],
      }));
    }

    const data = Array.from({ length: 30 }, () => {
      const randomEmployees = getRandomEmployees();
      const employeesWithAttendanceTypes =
        assignAttendanceTypes(randomEmployees);
      return {
        sectorId: 1,
        date: 0,
        status: "approved",
        attendanceDetails: employeesWithAttendanceTypes,
      };
    });

    const result = data?.map((item, i) => ({ ...item, date: i + 1 }));

    this.attendance = result;
    return this;
  }

  generateMap(isTest = false) {
    // Get all the unique employees
    const allEmployees = {};

    this.attendance?.forEach((att) => {
      const details = att?.attendanceDetails; // array
      const hisKey = att?.date;

      details?.forEach((det) => {
        const ref = det?.empId;
        const mapKey = hisKey; // key for the history map, this is the date of the attendance object

        if (allEmployees[ref]?.empId) {
          // if employee is in the map
          // push the attendance type in the map entry's history array
          allEmployees[ref].history[mapKey] = `${
            det?.attendanceType?.length > 0 ? det?.attendanceType[0] : ""
          }`;
        } else {
          // Employee does not exist in the map
          allEmployees[ref] = {
            empId: det?.empId,
            empName: det?.empName,
            history: {
              [mapKey]:
                det?.attendanceType?.length > 0 ? det?.attendanceType[0] : null,
            },
          };
        }
      });
    });

    return new GenerateTable(allEmployees, isTest);
  }

  generateColumns() {
    const columns = this.attendance?.map((att) => att?.date);
    const header = new GenerateHeader(columns);
    return header.columns;
  }
}

export default GenerateMap;
