<?php

namespace App\Services;

use App\Models\AttendanceSupervisorAssignment;
use App\Models\NewAttendanceRequest;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Span merge for a mirrored mobile attendance day.
 *
 * Both the HRM row and the ZKTeco copy of it are "the earliest in and the latest
 * out of that day", so a day can be merged in from either side at any time
 * without losing a punch. Nothing here approves or deletes: a decided row is
 * evidence and keeps the times it was decided on.
 */
class MobileAttendanceMirrorService
{
    public function __construct(private AttendanceRequestWorkflowService $workflow)
    {
    }

    /**
     * Merge one day into `new_attendance_requests`.
     *
     * @return array{employeeId: int, attDate: string, inTime: string|null, outTime: string|null, changed: bool}
     */
    public function ingest(
        int $employeeId,
        string $attDate,
        ?string $inTime,
        ?string $outTime,
        string $requestType = 'self_punch',
        string $origin = 'zkteco',
        ?float $lat = null,
        ?float $lng = null,
        ?string $address = null,
        ?float $inLat = null,
        ?float $inLng = null,
        ?string $inAddress = null,
        ?float $outLat = null,
        ?float $outLng = null,
        ?string $outAddress = null,
        ?string $deviceType = null,
        ?string $deviceIdentifier = null,
        ?string $inDeviceType = null,
        ?string $outDeviceType = null,
        ?string $inDeviceIdentifier = null,
        ?string $outDeviceIdentifier = null,
        ?string $requestedInBiometricMethod = null,
        ?string $requestedOutBiometricMethod = null
    ): array {
        $incomingIn = $this->parse($inTime);
        $incomingOut = $this->parse($outTime);

        $incomingDeviceType = filled($deviceType) ? strtolower(trim($deviceType)) : null;
        $incomingDeviceIdentifier = filled($deviceIdentifier) ? trim($deviceIdentifier) : null;
        $incomingInDeviceType = filled($inDeviceType) ? strtolower(trim($inDeviceType)) : null;
        $incomingOutDeviceType = filled($outDeviceType) ? strtolower(trim($outDeviceType)) : null;
        $incomingInDeviceIdentifier = filled($inDeviceIdentifier) ? trim($inDeviceIdentifier) : null;
        $incomingOutDeviceIdentifier = filled($outDeviceIdentifier) ? trim($outDeviceIdentifier) : null;
        $incomingInBiometricMethod = filled($requestedInBiometricMethod) ? trim($requestedInBiometricMethod) : null;
        $incomingOutBiometricMethod = filled($requestedOutBiometricMethod) ? trim($requestedOutBiometricMethod) : null;

        return DB::transaction(function () use (
            $employeeId,
            $attDate,
            $requestType,
            $origin,
            $incomingIn,
            $incomingOut,
            $lat,
            $lng,
            $address,
            $inLat,
            $inLng,
            $inAddress,
            $outLat,
            $outLng,
            $outAddress,
            $incomingDeviceType,
            $incomingDeviceIdentifier,
            $incomingInDeviceType,
            $incomingOutDeviceType,
            $incomingInDeviceIdentifier,
            $incomingOutDeviceIdentifier,
            $incomingInBiometricMethod,
            $incomingOutBiometricMethod
        ) {
            // Keyed by employee + day only, whatever device or requestType the
            // sender carries: a machine day and a mobile day on the same date
            // must converge into the one HRM row for that day (a second row
            // for the same day would show up as a duplicate on HRM pages).
            // `orderByDesc('id')` keeps the pick deterministic if legacy data
            // already holds more than one row for the day.
            $row = NewAttendanceRequest::query()
                ->where('employeeId', $employeeId)
                ->where('attDate', $attDate)
                ->lockForUpdate()
                ->orderByDesc('id')
                ->first();

            $isNew = $row === null;

            // Nothing to merge and nothing to create: an all-null payload must
            // not plant an empty row for HR to review.
            if ($isNew && $incomingIn === null && $incomingOut === null) {
                return [
                    'employeeId' => $employeeId,
                    'attDate' => $attDate,
                    'inTime' => null,
                    'outTime' => null,
                    'lat' => null,
                    'lng' => null,
                    'address' => null,
                    'changed' => false,
                ];
            }

            if ($isNew) {
                $facility = $this->workflow->resolveFacility($employeeId);

                $row = new NewAttendanceRequest();
                $row->employeeId = $employeeId;
                $row->attDate = $attDate;
                $row->requestType = $requestType;
                $row->companyId = $facility?->companyId;
                $row->sectorId = $facility?->sectorId;
                $row->shiftId = $facility?->shiftId;
                // Provenance comes from the payload; a mobile day that carries
                // no device type still lands as the phone, as before.
                $row->deviceType = $incomingDeviceType ?: 'android';
                $row->deviceIdentifier = $incomingDeviceIdentifier;
                $row->crBy = auth()->id();
            }

            // A decided day keeps its times, so a late mirror can never rewrite
            // an approval. `changed` stays false and no workflow field is touched.
            if (! $isNew && $this->hasDecision($row)) {
                $this->stampMirrored($row);

                return $this->payload($row, false);
            }

            $mergedIn = $this->earliest($row->requestedInTime, $incomingIn);
            $mergedOut = $this->latest($row->requestedOutTime, $incomingOut);

            // The phone's own fix travels with the mirrored day so the ZKTeco grid
            // can show where the punch happened. Only an empty column is filled: a
            // later mirror must never relocate an already-placed punch.
            $gpsFilled = false;
            if ($lat !== null && $lng !== null && $row->lat === null && $row->lng === null) {
                $row->lat = $lat;
                $row->lng = $lng;
                $gpsFilled = true;
            }
            if ($address !== null && trim($address) !== '' && trim((string) $row->address) === '') {
                $row->address = $address;
                $gpsFilled = true;
            }

            // Each punch keeps its own fix; the shared pair above stays as the
            // check-in location for older readers.
            if ($inLat !== null && $inLng !== null && $row->requestedInLat === null && $row->requestedInLng === null) {
                $row->requestedInLat = $inLat;
                $row->requestedInLng = $inLng;
                $gpsFilled = true;
            }
            if ($inAddress !== null && trim($inAddress) !== '' && trim((string) $row->requestedInAddress) === '') {
                $row->requestedInAddress = $inAddress;
                $gpsFilled = true;
            }
            if ($outLat !== null && $outLng !== null && $row->requestedOutLat === null && $row->requestedOutLng === null) {
                $row->requestedOutLat = $outLat;
                $row->requestedOutLng = $outLng;
                $gpsFilled = true;
            }
            if ($outAddress !== null && trim($outAddress) !== '' && trim((string) $row->requestedOutAddress) === '') {
                $row->requestedOutAddress = $outAddress;
                $gpsFilled = true;
            }

            // Provenance fills only empty columns, the way the GPS fix above
            // does: the device that first placed a punch keeps the credit, but
            // a machine punch landing on an empty side (the mobile day carried
            // no out punch, say) still records where it came from. The
            // directional device type falls back to the day's device type when
            // the sender only named one.
            $provenanceFilled = false;

            $effectiveInDeviceType = $incomingInDeviceType ?: ($incomingDeviceType ?: ($isNew ? $row->deviceType : null));
            $effectiveOutDeviceType = $incomingOutDeviceType ?: ($incomingDeviceType ?: ($isNew ? $row->deviceType : null));

            // NOTE: Eloquent attributes are overloaded properties, so they cannot be
            // passed by reference into a fill helper — assign directly.
            if ($incomingIn !== null) {
                if (filled($effectiveInDeviceType) && ! filled($row->requestedInDeviceType)) {
                    $row->requestedInDeviceType = $effectiveInDeviceType;
                    $provenanceFilled = true;
                }
                if (filled($incomingInDeviceIdentifier) && ! filled($row->requestedInDeviceIdentifier)) {
                    $row->requestedInDeviceIdentifier = $incomingInDeviceIdentifier;
                    $provenanceFilled = true;
                }
                if (filled($incomingInBiometricMethod) && ! filled($row->requestedInBiometricMethod)) {
                    $row->requestedInBiometricMethod = $incomingInBiometricMethod;
                    $provenanceFilled = true;
                }
            }

            if ($incomingOut !== null) {
                if (filled($effectiveOutDeviceType) && ! filled($row->requestedOutDeviceType)) {
                    $row->requestedOutDeviceType = $effectiveOutDeviceType;
                    $provenanceFilled = true;
                }
                if (filled($incomingOutDeviceIdentifier) && ! filled($row->requestedOutDeviceIdentifier)) {
                    $row->requestedOutDeviceIdentifier = $incomingOutDeviceIdentifier;
                    $provenanceFilled = true;
                }
                if (filled($incomingOutBiometricMethod) && ! filled($row->requestedOutBiometricMethod)) {
                    $row->requestedOutBiometricMethod = $incomingOutBiometricMethod;
                    $provenanceFilled = true;
                }
            }

            // A day that now carries a second source is `mixed`, never rewritten
            // to the newcomer. Only an empty stored type is filled.
            $storedDeviceType = strtolower(trim((string) ($row->deviceType ?? '')));
            if ($incomingDeviceType !== null && $storedDeviceType !== '' && $storedDeviceType !== $incomingDeviceType && $storedDeviceType !== 'mixed') {
                $row->deviceType = 'mixed';
                $provenanceFilled = true;
            } elseif ($incomingDeviceType !== null && $storedDeviceType === '') {
                $row->deviceType = $incomingDeviceType;
                $provenanceFilled = true;
            }

            $changed = $isNew
                || ! $this->sameInstant($row->requestedInTime, $mergedIn)
                || ! $this->sameInstant($row->requestedOutTime, $mergedOut)
                || $gpsFilled
                || $provenanceFilled;

            if (! $changed) {
                // Already in sync: stamp it so the sweep stops re-sending the day,
                // but change nothing else on the row.
                $this->stampMirrored($row);

                return $this->payload($row, false);
            }

            $row->requestedInTime = $mergedIn;
            $row->requestedOutTime = $mergedOut;

            $this->reopen($row);
            $row->save();
            $this->stampMirrored($row);

            return $this->payload($row->fresh(), true);
        });
    }

