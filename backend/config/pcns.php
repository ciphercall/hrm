<?php

return [
    /*
    |--------------------------------------------------------------------------
    | PCNS notification hub (isolated per project instance)
    |--------------------------------------------------------------------------
    | The HRM app talks to its own PCNS Hub. Every event_key / route_key is
    | prefixed with `app`, so the same code runs against the office instance
    | (`hrm`) and the generalized instance (`hrm_demo`). Permissions never
    | carry the prefix (`leave.submitted.notify`, `notification.manage`).
    */
    'enabled' => (bool) env('PCNS_ENABLED', false),
    'sandbox' => (bool) env('PCNS_SANDBOX', true),
    'app' => env('PCNS_APP_CODE', 'hrm_demo'),
    'url' => env('PCNS_URL', 'http://127.0.0.1:8001'),
    'key' => env('PCNS_KEY_ID'),
    'secret' => env('PCNS_SECRET'),
    'reverb_url' => env('PCNS_REVERB_URL'),
    'reverb_key' => env('PCNS_REVERB_KEY'),
    'origin' => env('PCNS_FRONTEND_ORIGIN', 'http://127.0.0.1:5173'),
    'allow_http' => (bool) env('PCNS_ALLOW_HTTP', false),

    // Laravel 8 has no everyFiveSeconds() scheduler, so pcns:dispatch runs every
    // minute and Outbox::emit additionally attempts one immediate delivery right
    // after the business transaction commits (never inside it).
    'dispatch_after_commit' => (bool) env('PCNS_DISPATCH_AFTER_COMMIT', true),

    // Detector windows (days) for the two scan-based events.
    'document_window_days' => (int) env('PCNS_DOCUMENT_WINDOW_DAYS', 30),
    'probation_window_days' => (int) env('PCNS_PROBATION_WINDOW_DAYS', 30),

    // Upper bound of payroll rows one bulk approval may announce.
    'bulk_emit_limit' => (int) env('PCNS_BULK_EMIT_LIMIT', 200),
];
