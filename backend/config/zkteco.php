<?php

return [
    /*
    |--------------------------------------------------------------------------
    | ZKTeco ADMS / Security PUSH Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for the ZKTeco Security PUSH protocol (v3.1.2).
    | The initialization response is built in AdmsController::handleCdataGet().
    |
    */
    'iclock' => [
        /*
         * Commands to send via GET /iclock/service/control (Security PUSH).
         * Format: 'C:{CMDID}:COMMAND_DESC COMMAND_DETAIL'
         * Placeholders: {CMDID} auto-replaced, {SN} replaced with device serial.
         *
         * Examples:
         *   'C:{CMDID}:DATA QUERY tablename=transaction,fielddesc=*,filter=*'
         *   'C:{CMDID}:DATA UPDATE user\tPin=999\tName=Test User'
         *   'C:{CMDID}:CONTROL DEVICE 03000000'  (reboot)
         */
        'security_push_commands' => [],

        /*
         * Commands to send via GET /iclock/getrequest (Attendance PUSH).
         * Format: 'C:{CMDID}:COMMAND_DESC COMMAND_DETAIL'
         */
        'getrequest_commands' => [],
    ],

    'dashboard' => [
        'stats_cache_seconds' => (int) env('ZKTECO_DASHBOARD_STATS_CACHE_SECONDS', 15),
        'snapshot_cache_seconds' => (int) env('ZKTECO_DASHBOARD_SNAPSHOT_CACHE_SECONDS', 30),
        'auto_queue_user_queries' => (bool) env('ZKTECO_AUTO_QUEUE_USER_QUERIES', false),
        'user_query_cooldown_seconds' => (int) env('ZKTECO_USER_QUERY_COOLDOWN_SECONDS', 3600),
        'transaction_query_stale_seconds' => (int) env('ZKTECO_TRANSACTION_QUERY_STALE_SECONDS', 30),
        'transaction_query_cooldown_seconds' => (int) env('ZKTECO_TRANSACTION_QUERY_COOLDOWN_SECONDS', 60),
        'query_command_expire_seconds' => (int) env('ZKTECO_QUERY_COMMAND_EXPIRE_SECONDS', 120),
    ],

    'retention' => [
        'prune_enabled' => (bool) env('ZKTECO_PRUNE_ENABLED', true),
        'schedule' => (string) env('ZKTECO_PRUNE_SCHEDULE', '03:15'),
        'raw_log_days' => (int) env('ZKTECO_RAW_LOG_RETENTION_DAYS', 30),
        'access_event_days' => (int) env('ZKTECO_ACCESS_EVENT_RETENTION_DAYS', 180),
    ],
];
