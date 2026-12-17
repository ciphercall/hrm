<?php

return [
    'service_token' => env('INTEGRATION_SERVICE_TOKEN', ''),
    'service_user_id' => env('INTEGRATION_SERVICE_USER_ID'),

    // Base URL of the ZKTeco companion backend. The mobile punch mirror posts one
    // attendance day to <base>/api/v1/integration/mobile-attendance-day. The
    // per-punch job sends service_token only when configured; the retry sweep
    // additionally requires it (an empty service_token disables the sweep).
    'zkteco_base_url' => env('INTEGRATION_ZKTECO_BASE_URL', 'https://attendance.ciphercall.dev'),

    // Server-to-server timeout for the team-attendance overlay read. Must outlast
    // ZKTeco's own team_grid_timeout (30s default) so a full roster can finish.
    'team_attendance_overlay_timeout' => (int) env('INTEGRATION_TEAM_ATTENDANCE_OVERLAY_TIMEOUT', 40),

    // Employee lifecycle → devices. On approve/terminate this app posts one event
    // to <zkteco_base_url>/api/v1/integration/employee-device-sync; the device
    // app fans it out and returns a per-device report for the toast. A failed
    // post stays in employee_device_sync_events and the cron sweep resends it.
    'device_sync_enabled' => (bool) env('INTEGRATION_DEVICE_SYNC_ENABLED', true),
    'device_sync_timeout' => (int) env('INTEGRATION_DEVICE_SYNC_TIMEOUT', 5),
    'device_sync_max_attempts' => (int) env('INTEGRATION_DEVICE_SYNC_MAX_ATTEMPTS', 5),
    'device_sync_expire_hours' => (int) env('INTEGRATION_DEVICE_SYNC_EXPIRE_HOURS', 24),

    'public_master_data' => env('INTEGRATION_PUBLIC_MASTER_DATA', true),
    'public_master_data_route_names' => [
        'getApprovedSectors',
        'integration.getSectorList',
        'getEmployeeListSearchinfo',
        'getEmployeeList',
        // The approved employee-facility list is the authoritative roster the
        // ZKTeco companion app mirrors (it replaced getEmployeeList as the sync
        // source). Read-only; the deployment has no service token provisioned.
        'integration.empfacility.index',
        'integration.zkteco.resolvePin',
        // Punch reads for the ZKTeco BFF. The Android app writes self punches to
        // HRM, so without these the companion app can only ever see terminal
        // punches. Both routes are read-only and scoped to the employee ids the
        // caller is allowed to see; move them behind the service token
        // (INTEGRATION_SERVICE_TOKEN) once one is provisioned on both sides.
        'integration.attendanceRequestsBulk',
        // The ZKTeco companion app resolves a PIN and reads the shift window in
        // the same device-bound flow; remove this line to require a token.
        'integration.employeeShiftWindow',
        'integration.employeeShiftWindowsBulk',
    ],
];
