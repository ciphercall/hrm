<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route guard for the mobile sales proxy.
 *
 * HRM already enforces permissions inline through a copied `can()` helper in
 * four controllers. This middleware is the same rule in one place, for the new
 * routes: admins bypass, everyone else needs the named permission on one of
 * their roles.
 *
 * The app is not trusted to enforce anything — it hides screens, but the data
 * behind them is only reachable through routes carrying this guard.
 */
class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if ((int) $user->isSuperAdmin === 1 || (int) $user->isAdmin === 1) {
            return $next($request);
        }

        $granted = $user->roles2()
            ->with('permissions')
            ->get()
            ->flatMap(fn ($role) => $role->permissions->pluck('name'))
            ->contains($permission);

        if (! $granted) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to '.$permission.'.',
            ], 403);
        }

        return $next($request);
    }
}
