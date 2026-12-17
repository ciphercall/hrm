<?php

return [
    'timeout' => (int) env('SMS_GATEWAY_TIMEOUT', 15),
    'retry' => (int) env('SMS_GATEWAY_RETRY', 2),
    'retry_delay' => (int) env('SMS_GATEWAY_RETRY_DELAY', 200),
    'chunk' => (int) env('SMS_SEND_CHUNK', 25),
    'max_recipients' => (int) env('SMS_SEND_MAX_RECIPIENTS', 200),
    'dry_run' => filter_var(env('SMS_DRY_RUN', true), FILTER_VALIDATE_BOOLEAN),
];