    /**
     * A mirrored day is already known to both sides, so it must not be forwarded
     * back. Stamped through the query builder so `updated_at` does not move and
     * re-arm the sweep.
     */
    private function stampMirrored(NewAttendanceRequest $row): void
    {
        if (! $row->exists) {
            return;
        }

        DB::table('new_attendance_requests')
            ->where('id', $row->id)
            ->update(['mirrored_at' => now()]);
    }

    /**
     * Re-open the workflow for a changed day, the way a new punch does.
     */
    private function reopen(NewAttendanceRequest $row): void
    {
        $row->status = 'pending';
        $row->appBy = null;
        $row->approved_at = null;
        $row->hrStatus = 'pending';
        $row->hrApprovedBy = null;
        $row->hrActionAt = null;
        $row->hrRemarks = null;

        // Same rule as AttendanceRequestWorkflowService: a self-supervised
        // employee has nobody to ask, so the leader step is skipped rather than
        // left pending forever.
        $supervisorEmployeeId = $this->resolveSupervisorEmployeeId((int) $row->employeeId);
        if ($supervisorEmployeeId !== null) {
            $row->supervisorEmployeeId = $supervisorEmployeeId;
        }

        $row->supervisorStatus = ($supervisorEmployeeId !== null && $supervisorEmployeeId !== (int) $row->employeeId)
            ? 'pending'
            : 'skipped';
        $row->supervisorApprovedBy = null;
        $row->supervisorActionAt = null;
        $row->supervisorRemarks = null;
    }

