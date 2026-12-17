import test from "node:test";
import assert from "node:assert/strict";
import {
  applyZkPunches,
  BIOMETRIC_METHOD_LABELS,
  formatCoords,
  integrityFlagEntries,
  meditationValue,
  mergeWriteRows,
  outsideShiftWindow,
  punchDeviceLabel,
  punchMarkers,
  punchSources,
  punchTime,
  shiftWindow,
  withMeditationMirror,
} from "../src/pages/attendance/attendanceWriteMerge.js";

const zkPayload = [
  {
    employee_id: 101,
    emp_id: "emp-101",
    attendance: [
      {
        date: "2026-10-08",
        request_type_label: "Self Punch",
        device_type: "android",
        device_identifier: "android-abc",
        check_in: {
          time: "2026-10-08 09:02:13",
          lat: 23.8103,
          lng: 90.4125,
          address: "Gulshan, Dhaka",
        },
        check_out: {
          time: "2026-10-08 18:05:44",
          lat: null,
          lng: null,
          address: null,
        },
      },
    ],
  },
];

test("punch times format to HH:mm and tolerate empty values", () => {
  assert.equal(punchTime("2026-10-08 09:02:13"), "09:02");
  assert.equal(punchTime("2026-10-08T18:05:44"), "18:05");
  assert.equal(punchTime(null), "");
  assert.equal(punchTime("not-a-time"), "");
  assert.equal(formatCoords(23.8103, null), "23.8103");
  assert.equal(formatCoords(null, null), "");
});

test("zkteco punches fill blank times and mark presence with device and location", () => {
  const rows = mergeWriteRows({
    employees: [
      {
        empId: "emp-101",
        employeeId: 101,
        empName: "John",
        isOnLeave: false,
        leaveTypeId: "",
      },
    ],
    storedRows: [],
    zkEmployees: zkPayload,
    date: "2026-10-08",
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].inTime, "09:02");
  assert.equal(rows[0].outTime, "18:05");
  assert.equal(rows[0].attendanceType, "Present");
  assert.equal(rows[0].zk.device, "android · android-abc");
  assert.equal(rows[0].zk.deviceLabel, "Android · android-abc");
  assert.deepEqual(rows[0].zk.sources, {
    zkteco: false,
    android: true,
    biometricMethod: "",
  });
  assert.deepEqual(rows[0].zk.inLocation, {
    address: "Gulshan, Dhaka",
    coords: "23.8103, 90.4125",
    lat: 23.8103,
    lng: 90.4125,
  });
  assert.equal(rows[0].zk.outLocation, null);
});

test("saved values win and zkteco only fills the blanks", () => {
  const rows = mergeWriteRows({
    employees: [
      {
        empId: "emp-101",
        employeeId: 101,
        empName: "John",
        isOnLeave: false,
        leaveTypeId: "",
      },
    ],
    storedRows: [
      {
        empId: "emp-101",
        employeeId: 101,
        empName: "John",
        inTime: "08:30",
        outTime: "",
        overTime: "2",
        attendanceType: "Present",
        meditation: "Present",
        leaveTypeId: "",
      },
    ],
    zkEmployees: zkPayload,
    date: "2026-10-08",
  });

  assert.equal(rows[0].inTime, "08:30");
  assert.equal(rows[0].outTime, "18:05");
  assert.equal(rows[0].attendanceType, "Present");
  assert.equal(rows[0].overTime, "2");
  assert.equal(rows[0].meditation, "Present");
});

test("no-punch defaults to present unless holiday or leave applies", () => {
  const idle = {
    empId: "emp-201",
    employeeId: 201,
    empName: "No Punch",
    isOnLeave: false,
    leaveTypeId: "",
  };
  const onLeave = {
    empId: "emp-203",
    employeeId: 203,
    empName: "Leave",
    isOnLeave: true,
    leaveTypeId: 7,
  };

  const absentRows = mergeWriteRows({
    employees: [idle],
    storedRows: [],
    zkEmployees: [],
    date: "2026-10-08",
  });
  assert.equal(absentRows[0].attendanceType, "Present");

  const holidayRows = mergeWriteRows({
    employees: [idle],
    storedRows: [],
    zkEmployees: [],
    date: "2026-10-08",
    isHoliday: true,
  });
  assert.equal(holidayRows[0].attendanceType, "Holiday");

  const leaveRows = mergeWriteRows({
    employees: [onLeave],
    storedRows: [],
    zkEmployees: [],
    date: "2026-10-08",
  });
  assert.equal(leaveRows[0].attendanceType, "Leave");
  assert.equal(leaveRows[0].leaveTypeId, "7");
});

