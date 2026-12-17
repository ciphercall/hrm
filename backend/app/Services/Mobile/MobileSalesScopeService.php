<?php

namespace App\Services\Mobile;

use App\Models\EmployeeFacility;
use App\Models\Sector;
use App\Models\User;
use App\Models\UserManagesSectors;
use Illuminate\Support\Collection;

/**
 * Turns an authenticated HRM user into the sales scope the mobile app is
 * allowed to see.
 *
 * Three modes, in order of precedence:
 *
 *  - `admin`            — HR admin/super admin: every depot, every sales person.
 *  - `depot_in_charge`  — the user holds the `Depot In-Charge` role: every sale
 *                         whose ORDER depot is one of his depots.
 *  - `sales_person`     — the user's employee is flagged `isSalesPerson`: only
 *                         sales where he is the sales person.
 *  - `none`             — no sales scope at all.
 *
 * The role name is a scope marker, never an authorisation decision: the caller
 * still has to hold the permission the route demands. A `Depot In-Charge`
 * without `posOrder.read` gets a 403, not a filtered list.
 *
 * Depot membership comes from `user_manages_sectors` (the "Sectors" field on
 * the user form) and falls back to the employee's current facility sector, so
 * an in-charge set up before this feature existed still resolves a depot.
 */
class MobileSalesScopeService
{
    public const MODE_ADMIN = 'admin';

    public const MODE_DEPOT_IN_CHARGE = 'depot_in_charge';

    public const MODE_SALES_PERSON = 'sales_person';

    public const MODE_NONE = 'none';

    public const DEPOT_IN_CHARGE_ROLE = 'Depot In-Charge';

    /**
     * @return array{
     *     mode: string,
     *     employeeId: int|null,
     *     depotSectorIds: array<int, int>,
     *     depotCodes: array<int, int|string>,
     *     depotNames: array<int, string>
     * }
     */
    public function forUser(?User $user): array
    {
        if (! $user) {
            return $this->empty(MODE_NONE);
        }

        $employeeId = is_numeric($user->employeeId) ? (int) $user->employeeId : null;

        if ((int) $user->isSuperAdmin === 1 || (int) $user->isAdmin === 1) {
            return array_merge($this->empty(self::MODE_ADMIN), ['employeeId' => $employeeId]);
        }

        $isDepotInCharge = $this->holdsRole($user, self::DEPOT_IN_CHARGE_ROLE);

        if ($isDepotInCharge) {
            $depots = $this->depotsFor($user, $employeeId);

            return [
                'mode' => self::MODE_DEPOT_IN_CHARGE,
                'employeeId' => $employeeId,
                'depotSectorIds' => $depots->pluck('id')->map(fn ($id) => (int) $id)->values()->all(),
                'depotCodes' => $depots->pluck('sectorCode')->filter()->values()->all(),
                'depotNames' => $depots->pluck('name')->filter()->values()->all(),
            ];
        }

        if ($employeeId !== null && $this->isSalesPerson($employeeId)) {
            return array_merge($this->empty(self::MODE_SALES_PERSON), ['employeeId' => $employeeId]);
        }

        return array_merge($this->empty(self::MODE_NONE), ['employeeId' => $employeeId]);
    }

    /**
     * The payload sent to the app on login, so it can render the depot picker
     * and pre-hide blocks without a second round trip. Deliberately smaller
     * than [forUser] — the app never needs the ids.
     *
     * @return array{mode: string, is_depot_in_charge: bool, is_sales_person: bool, depots: array<int, array{name: string}>}
     */
    public function forMobilePayload(?User $user): array
    {
        $scope = $this->forUser($user);

        return [
            'mode' => $scope['mode'],
            'is_depot_in_charge' => $scope['mode'] === self::MODE_DEPOT_IN_CHARGE,
            'is_sales_person' => $scope['mode'] === self::MODE_SALES_PERSON,
            'depots' => array_map(
                fn (string $name) => ['name' => $name],
                $scope['depotNames']
            ),
        ];
    }

    public function isSalesPerson(int $employeeId): bool
    {
        return EmployeeFacility::query()
            ->where('employeeId', $employeeId)
            ->where('isSalesPerson', true)
            ->whereIn('status', ['approved', 'Approved', 'inactive'])
            ->exists();
    }

    public function holdsRole(User $user, string $roleName): bool
    {
        return $user->roles2()
            ->whereRaw('LOWER(roleName) = ?', [mb_strtolower($roleName)])
            ->exists();
    }

    /**
     * The depots this user is responsible for.
     *
     * `user_manages_sectors` is the explicit assignment; when it is empty the
     * employee's current facility sector is used instead. An in-charge with
     * neither gets an empty list, which the proxy turns into "no orders" rather
     * than "all orders" — failing closed.
     */
    private function depotsFor(User $user, ?int $employeeId): Collection
    {
        $sectorIds = UserManagesSectors::query()
            ->where('userId', $user->id)
            ->pluck('sectorId')
            ->filter(fn ($id) => is_numeric($id))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($sectorIds->isEmpty() && $employeeId !== null) {
            $facilitySector = EmployeeFacility::query()
                ->where('employeeId', $employeeId)
                ->whereIn('status', ['approved', 'Approved', 'inactive'])
                ->latest('id')
                ->value('sectorId');

            if (is_numeric($facilitySector)) {
                $sectorIds = collect([(int) $facilitySector]);
            }
        }

        if ($sectorIds->isEmpty()) {
            return collect();
        }

        return Sector::query()
            ->whereIn('id', $sectorIds)
            ->get(['id', 'name', 'sectorCode']);
    }

    /**
     * @return array{mode: string, employeeId: int|null, depotSectorIds: array<int, int>, depotCodes: array<int, int|string>, depotNames: array<int, string>}
     */
    private function empty(string $mode): array
    {
        return [
            'mode' => $mode,
            'employeeId' => null,
            'depotSectorIds' => [],
            'depotCodes' => [],
            'depotNames' => [],
        ];
    }
}