    private function resolveSupervisorEmployeeId(int $employeeId): ?int
    {
        $assignment = AttendanceSupervisorAssignment::query()
            ->active()
            ->where('subordinateEmployeeId', $employeeId)
            ->latest('id')
            ->first();

        return $assignment ? (int) $assignment->leaderEmployeeId : null;
    }

    /**
     * @return array{employeeId: int, attDate: string, inTime: string|null, outTime: string|null, lat: float|null, lng: float|null, address: string|null, changed: bool}
     */
    private function payload(NewAttendanceRequest $row, bool $changed): array
    {
        return [
            'employeeId' => (int) $row->employeeId,
            'attDate' => $row->attDate?->format('Y-m-d'),
            'inTime' => $row->requestedInTime?->format('Y-m-d H:i:s'),
            'outTime' => $row->requestedOutTime?->format('Y-m-d H:i:s'),
            'lat' => $row->lat !== null ? (float) $row->lat : null,
            'lng' => $row->lng !== null ? (float) $row->lng : null,
            'address' => $row->address,
            'inLat' => $row->requestedInLat !== null ? (float) $row->requestedInLat : null,
            'inLng' => $row->requestedInLng !== null ? (float) $row->requestedInLng : null,
            'inAddress' => $row->requestedInAddress,
            'outLat' => $row->requestedOutLat !== null ? (float) $row->requestedOutLat : null,
            'outLng' => $row->requestedOutLng !== null ? (float) $row->requestedOutLng : null,
            'outAddress' => $row->requestedOutAddress,
            'changed' => $changed,
        ];
    }

    private function parse(?string $value): ?Carbon
    {
        return filled($value) ? Carbon::parse($value)->setTimezone(config('app.timezone')) : null;
    }

    private function earliest($current, ?Carbon $incoming): ?Carbon
    {
        $currentAt = $this->toCarbon($current);

        if ($currentAt === null) {
            return $incoming;
        }

        if ($incoming === null) {
            return $currentAt;
        }

        return $incoming->lt($currentAt) ? $incoming : $currentAt;
    }

    private function latest($current, ?Carbon $incoming): ?Carbon
    {
        $currentAt = $this->toCarbon($current);

        if ($currentAt === null) {
            return $incoming;
        }

        if ($incoming === null) {
            return $currentAt;
        }

        return $incoming->gt($currentAt) ? $incoming : $currentAt;
    }

    private function toCarbon($value): ?Carbon
    {
        if ($value instanceof Carbon) {
            return $value->copy();
        }

        return $value ? Carbon::parse($value) : null;
    }

    private function sameInstant($current, ?Carbon $next): bool
    {
        $currentAt = $this->toCarbon($current);

        if ($currentAt === null || $next === null) {
            return $currentAt === null && $next === null;
        }

        return $currentAt->toDateTimeString() === $next->toDateTimeString();
    }

    /**
     * True when a supervisor or HR already acted on the daily row.
     */
    private function hasDecision(NewAttendanceRequest $row): bool
    {
        foreach (['status', 'hrStatus', 'supervisorStatus'] as $column) {
            $value = strtolower(trim((string) ($row->{$column} ?? '')));

            if ($value !== '' && ! in_array($value, ['pending', 'skipped'], true)) {
                return true;
            }
        }

        return false;
    }
}
