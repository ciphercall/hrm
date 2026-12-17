<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * The path to the "home" route for your application.
     *
     * This is used by Laravel authentication to redirect users after login.
     *
     * @var string
     */
    public const HOME = '/dashboard';

    /**
     * The controller namespace for the application.
     *
     * When present, controller route declarations will automatically be prefixed with this namespace.
     *
     * @var string|null
     */
    // protected $namespace = 'App\\Http\\Controllers';

    /**
     * Define your route model bindings, pattern filters, etc.
     *
     * @return void
     */
    public function boot()
    {
        $this->configureRateLimiting();

        $this->routes(function () {
            Route::prefix('api')
                ->middleware('api')
                ->namespace($this->namespace)
                ->group(base_path('routes/api.php'));

            Route::middleware('web')
                ->namespace($this->namespace)
                ->group(base_path('routes/web.php'));
        });
    }

    /**
     * Configure the rate limiters for the application.
     *
     * Authenticated API traffic is keyed by JWT `sub` when a Bearer token is
     * present (throttle runs before jwt.verify, so $request->user() is null).
     * Unauthenticated traffic falls back to client IP.
     *
     * @return void
     */
    protected function configureRateLimiting()
    {
        RateLimiter::for('api', function (Request $request) {
            $key = $this->rateLimitKey($request);

            return Limit::perMinute(180)->by($key);
        });

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(30)->by($request->ip());
        });

        RateLimiter::for('attendance-time', function (Request $request) {
            // Public, unauthenticated probe: per-IP only, and generous enough for
            // a whole office behind one NAT on the morning rush.
            return Limit::perMinute(120)->by('attendance-time:'.$request->ip());
        });

        RateLimiter::for('biometric-challenge', function (Request $request) {
            return [
                Limit::perMinute(30)->by($request->ip()),
                Limit::perMinute(5)->by($this->biometricCredentialKey($request, 'challenge')),
            ];
        });

        RateLimiter::for('biometric-login', function (Request $request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(5)->by($this->biometricCredentialKey($request, 'login')),
            ];
        });
    }

    /**
     * Public biometric routes are per-IP limited above; keying the second limit
     * on the credential stalls a distributed guessing run against one key
     * without letting an attacker burn a whole office's IP budget.
     */
    protected function biometricCredentialKey(Request $request, string $bucket): string
    {
        $credentialId = trim((string) $request->input('credentialId'));

        return $credentialId !== ''
            ? 'biometric:'.$bucket.':credential:'.$credentialId
            : 'biometric:'.$bucket.':ip:'.$request->ip();
    }

    /**
     * Build a stable rate-limit key: JWT subject when Bearer present, else IP.
     */
    protected function rateLimitKey(Request $request): string
    {
        if ($userId = optional($request->user())->id) {
            return 'user:'.$userId;
        }

        $bearer = $request->bearerToken();
        if ($bearer) {
            $sub = $this->jwtSubjectFromToken($bearer);
            if ($sub !== null && $sub !== '') {
                return 'jwt:'.$sub;
            }
        }

        return 'ip:'.$request->ip();
    }

    /**
     * Decode JWT payload without verifying signature (throttle key only).
     * Invalid tokens fall back to IP keying.
     */
    protected function jwtSubjectFromToken(string $token): ?string
    {
        $parts = explode('.', $token);
        if (count($parts) < 2) {
            return null;
        }

        try {
            $payload = json_decode($this->base64UrlDecode($parts[1]), true);
        } catch (\Throwable $e) {
            return null;
        }

        if (! is_array($payload) || ! array_key_exists('sub', $payload)) {
            return null;
        }

        return (string) $payload['sub'];
    }

    protected function base64UrlDecode(string $value): string
    {
        $remainder = strlen($value) % 4;
        if ($remainder) {
            $value .= str_repeat('=', 4 - $remainder);
        }

        return base64_decode(strtr($value, '-_', '+/')) ?: '';
    }
}
