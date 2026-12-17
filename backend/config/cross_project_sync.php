<?php

return [
    'enabled' => filter_var(env('CROSS_PROJECT_SYNC_ENABLED', true), FILTER_VALIDATE_BOOLEAN),

    'sales' => [
        'base_url' => env('SALES_API_BASE_URL', 'https://sales.ciphercall.dev'),
        'timeout' => (int) env('SALES_API_TIMEOUT', 30),
        'token' => env('SALES_API_TOKEN'),

        // Shared secret for the sales app's /api/integration/* surface. Must
        // equal SALES_INTEGRATION_TOKEN in the sales backend. This is what
        // lets HRM read sales data on behalf of a mobile user who has no sales
        // account at all — see docs/MOBILE_SALES_POS_PROXY.md.
        'integration_token' => env('SALES_INTEGRATION_TOKEN'),
    ],

    'scm' => [
        'base_url' => env('SCM_API_BASE_URL', 'https://scm.ciphercall.dev'),
        'timeout' => (int) env('SCM_API_TIMEOUT', 30),
        'token' => env('SCM_API_TOKEN'),
    ],
];
