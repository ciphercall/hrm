<?php

namespace App\Services\ZKTeco;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Schema;

class ZktecoPinResolverService
{
    /**
     * @return array{employeeId: int, emp_id: string|null, name: string, designation: string|null, department: string|null, sectorId: int|null}|null
     */
    public function resolveProfileFromPin(string $pin): ?array
    {
        $employeeId = $this->resolveEmployeeIdFromPin($pin);
        if ($employeeId === null) {
            return null;
        }

        $employee = Employee::query()
            ->select(['id', 'emp_id', 'first_name', 'last_name'])
            ->find($employeeId);

        if ($employee === null) {
            return null;
        }

        $facility = EmployeeFacility::query()
            ->with([
                'designation:id,name',
                'department:id,name',
                'sector:id,name',
            ])
            ->where('employeeId', $employeeId)
            ->whereIn('status', ['approved', 'Approved'])
            ->latest('id')
            ->first();

        $sectorId = $facility?->sectorId;

        return [
            'employeeId' => (int) $employee->id,
            'emp_id' => $employee->emp_id,
            'name' => trim(($employee->first_name ?? '').' '.($employee->last_name ?? '')),
            'designation' => $facility?->designation?->name,
            'department' => $facility?->department?->name,
            'sectorId' => is_numeric($sectorId) ? (int) $sectorId : null,
        ];
    }

    public function resolveEmployeeIdFromPin(string $pin): ?int
    {
        $normalizedPin = $this->normalizePin($pin);
        $candidatePins = collect([$pin, $normalizedPin])
            ->filter(fn ($value) => $value !== '')
            ->unique()
            ->values()
            ->all();

        // Skip when the table is absent (partial local dumps) so employee emp_id / id lookup still works.
        if (Schema::hasTable('face_registration_android')) {
            $registration = FaceRegistrationAndroid::query()
                ->activePrimary()
                ->whereIn('zktecoPin', $candidatePins)
                ->latest('id')
                ->first();

            if ($registration) {
                return (int) $registration->employeeId;
            }
        }

        $employee = Employee::query()
            ->select(['id', 'emp_id'])
            ->where(function (Builder $query) use ($candidatePins, $normalizedPin) {
                $query->whereIn('emp_id', array_merge($candidatePins, ["emp-{$normalizedPin}", "EMP-{$normalizedPin}"]));

                if (is_numeric($normalizedPin)) {
                    $query->orWhere('id', (int) $normalizedPin);
                }
            })
            ->orderBy('id')
            ->first();

        return $employee ? (int) $employee->id : null;
    }

    private function normalizePin(?string $pin): string
    {
        $value = trim((string) $pin);
        if ($value === '') {
            return '';
        }

        if (! ctype_digit($value)) {
            return $value;
        }

        $normalized = ltrim($value, '0');

        return $normalized === '' ? '0' : $normalized;
    }
}
