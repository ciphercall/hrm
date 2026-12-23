<?php

return [
    /*
    |--------------------------------------------------------------------------
    | PCNS notifications (embedded in this project; no external Hub)
    |--------------------------------------------------------------------------
    | Notifications are materialised directly into pcns_notifications inside
    | the emitting business transaction. Every event_key / route_key is
    | prefixed with `app`, so the same code runs against the office instance
    | (`hrm`) and the generalized instance (`hrm_demo`). Permissions never
    | carry the prefix (`leave.submitted.notify`, `notification.manage`).
    | Realtime is polling-only: Laravel 8 cannot run laravel/reverb.
    */
    'enabled' => (bool) env('PCNS_ENABLED', false),
    'sandbox' => (bool) env('PCNS_SANDBOX', true),
    'app' => env('PCNS_APP_CODE', 'hrm'),
    'origin' => env('PCNS_FRONTEND_ORIGIN', 'http://127.0.0.1:5173'),

    // Detector windows (days) for the two scan-based events.
    'document_window_days' => (int) env('PCNS_DOCUMENT_WINDOW_DAYS', 30),
    'probation_window_days' => (int) env('PCNS_PROBATION_WINDOW_DAYS', 30),

    // Upper bound of payroll rows one bulk approval may announce.
    'bulk_emit_limit' => (int) env('PCNS_BULK_EMIT_LIMIT', 200),
];
