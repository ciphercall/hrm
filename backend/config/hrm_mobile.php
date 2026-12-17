<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default role for HR-onboarded users
    |--------------------------------------------------------------------------
    |
    | The Add User page never exposes role management. When it creates an
    | account it attaches this single role so the Android attendance app
    | (which fails closed without permissions) can actually render its
    | modules. Resolved by id first, then by role name.
    |
    */

    'default_role_id' => env('HRM_MOBILE_DEFAULT_ROLE_ID'),

    'default_role_name' => env('HRM_MOBILE_DEFAULT_ROLE_NAME', 'apps User'),

    /*
    |--------------------------------------------------------------------------
    | Android attendance app distribution
    |--------------------------------------------------------------------------
    |
    | APK assets live on GitHub releases in ciphercall/rocket-launcher with
    | fixed file names. The public route /app/attendance/{abi} redirects to
    | the URLs below, so printed QR codes never change. Update these two
    | URLs when a new build is published.
    |
    */

    'app_version' => env('HRM_MOBILE_APP_VERSION', '2.5.4+111'),

    'published_at' => env('HRM_MOBILE_APP_PUBLISHED_AT', '2026-10-15'),

    'download_base_url' => env('HRM_MOBILE_DOWNLOAD_BASE_URL', '/app/attendance'),

    'apks' => [
        'arm64' => env(
            'HRM_MOBILE_APK_ARM64',
            'https://github.com/ciphercall/rocket-launcher/releases/download/v2.5.4-build111/app-arm64-v8a-release.apk'
        ),
        'armv7' => env(
            'HRM_MOBILE_APK_ARMV7',
            'https://github.com/ciphercall/rocket-launcher/releases/download/v2.5.4-build111/app-armeabi-v7a-release.apk'
        ),
    ],

];
