<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Role;
use App\Models\Sector;
use App\Models\User;
use App\Models\UserHasRoles;
use App\Models\UserManagesSectors;
use App\Services\Mobile\MobileSalesScopeService;
use App\Services\Sales\SalesApiClient;
use App\Services\Sales\SalesApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use JWTAuth;
use Mockery;
use Tests\TestCase;

/**
 * The mobile sales proxy is the only path from the attendance app to sales
 * data, so these tests cover the three things that must never regress:
 *
 *  1. a user without the permission cannot reach any of it;
 *  2. a sales person can only ever ask for his own employee id;
 *  3. a depot in-charge gets his depots forwarded — not his whole company's.
 *
 * This suite builds only the tables the code under test touches instead of
 * using RefreshDatabase. The repository's migration history cannot build a
 * schema from scratch (a view selects `attendances.crBy`, which no migration
 * ever adds, and `new_attendance_requests` is created by two migrations), so a
 * full migrate:fresh fails before any assertion runs. Keeping this suite
 * hermetic also means it verifies the proxy's logic rather than the drift in
 * unrelated tables.
 *
 * The sales application is stubbed, so these assert exactly what HRM sends
 * upstream. The sales side's own filtering is covered by
 * sales backend's IntegrationFeedPosTest.
 */
class MobileSalesProxyTest extends TestCase
{
    /** @var array<int, array{path: string, query: array<string, mixed>}> */
    private array $sent = [];