test("a zkteco punch pre-fills present even on a holiday", () => {
  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-101", employeeId: 101, empName: "John", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zkPayload,
    date: "2026-10-08",
    isHoliday: true,
  });

  assert.equal(rows[0].attendanceType, "Present");
});

test("employee matching falls back from employee_id to emp_id", () => {
  const zk = [
    {
      employee_id: 999,
      emp_id: "emp-777",
      attendance: [
        {
          date: "2026-10-08",
          check_in: { time: "2026-10-08 08:00:00" },
          check_out: { time: "2026-10-08 16:00:00" },
        },
      ],
    },
  ];

  const rows = mergeWriteRows({
    employees: [
      {
        empId: "EMP-777",
        employeeId: 777,
        empName: "Fallback",
        isOnLeave: false,
      },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });

  assert.equal(rows[0].inTime, "08:00");
  assert.equal(rows[0].outTime, "16:00");
});

test("missing check-in keeps the in time blank while check-out fills", () => {
  const zk = [
    {
      employee_id: 5,
      emp_id: "emp-5",
      attendance: [
        {
          date: "2026-10-08",
          check_in: null,
          check_out: { time: "2026-10-08 17:00:00" },
        },
      ],
    },
  ];

  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-5", employeeId: 5, empName: "Half", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });

  assert.equal(rows[0].inTime, "");
  assert.equal(rows[0].outTime, "17:00");
  assert.equal(rows[0].attendanceType, "Present");
});

test("refresh from zkteco overwrites punched rows and leaves the rest alone", () => {
  const refreshed = applyZkPunches([
    {
      empId: "emp-101",
      inTime: "08:30",
      outTime: "",
      attendanceType: "Absent",
      zk: { hasPunch: true, inTime: "09:02", outTime: "18:05" },
    },
    {
      empId: "emp-202",
      inTime: "",
      outTime: "",
      attendanceType: "Holiday",
      zk: null,
    },
  ]);

  assert.equal(refreshed[0].inTime, "09:02");
  assert.equal(refreshed[0].outTime, "18:05");
  assert.equal(refreshed[0].attendanceType, "Present");
  assert.equal(refreshed[1].attendanceType, "Holiday");
});

test("empty meditation saved as boolean false renders as not set", () => {
  assert.equal(meditationValue(false), "");
  assert.equal(meditationValue("false"), "");
  assert.equal(meditationValue("Present"), "Present");
  assert.equal(meditationValue(undefined), "");

  // An unset meditation now mirrors the derived attendance type (Present here).
  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-1", employeeId: 1, empName: "A", isOnLeave: false },
    ],
    storedRows: [{ empId: "emp-1", employeeId: 1, meditation: false }],
    zkEmployees: [],
    date: "2026-10-08",
  });

  assert.equal(rows[0].meditation, "Present");
});

