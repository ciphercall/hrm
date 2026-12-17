<?php

namespace App\Http\Controllers\Api\Attendance;

use App\Http\Controllers\Controller;
use App\Services\Attendance\AttendancePunchPolicyService;
use App\Services\ZKTeco\TeamAttendanceOverlayClient;
use Illuminate\Http\Request;
use Throwable;

/**
 * Same-origin proxy to the ZKTeco team-attendance BFF.
 *
 * The HRM page cannot call attendance.ciphercall.dev directly from the browser (CORS
 * preflight is rejected in production), and the ZKTeco->HRM mirror depends on a
 * queue worker the Plesk host does not run. This endpoint performs the overlay
 * lookup server-to-server on the request path, using the existing
 * integration.zkteco_base_url config, so no .env change or queue is needed.
 *
 * The upstream BFF forwards back to HRM's /api/v1/team-attendance-details;
 * keeping a distinct path here avoids a proxy loop.
 */
class TeamAttendanceOverlayController extends Controller
{
    public function __construct(
        private TeamAttendanceOverlayClient $overlay,
        private AttendancePunchPolicyService $punchPolicy
    ) {}

    public function index(Request $request)
    {
        if (! $this->overlay->isConfigured()) {
            return response()->json([
                'message' => 'ZKTeco attendance service is not configured.',
            ], 503);
        }

        $token = trim((string) $request->bearerToken());
        if ($token === '') {
            return response()->json([
                'message' => 'Authorization Token not found',
            ], 401);
        }

        $timeout = (int) config('integration.team_attendance_overlay_timeout', 40);
        if ($timeout < 5) {
            $timeout = 40;
        }

        try {
            $payload = $this->overlay->fetchPayload($request->query(), $token, $timeout);
        } catch (Throwable $exception) {
            $payload = null;
        }

        if ($payload === null) {
            return response()->json([
                'message' => 'ZKTeco attendance overlay unavailable.',
            ], 502);
        }

        // Overlay rows replace HRM grid rows in the frontend merge, so they get
        // the same punch policy: shared 2-minute checkout rule, out-field
        // clearing, device-sector matches and summary breakdown counts.
        if (is_array($payload['data']['employees'] ?? null)) {
            $payload['data']['employees'] = $this->punchPolicy->apply($payload['data']['employees']);
        }

        return response()->json($payload, 200);
    }
}