    protected function setUp(): void
    {
        parent::setUp();

        // Hermetic schema: one connection, in memory, per test.
        config([
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
            'database.connections.sqlite.foreign_key_constraints' => false,
        ]);
        DB::purge();

        $this->buildSchema();
        $this->bindFakeSalesClient();
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function buildSchema(): void
    {
        if (Schema::hasTable('users')) {
            return;
        }

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name')->nullable();
            $table->string('username')->nullable();
            $table->string('employeeId')->nullable();
            $table->string('email')->nullable();
            $table->string('isSuperAdmin')->nullable();
            $table->string('isAdmin')->nullable();
            $table->string('password')->nullable();
            $table->json('zoneId')->nullable();
            $table->json('mobileBiometricPrefs')->nullable();
            $table->timestamps();
        });

        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('emp_id')->nullable();
            $table->string('first_name')->nullable();
            $table->string('last_name')->nullable();
            $table->string('phone_number')->nullable();
            $table->string('email')->nullable();
            $table->timestamps();
        });

        Schema::create('sectors', function (Blueprint $table) {
            $table->id();
            $table->string('name')->nullable();
            $table->integer('sectorCode')->nullable();
            $table->string('status')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('employee_facilities', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('employeeId')->nullable();
            $table->unsignedBigInteger('sectorId')->nullable();
            $table->boolean('isSalesPerson')->default(false);
            $table->string('status')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('roleName');
            $table->timestamps();
        });

        Schema::create('role_has_permissions', function (Blueprint $table) {
            $table->id();
            $table->string('roleId');
            $table->string('permissionId');
            $table->timestamps();
        });

        Schema::create('user_has_roles', function (Blueprint $table) {
            $table->id();
            $table->string('userId');
            $table->string('roleId');
            $table->timestamps();
        });

        Schema::create('user_manages_sectors', function (Blueprint $table) {
            $table->id();
            $table->string('sectorId');
            $table->string('userId');
            $table->timestamps();
        });
    }

    /**
     * Replace the outbound client with one that records what would be sent and
     * answers with a canned success.
     */
    private function bindFakeSalesClient(): void
    {
        $this->sent = [];

        $fake = Mockery::mock(SalesApiClient::class);
        $fake->shouldReceive('get')->andReturnUsing(function (string $path, array $query = []) {
            $this->sent[] = ['path' => $path, 'query' => $query];

            return SalesApiResponse::success([
                'success' => true,
                'data' => [],
                'meta' => [],
            ]);
        });
        $fake->shouldReceive('enabled')->andReturn(true);

        $this->app->instance(SalesApiClient::class, $fake);
    }

    private function permission(string $name): int
    {
        return (int) DB::table('permissions')->insertGetId(['name' => $name]);
    }

    private function roleWith(string $roleName, array $permissions): Role
    {
        $role = Role::create(['roleName' => $roleName]);

        foreach ($permissions as $permission) {
            DB::table('role_has_permissions')->insert([
                'roleId' => (string) $role->id,
                'permissionId' => (string) $this->permission($permission),
            ]);
        }

        return $role;
    }

    private function user(array $attributes = []): User
    {
        $employee = Employee::create(['emp_id' => 'emp-'.uniqid()]);

        return User::create(array_merge([
            'name' => 'Test User',
            'employeeId' => (string) $employee->id,
        ], $attributes));
    }

    private function grant(User $user, Role $role): void
    {
        UserHasRoles::create([
            'userId' => (string) $user->id,
            'roleId' => (string) $role->id,
        ]);
    }

    private function loginAs(User $user): static
    {
        // The routes sit behind jwt.verify, so the caller needs a real token;
        // setting the guard user directly would still be overwritten by the
        // middleware's JWTAuth::parseToken()->authenticate().
        $this->withToken(JWTAuth::fromUser($user));

        return $this;
    }

    public function test_a_user_without_the_pos_permission_is_forbidden(): void
    {
        $user = $this->user();

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/pos/orders')
            ->assertStatus(403)
            ->assertJson(['success' => false]);
    }

    public function test_a_user_without_the_report_permission_is_forbidden(): void
    {
        $user = $this->user();
        $this->grant($user, $this->roleWith('Depot In-Charge', ['posOrder.read']));

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/persons')
            ->assertStatus(403);
    }

    public function test_a_permission_holder_with_no_sales_scope_is_forbidden(): void
    {
        $user = $this->user();
        $this->grant($user, $this->roleWith('Plain User', ['posOrder.read']));

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/pos/orders')
            ->assertStatus(403)
            ->assertJsonPath('message', 'You do not have a sales scope.');
    }

    public function test_a_sales_person_only_sends_his_own_employee_id(): void
    {
        $user = $this->user();
        $this->grant($user, $this->roleWith('Sales Person', ['posOrder.read']));
        EmployeeFacility::create([
            'employeeId' => (int) $user->employeeId,
            'status' => 'approved',
            'isSalesPerson' => true,
        ]);

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/pos/orders?salesPerson=999&employeeId=999')
            ->assertOk();

        $this->assertCount(1, $this->sent);
        $this->assertSame((int) $user->employeeId, (int) $this->sent[0]['query']['employeeId']);
    }

    public function test_a_sales_person_cannot_open_someone_elses_report(): void
    {
        $user = $this->user();
        $this->grant($user, $this->roleWith('Sales Person', ['salesOrder.read']));
        EmployeeFacility::create([
            'employeeId' => (int) $user->employeeId,
            'status' => 'approved',
            'isSalesPerson' => true,
        ]);

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/person/99999/sales?from_date=2026-01-01&to_date=2026-01-31')
            ->assertStatus(403)
            ->assertJsonPath('message', 'You can only view your own sales.');
    }

    public function test_a_depot_in_charge_forwards_his_depots_not_the_whole_company(): void
    {
        $user = $this->user();
        $this->grant($user, $this->roleWith(MobileSalesScopeService::DEPOT_IN_CHARGE_ROLE, ['posOrder.read']));

        $own = Sector::create(['name' => 'Bhola Depot', 'status' => 'approved', 'sectorCode' => 4242]);
        Sector::create(['name' => 'Khulna Depot', 'status' => 'approved', 'sectorCode' => 4343]);
        UserManagesSectors::create(['userId' => (string) $user->id, 'sectorId' => (string) $own->id]);

        $this->loginAs($user)->getJson('/api/v1/mobile/sales/pos/orders')->assertOk();

        $query = $this->sent[0]['query'];

        $this->assertContains(4242, array_map('intval', $query['sectorCodes']));
        $this->assertContains('Bhola Depot', $query['sectorNames']);
        $this->assertNotContains('Khulna Depot', $query['sectorNames']);
        $this->assertNotContains(4343, array_map('intval', $query['sectorCodes']));
    }

    public function test_a_depot_in_charge_without_a_depot_sees_nothing(): void
    {
        $user = $this->user(['employeeId' => null]);
        $this->grant($user, $this->roleWith(MobileSalesScopeService::DEPOT_IN_CHARGE_ROLE, ['posOrder.read']));

        $this->loginAs($user)
            ->getJson('/api/v1/mobile/sales/pos/orders')
            ->assertStatus(403)
            ->assertJsonPath('message', 'No depot is assigned to your account.');

        // Fails closed: an empty scope must never reach sales as "all depots".
        $this->assertCount(0, $this->sent);
    }

    public function test_an_admin_gets_the_unscoped_view(): void
    {
        $admin = $this->user(['isAdmin' => '1']);

        $this->loginAs($admin)->getJson('/api/v1/mobile/sales/pos/orders')->assertOk();

        $this->assertSame(1, (int) $this->sent[0]['query']['allDepots']);
    }

    public function test_the_sales_scope_service_resolves_each_mode(): void
    {
        $service = $this->app->make(MobileSalesScopeService::class);

        $admin = $this->user(['isAdmin' => '1']);
        $this->assertSame(MobileSalesScopeService::MODE_ADMIN, $service->forUser($admin)['mode']);

        $salesPerson = $this->user();
        EmployeeFacility::create([
            'employeeId' => (int) $salesPerson->employeeId,
            'status' => 'approved',
            'isSalesPerson' => true,
        ]);
        $this->assertSame(MobileSalesScopeService::MODE_SALES_PERSON, $service->forUser($salesPerson)['mode']);

        $inCharge = $this->user();
        $this->grant($inCharge, $this->roleWith(MobileSalesScopeService::DEPOT_IN_CHARGE_ROLE, []));
        $sector = Sector::create(['name' => 'Rajshahi Depot', 'status' => 'approved']);
        UserManagesSectors::create(['userId' => (string) $inCharge->id, 'sectorId' => (string) $sector->id]);
        $scope = $service->forUser($inCharge);
        $this->assertSame(MobileSalesScopeService::MODE_DEPOT_IN_CHARGE, $scope['mode']);
        $this->assertSame([$sector->id], $scope['depotSectorIds']);

        $plain = $this->user();
        $this->assertSame(MobileSalesScopeService::MODE_NONE, $service->forUser($plain)['mode']);
    }

    public function test_the_depot_in_charge_role_name_is_matched_case_insensitively(): void
    {
        $service = $this->app->make(MobileSalesScopeService::class);
        $user = $this->user();
        $this->grant($user, $this->roleWith('depot in-charge', []));
        $sector = Sector::create(['name' => 'Sylhet Depot', 'status' => 'approved']);
        UserManagesSectors::create(['userId' => (string) $user->id, 'sectorId' => (string) $sector->id]);

        $this->assertSame(
            MobileSalesScopeService::MODE_DEPOT_IN_CHARGE,
            $service->forUser($user)['mode']
        );
    }

    public function test_the_mobile_payload_never_leaks_ids(): void
    {
        $service = $this->app->make(MobileSalesScopeService::class);
        $user = $this->user();
        $this->grant($user, $this->roleWith(MobileSalesScopeService::DEPOT_IN_CHARGE_ROLE, []));
        $sector = Sector::create(['name' => 'Cumilla Depot', 'status' => 'approved', 'sectorCode' => 777]);
        UserManagesSectors::create(['userId' => (string) $user->id, 'sectorId' => (string) $sector->id]);

        $payload = $service->forMobilePayload($user);

        $this->assertSame(['mode', 'is_depot_in_charge', 'is_sales_person', 'depots'], array_keys($payload));
        $this->assertSame([['name' => 'Cumilla Depot']], $payload['depots']);
    }
}
