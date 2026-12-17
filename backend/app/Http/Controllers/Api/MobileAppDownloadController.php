<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;

class MobileAppDownloadController extends Controller
{
    private const ALIASES = [
        'arm64' => 'arm64',
        'arm64-v8a' => 'arm64',
        'armv7' => 'armv7',
        'armeabi-v7a' => 'armv7',
    ];

    public function redirect(string $abi)
    {
        $key = self::ALIASES[$abi] ?? null;

        if (! $key) {
            abort(404);
        }

        $url = config('hrm_mobile.apks.'.$key);

        if (! $url) {
            abort(404);
        }

        return redirect()->away($url);
    }
}