test("meditation mirrors attendance by default and keeps explicit choices", () => {
  const present = mergeWriteRows({
    employees: [
      { empId: "emp-101", employeeId: 101, empName: "John", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zkPayload,
    date: "2026-10-08",
  });
  assert.equal(present[0].meditation, "Present");

  const unpunched = mergeWriteRows({
    employees: [
      {
        empId: "emp-201",
        employeeId: 201,
        empName: "No Punch",
        isOnLeave: false,
      },
    ],
    storedRows: [],
    zkEmployees: [],
    date: "2026-10-08",
  });
  assert.equal(unpunched[0].meditation, "Present");

  const explicit = mergeWriteRows({
    employees: [
      {
        empId: "emp-201",
        employeeId: 201,
        empName: "No Punch",
        isOnLeave: false,
      },
    ],
    storedRows: [
      {
        empId: "emp-201",
        employeeId: 201,
        attendanceType: "Absent",
        meditation: "Authorized Absence",
      },
    ],
    zkEmployees: [],
    date: "2026-10-08",
  });
  assert.equal(explicit[0].meditation, "Authorized Absence");

  const holiday = mergeWriteRows({
    employees: [
      {
        empId: "emp-201",
        employeeId: 201,
        empName: "No Punch",
        isOnLeave: false,
      },
    ],
    storedRows: [],
    zkEmployees: [],
    date: "2026-10-08",
    isHoliday: true,
  });
  assert.equal(holiday[0].meditation, "");
});

test("changing attendance mirrors meditation unless it was set explicitly", () => {
  assert.deepEqual(
    withMeditationMirror(
      { _index: 0, attendanceType: "Present", meditation: "Present" },
      "Absent"
    ),
    { _index: 0, attendanceType: "Absent", meditation: "Absent" }
  );
  assert.deepEqual(
    withMeditationMirror(
      { _index: 0, attendanceType: "", meditation: "" },
      "Present"
    ),
    { _index: 0, attendanceType: "Present", meditation: "Present" }
  );
  assert.deepEqual(
    withMeditationMirror(
      { _index: 0, attendanceType: "Absent", meditation: "Authorized Absence" },
      "Present"
    ),
    { _index: 0, attendanceType: "Present", meditation: "Authorized Absence" }
  );
  assert.deepEqual(
    withMeditationMirror(
      { _index: 0, attendanceType: "Present", meditation: "Present" },
      "Holiday"
    ),
    { _index: 0, attendanceType: "Holiday", meditation: "Present" }
  );
});

test("punch sources classify zkteco machine, android app and mixed days", () => {
  assert.deepEqual(
    punchSources({ device_type: "zkteco", request_type: "zkteco_daily_span" }),
    { zkteco: true, android: false, biometricMethod: "" }
  );
  assert.deepEqual(
    punchSources({ device_type: "android", request_type: "self_punch" }),
    { zkteco: false, android: true, biometricMethod: "" }
  );
  assert.deepEqual(
    punchSources({ device_type: "MIXED", request_type: "zkteco_daily_span" }),
    { zkteco: true, android: true, biometricMethod: "" }
  );
  assert.deepEqual(punchSources(null), {
    zkteco: false,
    android: false,
    biometricMethod: "",
  });
});

test("legacy rows without device_type fall back to the request type", () => {
  assert.deepEqual(punchSources({ request_type: "zkteco_daily_span" }), {
    zkteco: true,
    android: false,
    biometricMethod: "",
  });
  assert.deepEqual(punchSources({ request_type: "self_punch" }), {
    zkteco: false,
    android: true,
    biometricMethod: "",
  });
  assert.deepEqual(punchSources({ request_type: "manual_attendance" }), {
    zkteco: false,
    android: true,
    biometricMethod: "",
  });
  assert.deepEqual(punchSources({ request_type: "punch_correction" }), {
    zkteco: false,
    android: true,
    biometricMethod: "",
  });
  assert.deepEqual(punchSources({ request_type: "" }), {
    zkteco: false,
    android: false,
    biometricMethod: "",
  });
});

test("device labels use the friendly device type and keep the machine serial on mixed days", () => {
  assert.equal(
    punchDeviceLabel({
      device_type: "zkteco",
      device_identifier: "VGU6252409",
    }),
    "ZKTeco · VGU6252409"
  );
  assert.equal(
    punchDeviceLabel({
      device_type: "android",
      device_identifier: "android-abc",
    }),
    "Android · android-abc"
  );
  assert.equal(
    punchDeviceLabel({ device_type: "mixed", device_identifier: "VGU6252409" }),
    "ZKTeco + Android · VGU6252409"
  );
  assert.equal(punchDeviceLabel({ request_type_label: "Manual" }), "Manual");

  const zk = [
    {
      employee_id: 77,
      emp_id: "emp-77",
      attendance: [
        {
          date: "2026-10-08",
          request_type: "zkteco_daily_span",
          device_type: "mixed",
          device_identifier: "VGU6252409",
          check_in: {
            time: "2026-10-08 08:45:00",
            address: "Gulshan, Dhaka",
            lat: 23.8103,
            lng: 90.4125,
          },
          check_out: {
            time: "2026-10-08 17:30:00",
            lat: null,
            lng: null,
            address: null,
          },
        },
      ],
    },
  ];

  const rows = mergeWriteRows({
    employees: [
      {
        empId: "emp-77",
        employeeId: 77,
        empName: "Mixed Day",
        isOnLeave: false,
      },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });

  assert.deepEqual(rows[0].zk.sources, {
    zkteco: true,
    android: true,
    biometricMethod: "",
  });
  assert.equal(rows[0].zk.deviceLabel, "ZKTeco + Android · VGU6252409");
  assert.equal(rows[0].zk.device, "mixed · VGU6252409");
  assert.deepEqual(rows[0].zk.inLocation, {
    address: "Gulshan, Dhaka",
    coords: "23.8103, 90.4125",
    lat: 23.8103,
    lng: 90.4125,
  });
  assert.equal(rows[0].zk.outLocation, null);
});

test("biometric punch method is reported separately from the device type", () => {
  assert.deepEqual(BIOMETRIC_METHOD_LABELS, {
    face: "Face",
    fingerprint: "Fingerprint",
  });
  assert.deepEqual(
    punchSources({
      device_type: "android",
      requested_in_biometric_method: "fingerprint",
      requested_out_biometric_method: "fingerprint",
    }),
    { zkteco: false, android: true, biometricMethod: "fingerprint" }
  );
  assert.deepEqual(
    punchSources({
      device_type: "android",
      requested_in_biometric_method: null,
      requested_out_biometric_method: "face",
    }),
    { zkteco: false, android: true, biometricMethod: "face" }
  );
  // camelCase snapshots and an unsupported method value
  assert.equal(
    punchSources({ requestedInBiometricMethod: "FACE" }).biometricMethod,
    "face"
  );
  assert.equal(
    punchSources({ requestedInBiometricMethod: "voice" }).biometricMethod,
    ""
  );
  // the punch method never adds a new device type
  const sources = punchSources({
    device_type: "android",
    requested_in_biometric_method: "face",
  });
  assert.deepEqual(Object.keys(sources).sort(), [
    "android",
    "biometricMethod",
    "zkteco",
  ]);

  const zk = [
    {
      employee_id: 88,
      emp_id: "emp-88",
      attendance: [
        {
          date: "2026-10-08",
          request_type: "self_punch",
          device_type: "android",
          requested_in_biometric_method: "face",
          requested_out_biometric_method: "fingerprint",
          check_in: { time: "2026-10-08 09:00:00" },
          check_out: { time: "2026-10-08 17:00:00" },
        },
      ],
    },
  ];
  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-88", employeeId: 88, empName: "Bio", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });
  assert.equal(rows[0].zk.sources.biometricMethod, "face");
  assert.equal(rows[0].zk.sources.android, true);
});

test("integrity markers are mapped onto the merged punch object", () => {
  const zk = [
    {
      employee_id: 301,
      emp_id: "emp-301",
      attendance: [
        {
          date: "2026-10-08",
          request_type: "self_punch",
          device_type: "android",
          lateMinutes: 12,
          outsideWindow: true,
          timeSource: "internet",
          gpsAccuracyMeters: 12,
          integrityFlags: {
            device_time_drift_seconds: 12,
            shift_state: "no_shift",
          },
          check_in: { time: "2026-10-08 09:32:00" },
          check_out: null,
        },
      ],
    },
  ];
  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-301", employeeId: 301, empName: "Late", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });

  assert.equal(rows[0].zk.lateMinutes, 12);
  assert.equal(rows[0].zk.outsideWindow, true);
  assert.equal(rows[0].zk.timeSource, "internet");
  assert.equal(rows[0].zk.gpsAccuracyMeters, 12);
  assert.deepEqual(rows[0].zk.integrityFlags, {
    device_time_drift_seconds: 12,
    shift_state: "no_shift",
  });
});

test("markers absent from the payload stay empty instead of being recomputed", () => {
  const zk = [
    {
      employee_id: 302,
      emp_id: "emp-302",
      attendance: [
        {
          date: "2026-10-08",
          device_type: "zkteco",
          // 11:00 is well past a 09:00 shift, yet the backend sent no markers.
          check_in: { time: "2026-10-08 11:00:00" },
          check_out: { time: "2026-10-08 12:00:00" },
        },
      ],
    },
  ];
  const rows = mergeWriteRows({
    employees: [
      { empId: "emp-302", employeeId: 302, empName: "Bare", isOnLeave: false },
    ],
    storedRows: [],
    zkEmployees: zk,
    date: "2026-10-08",
  });

  assert.deepEqual(
    {
      lateMinutes: rows[0].zk.lateMinutes,
      outsideWindow: rows[0].zk.outsideWindow,
      timeSource: rows[0].zk.timeSource,
      gpsAccuracyMeters: rows[0].zk.gpsAccuracyMeters,
      integrityFlags: rows[0].zk.integrityFlags,
    },
    {
      lateMinutes: null,
      outsideWindow: false,
      timeSource: null,
      gpsAccuracyMeters: null,
      integrityFlags: null,
    }
  );
  assert.deepEqual(punchMarkers(null), {
    lateMinutes: null,
    outsideWindow: false,
    timeSource: null,
    gpsAccuracyMeters: null,
    integrityFlags: null,
  });
});

test("punch markers tolerate snake_case payloads and keep zero minutes", () => {
  assert.deepEqual(
    punchMarkers({
      late_minutes: 0,
      outside_window: "false",
      time_source: "terminal",
      gps_accuracy_meters: "8.4",
      integrity_flags: { gps_mock: true },
    }),
    {
      lateMinutes: 0,
      outsideWindow: false,
      timeSource: "terminal",
      gpsAccuracyMeters: 8.4,
      integrityFlags: { gps_mock: true },
    }
  );
  assert.equal(punchMarkers({ outside_window: "true" }).outsideWindow, true);
  assert.equal(punchMarkers({ lateMinutes: "nope" }).lateMinutes, null);
  assert.equal(punchMarkers({ integrityFlags: {} }).integrityFlags, null);
  assert.equal(punchMarkers({ integrityFlags: null }).integrityFlags, null);
});

test("integrity flag entries expose readable labels for tooltips", () => {
  assert.deepEqual(integrityFlagEntries(null), []);
  assert.deepEqual(integrityFlagEntries([]), []);
  assert.deepEqual(
    integrityFlagEntries({ device_time_drift_seconds: 12, shift_state: null }),
    [
      {
        key: "device_time_drift_seconds",
        label: "Device Time Drift Seconds",
        value: "12",
      },
      { key: "shift_state", label: "Shift State", value: "" },
    ]
  );
});

test("shift windows resolve from the row shift or the shift list", () => {
  assert.equal(shiftWindow({}), null);
  assert.equal(shiftWindow({ shiftId: 3 }, []), null);
  assert.deepEqual(
    shiftWindow({ shiftId: 3 }, [
      { id: 3, startTime: "08:00:00", endTime: "17:00:00" },
    ]),
    { start: "08:00", end: "17:00", graceMinutes: 0 }
  );
  assert.deepEqual(
    shiftWindow({
      shiftId: 4,
      shift: {
        id: 4,
        start_time: "09:30",
        end_time: "18:00",
        grace_minutes: 10,
      },
    }),
    { start: "09:30", end: "18:00", graceMinutes: 10 }
  );
});

test("entered times outside start/end plus grace warn without blocking", () => {
  const window = { start: "08:00", end: "17:00", graceMinutes: 10 };
  assert.equal(outsideShiftWindow("07:49", window), true);
  assert.equal(outsideShiftWindow("07:55", window), false);
  assert.equal(outsideShiftWindow("08:00", window), false);
  assert.equal(outsideShiftWindow("17:05", window), false);
  assert.equal(outsideShiftWindow("17:11", window), true);
  assert.equal(outsideShiftWindow("", window), false);
  assert.equal(outsideShiftWindow("08:00", null), false);

  const overnight = { start: "22:00", end: "06:00", graceMinutes: 0 };
  assert.equal(outsideShiftWindow("23:30", overnight), false);
  assert.equal(outsideShiftWindow("02:00", overnight), false);
  assert.equal(outsideShiftWindow("08:00", overnight), true);
});
