<?php

namespace Tests\Feature;

use App\Models\User;
use App\Pcns\Events;
use App\Pcns\Outbox;
use App\Services\NewLeave\LeaveStatusService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use JWTAuth;
use Tests\TestCase;

/**
 * PCNS integration tests for HRM.
 *
 * phpunit.xml points at the real database, so this suite is hermetic: it builds
 * only the tables the code under test touches in an in-memory SQLite database,
 * then runs the real pcns migration (which also seeds permissions and the
 * disabled default rules). Nothing here needs RefreshDatabase.
 */
class PcnsTest extends TestCase
{
    private User $admin;

    private User $plain;

    private User $leader;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
            'database.connections.sqlite.url' => null,
            'database.connections.sqlite.foreign_key_constraints' => false,
            'jwt.secret' => str_repeat('a', 64),
            'pcns.enabled' => true,
            'pcns.sandbox' => false,
            'pcns.app' => 'hrm_demo',
            'pcns.key' => (string) Str::uuid(),
            'pcns.secret' => bin2hex(random_bytes(32)),
            'pcns.url' => 'http://127.0.0.1:8001',
            'pcns.origin' => 'http://127.0.0.1:5173',
            'pcns.dispatch_after_commit' => false,
        ]);
        DB::purge();

        $this->buildSchema();
        $this->seedRows();
    }

    private function buildSchema(): void
    {
        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('name')->nullable();
            $t->string('username')->nullable();
            $t->string('employeeId')->nullable();
            $t->string('email')->nullable();
            $t->string('isSuperAdmin')->nullable();
            $t->string('isAdmin')->nullable();
            $t->string('isBanned')->nullable();
            $t->tinyInteger('status')->nullable();
            $t->string('password')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('companies', function (Blueprint $t) {
            $t->id();
            $t->string('nameEn')->nullable();
            $t->string('nameBn')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('sectors', function (Blueprint $t) {
            $t->id();
            $t->string('name')->nullable();
            $t->string('status')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('user_manages_sectors', function (Blueprint $t) {
            $t->id();
            $t->string('sectorId')->nullable();
            $t->string('userId')->nullable();
            $t->timestamps();
        });
        Schema::create('roles', function (Blueprint $t) {
            $t->id();
            $t->string('roleName')->nullable();
            $t->timestamps();
        });
        Schema::create('permissions', function (Blueprint $t) {
            $t->id();
            $t->string('name')->nullable();
            $t->timestamps();
        });
        Schema::create('user_has_roles', function (Blueprint $t) {
            $t->id();
            $t->string('userId')->nullable();
            $t->string('roleId')->nullable();
            $t->timestamps();
        });
        Schema::create('role_has_permissions', function (Blueprint $t) {
            $t->id();
            $t->string('roleId')->nullable();
            $t->string('permissionId')->nullable();
            $t->timestamps();
        });
        Schema::create('employees', function (Blueprint $t) {
            $t->id();
            $t->string('emp_id')->nullable();
            $t->string('first_name')->nullable();
            $t->string('last_name')->nullable();
            $t->date('doj')->nullable();
            $t->string('status')->nullable();
            $t->bigInteger('crBy')->nullable();
            $t->bigInteger('appBy')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('employee_facilities', function (Blueprint $t) {
            $t->id();
            $t->bigInteger('employeeId')->nullable();
            $t->bigInteger('sectorId')->nullable();
            $t->bigInteger('companyId')->nullable();
            $t->bigInteger('shiftId')->nullable();
            $t->date('fDate')->nullable();
            $t->date('jDate')->nullable();
            $t->string('probationPeriod')->nullable();
            $t->string('tLeave')->nullable();
            $t->string('status')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('leave_types', function (Blueprint $t) {
            $t->id();
            $t->string('lName')->nullable();
            $t->integer('isPaid')->default(0);
            $t->bigInteger('companyId')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('leaves', function (Blueprint $t) {
            $t->id();
            $t->bigInteger('employeeId')->nullable();
            $t->bigInteger('leaveTypeId')->nullable();
            $t->date('startDate')->nullable();
            $t->date('endDate')->nullable();
            $t->string('document')->nullable();
            $t->string('note')->nullable();
            $t->longText('reason')->nullable();
            $t->string('crBy')->nullable();
            $t->string('appBy')->nullable();
            $t->string('status')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('payrolls', function (Blueprint $t) {
            $t->id();
            $t->integer('employeeId');
            $t->integer('sectorId');
            $t->string('month');
            $t->float('netPay')->default(0);
            $t->string('status')->default('pending');
            $t->integer('crBy')->nullable();
            $t->integer('appBy')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('attendance_supervisor_assignments', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('sectorId')->nullable();
            $t->unsignedBigInteger('leaderEmployeeId');
            $t->unsignedBigInteger('subordinateEmployeeId');
            $t->string('status', 20)->default('active');
            $t->date('effectiveFrom');
            $t->date('effectiveTo')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('new_employee_documents', function (Blueprint $t) {
            $t->id();
            $t->bigInteger('employeeId')->nullable();
            $t->string('docType')->default('nid');
            $t->string('docNo')->nullable();
            $t->date('issueDate')->nullable();
            $t->date('expiryDate')->nullable();
            $t->softDeletes();
            $t->timestamps();
        });
        Schema::create('user_activities', function (Blueprint $t) {
            $t->id();
            $t->string('user_id')->nullable();
            $t->string('module_name')->nullable();
            $t->string('message')->nullable();
            $t->json('module_details')->nullable();
            $t->timestamps();
        });

        $migration = require database_path('migrations/2026_12_21_120000_create_pcns_tables.php');
        $migration->up();
    }

    private function seedRows(): void
    {
        $now = now();
        DB::table('users')->insert([
            [
                'id' => 1, 'name' => 'Super Admin', 'email' => 'admin@example.test', 'password' => 'x',
                'employeeId' => null, 'isSuperAdmin' => '1', 'isAdmin' => '0', 'isBanned' => '0',
                'status' => 1, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'id' => 2, 'name' => 'Plain User', 'email' => 'plain@example.test', 'password' => 'x',
                'employeeId' => null, 'isSuperAdmin' => '0', 'isAdmin' => '0', 'isBanned' => '0',
                'status' => 1, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'id' => 3, 'name' => 'Team Leader', 'email' => 'leader@example.test', 'password' => 'x',
                'employeeId' => '10', 'isSuperAdmin' => '0', 'isAdmin' => '0', 'isBanned' => '0',
                'status' => 1, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
        DB::table('companies')->insert([
            ['id' => 1, 'nameEn' => 'Company One', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'nameEn' => 'Company Two', 'created_at' => $now, 'updated_at' => $now],
        ]);
        DB::table('sectors')->insert([
            ['id' => 1, 'name' => 'Head Office', 'status' => 'approved', 'created_at' => $now, 'updated_at' => $now],
        ]);
        DB::table('user_manages_sectors')->insert([
            ['userId' => '2', 'sectorId' => '1', 'created_at' => $now, 'updated_at' => $now],
        ]);
        DB::table('employees')->insert([
            ['id' => 1, 'emp_id' => 'E-001', 'first_name' => 'Rahim', 'last_name' => 'Uddin', 'status' => 'active', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'emp_id' => 'E-002', 'first_name' => 'Karim', 'last_name' => 'Mia', 'status' => 'active', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 10, 'emp_id' => 'E-010', 'first_name' => 'Team', 'last_name' => 'Leader', 'status' => 'active', 'created_at' => $now, 'updated_at' => $now],
        ]);
        DB::table('employee_facilities')->insert([
            [
                'employeeId' => 1, 'sectorId' => 1, 'companyId' => 1, 'shiftId' => null,
                'jDate' => null, 'probationPeriod' => null, 'tLeave' => '10', 'status' => 'approved',
                'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
        DB::table('leave_types')->insert([
            ['id' => 1, 'lName' => 'Casual Leave', 'isPaid' => 0, 'companyId' => 1, 'created_at' => $now, 'updated_at' => $now],
        ]);
        DB::table('leaves')->insert([
            [
                'id' => 1, 'employeeId' => 1, 'leaveTypeId' => 1,
                'startDate' => $now->toDateString(), 'endDate' => $now->copy()->addDay()->toDateString(),
                'reason' => 'Family programme', 'crBy' => '2', 'appBy' => null, 'status' => 'pending',
                'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
        DB::table('payrolls')->insert([
            [
                'id' => 1, 'employeeId' => 1, 'sectorId' => 1, 'month' => '2026-1', 'netPay' => 24500,
                'status' => 'pending', 'crBy' => 1, 'appBy' => null, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
        DB::table('attendance_supervisor_assignments')->insert([
            [
                'sectorId' => 1, 'leaderEmployeeId' => 10, 'subordinateEmployeeId' => 1,
                'status' => 'active', 'effectiveFrom' => $now->copy()->subDay()->toDateString(),
                'effectiveTo' => null, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);

        $this->admin = User::find(1);
        $this->plain = User::find(2);
        $this->leader = User::find(3);
    }

    private function loginAs(User $user): static
    {
        $this->withToken(JWTAuth::fromUser($user));

        return $this;
    }

    private function ruleFor(string $eventKey): int
    {
        $id = DB::table('pcns_rules')->where('event_key', $eventKey)->value('id');
        $this->assertNotNull($id, "Missing default rule for {$eventKey}");

        return (int) $id;
    }

    private function enableRule(string $eventKey, array $overrides = []): int
    {
        $id = $this->ruleFor($eventKey);
        DB::table('pcns_rules')->where('id', $id)->update(array_merge([
            'enabled' => 1,
            'cooldown' => 0,
            'reminder_minutes' => 0,
            'escalate_minutes' => 0,
        ], collect($overrides)->except(['recipients'])->all()));
        if (isset($overrides['recipients'])) {
            DB::table('pcns_rule_recipients')->where('rule_id', $id)->delete();
            foreach ($overrides['recipients'] as $recipient) {
                DB::table('pcns_rule_recipients')->insert([
                    'rule_id' => $id,
                    'kind' => $recipient['kind'],
                    'ref' => $recipient['ref'] ?? null,
                ]);
            }
        }

        return $id;
    }

    private function grantRole(User $user, array $permissionNames): void
    {
        $roleId = DB::table('roles')->insertGetId([
            'roleName' => 'Role '.$user->id.' '.Str::random(4),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('user_has_roles')->insert([
            'userId' => (string) $user->id, 'roleId' => (string) $roleId,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        foreach ($permissionNames as $name) {
            $permissionId = DB::table('permissions')->where('name', $name)->value('id');
            $this->assertNotNull($permissionId, "Permission {$name} was not seeded by the migration");
            DB::table('role_has_permissions')->insert([
                'roleId' => (string) $roleId, 'permissionId' => (string) $permissionId,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    private function emitLeaveSubmitted(): void
    {
        $record = Events::leave(1);
        $this->assertNotNull($record);
        Outbox::emit('hrm_demo.leave.submitted', $record);
    }

    public function test_rollback_duplicate_and_reminders(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'reminder_minutes' => 10,
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);

        DB::beginTransaction();
        $this->emitLeaveSubmitted();
        $this->assertDatabaseCount('pcns_outbox', 1);
        DB::rollBack();
        $this->assertDatabaseCount('pcns_outbox', 0);

        DB::transaction(function () {
            $this->emitLeaveSubmitted();
            $this->emitLeaveSubmitted();
        });
        $this->assertDatabaseCount('pcns_outbox', 1);

        $this->travel(20)->minutes();
        $this->artisan('pcns:reminders')->assertSuccessful();
        $this->assertDatabaseCount('pcns_outbox', 2);
        $this->assertDatabaseHas('pcns_outbox', ['event_key' => 'hrm_demo.leave.submitted']);

        // Once the leave is decided the pending candidate list is empty.
        DB::table('leaves')->where('id', 1)->update(['status' => 'approved']);
        $this->travel(20)->minutes();
        $this->artisan('pcns:reminders')->assertSuccessful();
        $this->assertDatabaseCount('pcns_outbox', 2);
        Http::assertNothingSent();
    }

    public function test_rule_preview_version_and_permissions(): void
    {
        $path = '/api/v1/pcns/rules';
        $this->loginAs($this->admin)->getJson($path)->assertOk()->assertJsonCount(6, 'rules');
        $ruleId = $this->ruleFor('hrm_demo.leave.submitted');
        // The default rule targets the reporting supervisor + approvers.
        $this->grantRole($this->leader, ['leave.submitted.notify']);

        $this->loginAs($this->admin)
            ->postJson($path.'/'.$ruleId.'/preview', ['record_id' => 1])
            ->assertOk()
            ->assertJsonPath('matches', true)
            ->assertJsonPath('recipients.0.id', 1)
            ->assertJsonPath('recipients.1.id', 3);

        $this->loginAs($this->admin)
            ->patchJson($path.'/'.$ruleId, ['version' => 1, 'priority' => 'low'])
            ->assertOk()
            ->assertJsonPath('version', 2);
        $this->loginAs($this->admin)
            ->patchJson($path.'/'.$ruleId, ['version' => 1])
            ->assertStatus(409);
        $this->assertDatabaseCount('pcns_rule_audit', 1);

        // notification.manage is never bypassed, even for an admin.
        $this->loginAs($this->plain)->getJson($path)->assertForbidden();
        DB::table('users')->where('id', 2)->update(['isAdmin' => '1']);
        $this->loginAs(User::find(2))->getJson($path)->assertForbidden();
        DB::table('users')->where('id', 2)->update(['isAdmin' => '0']);

        $this->loginAs($this->plain)->getJson('/api/v1/pcns/inbox?company=999')->assertForbidden();
        $this->loginAs($this->plain)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.leave.view')
            ->assertForbidden();
    }

    public function test_retry_preserves_bytes(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $row = DB::table('pcns_outbox')->first();
        Http::fakeSequence()->push([], 503)->push(['success' => true, 'data' => ['event_id' => $row->event_uuid]], 200);
        Outbox::dispatchOne();
        $this->assertDatabaseHas('pcns_outbox', ['status' => 'pending', 'attempts' => 1]);
        $this->travel(2)->minutes();
        Outbox::dispatchOne();
        $this->assertDatabaseHas('pcns_outbox', ['status' => 'sent', 'attempts' => 2]);
        foreach (Http::recorded() as [$r]) {
            $this->assertSame($row->payload, $r->body());
            $expected = 'sha256='.hash_hmac(
                'sha256',
                $r->header('X-PCNS-Timestamp')[0].'.'.$row->payload,
                config('pcns.secret'),
            );
            $this->assertSame($expected, $r->header('X-PCNS-Signature')[0]);
            $this->assertSame($row->event_uuid, $r->header('Idempotency-Key')[0]);
        }
    }

    public function test_inbox_proxy_uses_authenticated_identity(): void
    {
        Http::fake(['*' => Http::response(['success' => true])]);
        $this->loginAs($this->admin)->patchJson('/api/v1/pcns/inbox/12/read')->assertOk();
        Http::assertSent(function ($r) {
            $jwt = substr($r->header('Authorization')[0], 7);
            $claims = json_decode(base64_decode(strtr(explode('.', $jwt)[0], '-_', '+/')), true);

            return $claims['sub'] === 1
                && $claims['company_refs'] === ['1', '2', 'default']
                && $claims['app'] === 'hrm_demo'
                && str_ends_with($r->url(), '/api/v1/notifications/12/read');
        });
    }

    public function test_event_matrix_emits_and_syncs(): void
    {
        $this->assertCount(6, Events::all());
        foreach (Events::all() as $key => $def) {
            $this->assertStringStartsWith('hrm_demo.', $key);
            $this->assertStringStartsWith('hrm_demo.', $def['route_key']);
            $this->assertStringContainsString('{id}', Events::routes()[$def['route_key']]['url_pattern']);
            $this->assertNotEmpty($def['permission']);
        }
        // Permissions carry no app prefix and are seeded once per event.
        $seeded = DB::table('permissions')->pluck('name')->all();
        $this->assertContains('notification.manage', $seeded);
        $this->assertContains('leave.submitted.notify', $seeded);
        $this->assertContains('payroll.approved.notify', $seeded);
        $this->assertNotContains('hrm_demo.leave.submitted.notify', $seeded);

        Http::fake([
            '*/api/v1/applications/hrm_demo/schema' => Http::response(['success' => true, 'data' => ['routes' => 3, 'event_types' => 6]]),
            '*/api/v1/applications/hrm_demo/catalog' => Http::response(['success' => true, 'data' => ['users' => 3, 'companies' => []]]),
        ]);
        $this->artisan('pcns:sync-registry')->assertSuccessful();
        $this->artisan('pcns:sync-catalog')->assertSuccessful();

        // Laravel 8's Request::data() form-parses raw bodies, so decode the JSON body.
        $body = fn ($r) => json_decode($r->body(), true) ?: [];
        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/applications/hrm_demo/schema')
            && count($body($r)['routes'] ?? []) === 3
            && count($body($r)['event_types'] ?? []) === 6
            && $body($r)['event_types'][0]['event_key'] === 'hrm_demo.leave.submitted');
        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/applications/hrm_demo/catalog')
            && count($body($r)['users'] ?? []) === 3);
        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/applications/hrm_demo/catalog')
            && array_column($body($r)['companies'] ?? [], 'local_company_id') === ['default', '1', '2']);
    }

    public function test_sandbox_and_disabled_modes(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        config(['pcns.sandbox' => true]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $this->assertDatabaseHas('pcns_outbox', ['status' => 'sandbox']);
        $this->assertFalse(Outbox::dispatchOne(true));
        config(['pcns.enabled' => false]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $this->assertDatabaseCount('pcns_outbox', 1);
    }

    public function test_detectors_emit_inside_window_and_dedupe(): void
    {
        $this->enableRule('hrm_demo.employee.document_expiring', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        $this->enableRule('hrm_demo.probation.ending', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        $expiry = now()->addDays(10)->toDateString();
        DB::table('new_employee_documents')->insert([
            'employeeId' => 1, 'docType' => 'passport', 'docNo' => 'P-778899',
            'issueDate' => now()->subYears(5)->toDateString(), 'expiryDate' => $expiry,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        // Probation ends in five days: joined six months ago minus five days.
        DB::table('employee_facilities')->insert([
            'employeeId' => 2, 'sectorId' => 1, 'companyId' => 2, 'shiftId' => null,
            'jDate' => now()->subMonths(6)->addDays(5)->toDateString(), 'probationPeriod' => '6 months',
            'status' => 'approved', 'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->artisan('pcns:scan')->assertSuccessful();

        $document = json_decode(
            DB::table('pcns_outbox')->where('event_key', 'hrm_demo.employee.document_expiring')->value('payload'),
            true
        );
        $this->assertSame('hrm_demo.employee.document_expiring', $document['event_type']);
        $this->assertSame('employee', $document['record']['type']);
        $this->assertSame('1', $document['record']['id']);
        $this->assertSame('hrm_demo.employee.view', $document['link']['route_key']);
        $this->assertSame('1', $document['company_ref']);
        $this->assertSame([['user_id' => '1']], $document['recipients']);
        $this->assertSame('Employee document expiring', $document['notification']['title']['en']);
        $this->assertStringContainsString('P-778899', $document['notification']['body']['en']);
        $this->assertStringContainsString($expiry, $document['notification']['body']['en']);
        $this->assertNotEmpty($document['notification']['title']['bn']);

        $probation = json_decode(
            DB::table('pcns_outbox')->where('event_key', 'hrm_demo.probation.ending')->value('payload'),
            true
        );
        $this->assertSame('2', $probation['record']['id']);
        $this->assertSame('2', $probation['company_ref']);
        $this->assertStringContainsString(
            'joined '.now()->subMonths(6)->addDays(5)->toDateString(),
            $probation['notification']['body']['en']
        );
        $this->assertNotEmpty($probation['notification']['body']['bn']);

        $count = DB::table('pcns_outbox')->count();
        $this->assertSame(2, $count);
        $this->artisan('pcns:scan')->assertSuccessful();
        $this->assertSame($count, DB::table('pcns_outbox')->count());
    }

    public function test_leave_and_payroll_hooks_emit_inside_transactions(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        $this->enableRule('hrm_demo.leave.approved', [
            'recipients' => [['kind' => 'requester', 'ref' => null]],
        ]);
        $this->enableRule('hrm_demo.leave.rejected', [
            'recipients' => [['kind' => 'requester', 'ref' => null]],
        ]);
        $this->enableRule('hrm_demo.payroll.approved', [
            'recipients' => [['kind' => 'requester', 'ref' => null]],
        ]);

        // 1) LeaveController@store
        $this->loginAs($this->admin)->postJson('/api/v1/leaves', [
            'employeeId' => 1,
            'leaveTypeId' => 1,
            'startDate' => now()->addDays(30)->toDateString(),
            'endDate' => now()->addDays(31)->toDateString(),
            'reason' => 'PCNS hook test',
        ])->assertOk();
        $this->assertDatabaseHas('pcns_outbox', ['event_key' => 'hrm_demo.leave.submitted']);
        $leaveId = (int) DB::table('leaves')->max('id');

        // 2) LeaveStatusService::changeStatus (approved, then rejected on a second row)
        $this->actingAs($this->admin);
        app(LeaveStatusService::class)->changeStatus($leaveId, 'approved', 1);
        $this->assertDatabaseHas('pcns_outbox', ['event_key' => 'hrm_demo.leave.approved']);
        $payload = json_decode(DB::table('pcns_outbox')->where('event_key', 'hrm_demo.leave.approved')->value('payload'), true);
        $this->assertSame((string) $leaveId, $payload['record']['id']);
        $this->assertSame('hrm_demo.leave.view', $payload['link']['route_key']);
        $this->assertSame([['user_id' => '1']], $payload['recipients']);

        $otherLeaveId = DB::table('leaves')->insertGetId([
            'employeeId' => 1, 'leaveTypeId' => 1,
            'startDate' => now()->addDays(40)->toDateString(), 'endDate' => now()->addDays(41)->toDateString(),
            'reason' => 'Second', 'crBy' => '1', 'status' => 'pending',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        app(LeaveStatusService::class)->changeStatus((int) $otherLeaveId, 'declined', 1);
        $this->assertDatabaseHas('pcns_outbox', ['event_key' => 'hrm_demo.leave.rejected']);

        // 3) PayrollController@statusUpdate
        $this->loginAs($this->admin)->postJson('/api/v1/pay/status/update/1', ['status' => 'approved'])->assertOk();
        $this->assertDatabaseHas('pcns_outbox', ['event_key' => 'hrm_demo.payroll.approved']);
        $payroll = json_decode(DB::table('pcns_outbox')->where('event_key', 'hrm_demo.payroll.approved')->value('payload'), true);
        $this->assertSame('1', $payroll['record']['id']);
        $this->assertSame('hrm_demo.payroll.view', $payroll['link']['route_key']);
        $this->assertSame('1', $payroll['company_ref']);
        $this->assertStringContainsString('2026-1', $payroll['notification']['body']['en']);
        $this->assertStringContainsString('Rahim Uddin', $payroll['notification']['body']['en']);
    }

    public function test_after_commit_attempts_immediate_dispatch(): void
    {
        config(['pcns.dispatch_after_commit' => true]);
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        Http::fake(function ($request) {
            $body = json_decode($request->body(), true);

            return Http::response(['success' => true, 'data' => ['event_id' => $body['event_id']]], 200);
        });
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $this->assertDatabaseHas('pcns_outbox', ['status' => 'sent', 'attempts' => 1]);
        Http::assertSentCount(1);
    }
}
