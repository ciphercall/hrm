<?php

/*
|--------------------------------------------------------------------------
| Attendance window, GPS and time trust settings
|--------------------------------------------------------------------------
|
| Every rule that decides whether an Android punch is accepted lives here so
| HR can tune a deployment without a code change. Terminal (ZKTeco) punches are
| never refused by these values: they are only *marked* late / outside window.
|
*/

return [

    // Minutes after the shift start during which a self check-in is accepted.
    'checkin_grace_minutes' => (int) env('ATTENDANCE_CHECKIN_GRACE_MINUTES', 15),

    // Minutes after the shift end during which a self check-out is accepted.
    'checkout_grace_minutes' => (int) env('ATTENDANCE_CHECKOUT_GRACE_MINUTES', 15),

    // Horizontal accuracy (metres) an Android GPS fix must reach to be trusted.
    'max_gps_accuracy_meters' => (float) env('ATTENDANCE_MAX_GPS_ACCURACY_METERS', 100),

    // How old a GPS fix may be at the moment the punch is submitted.
    'max_punch_gps_age_seconds' => (int) env('ATTENDANCE_MAX_PUNCH_GPS_AGE_SECONDS', 120),

    // Allowed difference between the device's internet-derived clock and ours.
    'max_device_time_drift_seconds' => (int) env('ATTENDANCE_MAX_DEVICE_TIME_DRIFT_SECONDS', 120),

    // false = log an outside-window Android punch but still accept it.
    'strict_shift_window' => (bool) env('ATTENDANCE_STRICT_SHIFT_WINDOW', true),

    // How long a computed internet-time offset may be reused.
    'internet_time_cache_seconds' => (int) env('ATTENDANCE_INTERNET_TIME_CACHE_SECONDS', 300),

    /*
    |----------------------------------------------------------------------
    | Punch authority (mobile self punches only)
    |----------------------------------------------------------------------
    |
    | The app derives the punch instant from internet time and sends it as
    | `client_internet_time` + `requestedInTime`/`requestedOutTime`. These rules
    | make the server the final authority so a stale or modified APK cannot
    | write a punch for another day.
    |
    */

    // Reject a self punch that carries no client_internet_time, instead of
    // skipping the drift check (the old fail-open behaviour).
    'require_client_time' => (bool) env('ATTENDANCE_REQUIRE_CLIENT_TIME', true),

    // How far in the past a punch timestamp may be and still be accepted.
    // 0 disables the age check. Defaults to a full shift plus slack.
    'max_punch_age_minutes' => (int) env('ATTENDANCE_MAX_PUNCH_AGE_MINUTES', 720),

    // How far in the future a punch timestamp may be (device clock skew).
    'max_future_skew_seconds' => (int) env('ATTENDANCE_MAX_FUTURE_SKEW_SECONDS', 120),

    // Minimum Android build accepted for a self punch. 0 disables the gate.
    'min_app_version_code' => (int) env('ATTENDANCE_MIN_APP_VERSION_CODE', 0),
    'min_app_version_name' => (string) env('ATTENDANCE_MIN_APP_VERSION_NAME', ''),

    // Roles allowed to submit a past-day correction (comma separated role
    // names). Empty = nobody; HR corrections go through the SPA workflow.
    'allow_past_date_roles' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('ATTENDANCE_ALLOW_PAST_DATE_ROLES', ''))
    ))),

];
