<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IntegrationAuth
{
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken();
        $serviceToken = (string) config('integration.service_token');

        if ($serviceToken !== '' && is_string($token) && hash_equals($serviceToken, $token)) {
            return $this->impersonateServiceUser($request, $next);
        }

        if ($this->allowsTokenlessPublicMasterData($request, $token)) {
            $request->attributes->set('integration_public_read', true);

            return $next($request);
        }

        return app(JwtMiddleware::class)->handle($request, $next);
    }

    private function allowsTokenlessPublicMasterData(Request $request, ?string $token): bool
    {
        if (! config('integration.public_master_data')) {
            return false;
        }

        if (trim((string) $token) !== '') {
            return false;
        }

        $routeName = $request->route()?->getName();
        if (! is_string($routeName) || $routeName === '') {
            return false;
        }

        return in_array($routeName, config('integration.public_master_data_route_names', []), true);
    }

    private function impersonateServiceUser(Request $request, Closure $next): Response
    {
        $request->attributes->set('integration_service_auth', true);

        $userId = config('integration.service_user_id');
        if (! $userId) {
            return response()->json([
                'message' => 'Integration service user is not configured.',
            ], 401);
        }

        $user = User::query()->find($userId);
        if (! $user) {
            return response()->json([
                'message' => 'Integration service user is invalid.',
            ], 401);
        }

        auth()->setUser($user);

        return $next($request);
    }
}
