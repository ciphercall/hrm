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
 * PCNS embedded-notification tests for HRM.
 *
 * phpunit.xml points at the real database, so this suite is hermetic: it builds
 * only the tables the code under test touches in an in-memory SQLite database,
 * runs the real pcns migrations (rules/permissions + the embedded inbox/events
 * tables) and asserts directly on pcns_notifications / pcns_events. Nothing
 * here needs RefreshDatabase, and no HTTP call is faked or expected: the
 * integration is embedded in this database.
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
            'pcns.origin' => 'http://127.0.0.1:5173',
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
        $embedded = require database_path('migrations/2026_12_28_000001_create_pcns_embedded_tables.php');
        $embedded->up();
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

    private function emitLeaveSubmitted(?string $suffix = null): void
    {
        $record = Events::leave(1);
        $this->assertNotNull($record);
        Outbox::emit(
            'hrm_demo.leave.submitted',
            $record,
            $suffix ? ['dedupe_suffix' => $suffix] : [],
        );
    }

    public function test_emit_requires_transaction_and_rolls_back_with_the_business_row(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);

        // Emitting outside the business transaction is a programming error.
        try {
            $this->emitLeaveSubmitted();
            $this->fail('Expected a LogicException when emitting outside a transaction.');
        } catch (\LogicException $e) {
            $this->assertSame('PCNS requires the business transaction', $e->getMessage());
        }
        $this->assertDatabaseCount('pcns_notifications', 0);
        $this->assertDatabaseCount('pcns_events', 0);

        DB::beginTransaction();
        $this->emitLeaveSubmitted();
        $this->assertDatabaseCount('pcns_notifications', 1);
        $this->assertDatabaseHas('pcns_notifications', [
            'user_id' => 1,
            'event_key' => 'hrm_demo.leave.submitted',
            'schema_version' => 1,
            'record_type' => 'leave',
            'record_id' => '1',
            'company_ref' => '1',
            'priority' => 'normal',
            'mandatory' => 0,
            'read_at' => null,
            'actor_ref' => null,
        ]);
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.leave.submitted',
            'schema_version' => 1,
            'record_type' => 'leave',
            'record_id' => '1',
            'company_ref' => '1',
            'recipient_count' => 1,
            'status' => 'delivered',
        ]);
        DB::rollBack();
        $this->assertDatabaseCount('pcns_notifications', 0);
        $this->assertDatabaseCount('pcns_events', 0);
        $this->assertDatabaseCount('pcns_dedupe', 0);
    }

    public function test_emit_creates_one_row_per_resolved_recipient(): void
    {
        // The seeded leave.submitted rule targets the reporting supervisor + approvers.
        $this->enableRule('hrm_demo.leave.submitted');
        $this->grantRole($this->leader, ['leave.submitted.notify']);

        DB::transaction(fn () => $this->emitLeaveSubmitted());

        $this->assertDatabaseCount('pcns_notifications', 2);
        foreach ([1, 3] as $userId) {
            $this->assertDatabaseHas('pcns_notifications', [
                'user_id' => $userId,
                'event_key' => 'hrm_demo.leave.submitted',
                'record_type' => 'leave',
                'record_id' => '1',
                'company_ref' => '1',
                'priority' => 'normal',
            ]);
        }
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.leave.submitted',
            'record_type' => 'leave',
            'record_id' => '1',
            'company_ref' => '1',
            'recipient_count' => 2,
            'status' => 'delivered',
        ]);

        $row = DB::table('pcns_notifications')->where('user_id', 3)->first();
        $this->assertNotNull($row);
        $title = json_decode((string) $row->title, true);
        $body = json_decode((string) $row->body, true);
        $this->assertSame('Leave request submitted', $title['en']);
        $this->assertNotEmpty($title['bn']);
        $this->assertStringContainsString('Rahim Uddin (E-001)', $body['en']);
        $this->assertStringContainsString('(#1)', $body['en']);
        $this->assertNotEmpty($body['bn']);
    }

    public function test_duplicate_emit_dedupes_and_reminders_follow_pending_status(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'reminder_minutes' => 10,
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);

        DB::transaction(function () {
            $this->emitLeaveSubmitted();
            $this->emitLeaveSubmitted();
        });
        $this->assertDatabaseCount('pcns_notifications', 1);
        $this->assertDatabaseCount('pcns_events', 1);

        $this->travel(20)->minutes();
        $this->artisan('pcns:reminders')->assertSuccessful();
        $this->assertDatabaseCount('pcns_notifications', 2);
        $this->assertDatabaseCount('pcns_events', 2);
        $reminder = DB::table('pcns_notifications')->orderByDesc('id')->first();
        $this->assertNotNull($reminder);
        $this->assertSame(1, (int) $reminder->user_id);
        $this->assertSame('hrm_demo.leave.submitted', $reminder->event_key);
        $this->assertSame('leave', $reminder->record_type);
        $this->assertSame('1', (string) $reminder->record_id);
        $this->assertSame('normal', $reminder->priority);
        $this->assertSame('Leave request submitted', json_decode((string) $reminder->title, true)['en']);

        // Once the leave is decided the pending candidate list is empty.
        DB::table('leaves')->where('id', 1)->update(['status' => 'approved']);
        $this->travel(20)->minutes();
        $this->artisan('pcns:reminders')->assertSuccessful();
        $this->assertDatabaseCount('pcns_notifications', 2);
        $this->assertDatabaseCount('pcns_events', 2);
        Http::assertNothingSent();
    }

    public function test_rule_preview_version_and_permissions(): void
    {
        $path = '/api/v1/pcns/rules';
        $this->loginAs($this->admin)->getJson($path)
            ->assertOk()
            ->assertJsonCount(6, 'rules')
            ->assertJsonPath('outbox', [])
            ->assertJsonPath('paused', false);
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

    public function test_inbox_list_filters_read_state_and_cursor(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());

        $this->loginAs($this->admin);
        $leave = DB::table('leaves')->where('id', 1)->first();
        $inbox = $this->getJson('/api/v1/pcns/inbox')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.event_key', 'hrm_demo.leave.submitted')
            ->assertJsonPath('data.0.route_key', 'hrm_demo.leave.view')
            ->assertJsonPath('data.0.user_id', 1)
            ->assertJsonPath('data.0.schema_version', 1)
            ->assertJsonPath('data.0.record_type', 'leave')
            ->assertJsonPath('data.0.record_id', '1')
            ->assertJsonPath('data.0.company_ref', '1')
            ->assertJsonPath('data.0.priority', 'normal')
            ->assertJsonPath('data.0.mandatory', false)
            ->assertJsonPath('data.0.unread', true)
            ->assertJsonPath('data.0.read_at', null)
            ->assertJsonPath('data.0.title.en', 'Leave request submitted')
            ->assertJsonPath(
                'data.0.body.en',
                'Rahim Uddin (E-001) requested 2 day(s) of Casual Leave from '
                    .$leave->startDate.' to '.$leave->endDate.' (#1).'
            );
        $row = $inbox->json('data.0');
        $this->assertEqualsCanonicalizing(['bn', 'en'], array_keys($row['title']));
        $this->assertEqualsCanonicalizing(['bn', 'en'], array_keys($row['body']));
        $this->assertNotEmpty($row['title']['bn']);
        $this->assertNotEmpty($row['body']['bn']);

        $this->getJson('/api/v1/pcns/inbox/unread-count')->assertOk()->assertJsonPath('data.unread', 1);
        $this->getJson('/api/v1/pcns/inbox?priority=normal')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/pcns/inbox?priority=high')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/pcns/inbox?company=1')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/pcns/inbox?company=999')->assertForbidden();
        $this->getJson('/api/v1/pcns/inbox?unread=1')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/pcns/inbox?user_id=2')->assertStatus(422);

        $readId = (int) $row['id'];
        $this->patchJson('/api/v1/pcns/inbox/'.$readId.'/read')->assertOk()->assertJsonPath('success', true);
        $this->getJson('/api/v1/pcns/inbox/unread-count')->assertOk()->assertJsonPath('data.unread', 0);
        $this->assertNotNull(DB::table('pcns_notifications')->where('id', $readId)->value('read_at'));
        // Reading an already-read row is a no-op success; unknown ids are 404.
        $this->patchJson('/api/v1/pcns/inbox/'.$readId.'/read')->assertOk()->assertJsonPath('success', true);
        $this->patchJson('/api/v1/pcns/inbox/99999/read')->assertNotFound();
        $read = $this->getJson('/api/v1/pcns/inbox')->assertOk()->json('data.0');
        $this->assertFalse($read['unread']);
        $this->assertNotNull($read['read_at']);

        DB::transaction(fn () => $this->emitLeaveSubmitted('second'));
        $this->assertDatabaseCount('pcns_notifications', 2);
        $throughId = (int) DB::table('pcns_notifications')->max('id');
        $this->postJson('/api/v1/pcns/inbox/read-all')
            ->assertOk()
            ->assertJsonPath('data.updated', 1)
            ->assertJsonPath('data.through_id', $throughId);
        $this->getJson('/api/v1/pcns/inbox/unread-count')->assertOk()->assertJsonPath('data.unread', 0);

        foreach ([3, 2, 1] as $i) {
            DB::table('pcns_notifications')->insert([
                'user_id' => 1,
                'event_key' => 'hrm_demo.leave.submitted',
                'schema_version' => 1,
                'record_type' => 'leave',
                'record_id' => (string) (10 + $i),
                'company_ref' => '1',
                'title' => json_encode(['en' => 'Row '.$i, 'bn' => 'Row '.$i]),
                'body' => json_encode(['en' => 'Body '.$i, 'bn' => 'Body '.$i]),
                'priority' => 'normal',
                'created_at' => now()->subMinutes($i),
                'updated_at' => now()->subMinutes($i),
            ]);
        }
        $first = $this->getJson('/api/v1/pcns/inbox?limit=2')->assertOk()->assertJsonCount(2, 'data');
        $cursor = $first->json('next_cursor');
        $this->assertNotNull($cursor);
        $second = $this->getJson('/api/v1/pcns/inbox?limit=2&cursor='.urlencode($cursor))
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $cursor = $second->json('next_cursor');
        $this->assertNotNull($cursor);
        $third = $this->getJson('/api/v1/pcns/inbox?limit=2&cursor='.urlencode($cursor))
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->assertNull($third->json('next_cursor'));
        $ids = array_merge(
            array_column($first->json('data'), 'id'),
            array_column($second->json('data'), 'id'),
            array_column($third->json('data'), 'id')
        );
        $this->assertCount(5, array_unique($ids));
    }

    public function test_inbox_isolation_between_users(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $row = DB::table('pcns_notifications')->first();
        $this->assertNotNull($row);
        $this->assertSame(1, (int) $row->user_id);

        $this->loginAs($this->leader);
        $this->getJson('/api/v1/pcns/inbox')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/pcns/inbox/unread-count')->assertOk()->assertJsonPath('data.unread', 0);
        $this->patchJson('/api/v1/pcns/inbox/'.$row->id.'/read')->assertNotFound();
        $this->assertNull(DB::table('pcns_notifications')->where('id', $row->id)->value('read_at'));
    }

    public function test_resolve_link_checks_route_record_and_access(): void
    {
        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.leave.view')
            ->assertOk()
            ->assertExactJson(['path' => '/leave-details/1']);
        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.employee.view')
            ->assertOk()
            ->assertExactJson(['path' => '/employee-details/1']);
        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.payroll.view')
            ->assertOk()
            ->assertExactJson(['path' => '/payroll-details/1']);

        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.unknown')
            ->assertStatus(422);
        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=abc&route_key=hrm_demo.leave.view')
            ->assertStatus(422);
        $this->loginAs($this->admin)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=999&route_key=hrm_demo.leave.view')
            ->assertForbidden();
        // A user without the leave notify permissions cannot open the record.
        $this->loginAs($this->plain)
            ->getJson('/api/v1/pcns/inbox/resolve?record_id=1&route_key=hrm_demo.leave.view')
            ->assertForbidden();
    }

    public function test_event_matrix_and_local_context(): void
    {
        $this->assertCount(6, Events::all());
        $this->assertCount(3, Events::routes());
        foreach (Events::all() as $key => $def) {
            $this->assertStringStartsWith('hrm_demo.', $key);
            $this->assertStringStartsWith('hrm_demo.', $def['route_key']);
            $this->assertStringContainsString('{id}', Events::routes()[$def['route_key']]['url_pattern']);
            $this->assertNotEmpty($def['permission']);
            $this->assertDatabaseHas('permissions', ['name' => $def['permission']]);
        }
        $this->assertDatabaseHas('permissions', ['name' => 'notification.manage']);
        // Permissions carry no app prefix and are seeded once per event.
        $seeded = DB::table('permissions')->pluck('name')->all();
        $this->assertContains('leave.submitted.notify', $seeded);
        $this->assertNotContains('hrm_demo.leave.submitted.notify', $seeded);
        $count = DB::table('permissions')->count();
        $migration = require database_path('migrations/2026_12_21_120000_create_pcns_tables.php');
        $seed = new \ReflectionMethod($migration, 'seedPermissions');
        $seed->setAccessible(true);
        $seed->invoke($migration);
        $this->assertSame($count, DB::table('permissions')->count());

        $this->loginAs($this->admin)->getJson('/api/v1/pcns/context')
            ->assertOk()
            ->assertJsonPath('socket', false)
            ->assertJsonPath('enabled', true)
            ->assertJsonPath('manage', true)
            ->assertJsonPath('sandbox', false)
            ->assertJsonCount(6, 'events');
        $this->getJson('/api/v1/pcns/socket-token')
            ->assertOk()
            ->assertJsonPath('user_id', 1)
            ->assertJsonPath('token', null)
            ->assertJsonPath('key_id', null)
            ->assertJsonPath('socket', false)
            ->assertJsonPath('url', null)
            ->assertJsonPath('key', null)
            ->assertJsonPath('channel', 'private-user.1');
        $this->postJson('/api/v1/pcns/socket-authorize', ['socket_id' => '1.2', 'token' => 'x'])
            ->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_sandbox_and_disabled_modes(): void
    {
        $this->enableRule('hrm_demo.leave.submitted', [
            'recipients' => [['kind' => 'approver', 'ref' => null]],
        ]);
        config(['pcns.sandbox' => true]);
        DB::transaction(fn () => $this->emitLeaveSubmitted());
        $this->assertDatabaseCount('pcns_notifications', 0);
        $this->assertDatabaseCount('pcns_events', 1);
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.leave.submitted',
            'status' => 'sandbox',
            'recipient_count' => 1,
        ]);

        config(['pcns.sandbox' => false, 'pcns.enabled' => false]);
        DB::transaction(fn () => $this->emitLeaveSubmitted('again'));
        $this->assertDatabaseCount('pcns_notifications', 0);
        $this->assertDatabaseCount('pcns_events', 1);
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

        $document = DB::table('pcns_notifications')
            ->where('event_key', 'hrm_demo.employee.document_expiring')
            ->first();
        $this->assertNotNull($document);
        $this->assertSame(1, (int) $document->user_id);
        $this->assertSame('employee', $document->record_type);
        $this->assertSame('1', (string) $document->record_id);
        $this->assertSame('1', (string) $document->company_ref);
        $this->assertSame('high', $document->priority);
        $this->assertSame(0, (int) $document->mandatory);
        $docTitle = json_decode((string) $document->title, true);
        $docBody = json_decode((string) $document->body, true);
        $this->assertSame('Employee document expiring', $docTitle['en']);
        $this->assertNotEmpty($docTitle['bn']);
        $this->assertStringContainsString('P-778899', $docBody['en']);
        $this->assertStringContainsString($expiry, $docBody['en']);
        $this->assertNotEmpty($docBody['bn']);

        $probation = DB::table('pcns_notifications')
            ->where('event_key', 'hrm_demo.probation.ending')
            ->first();
        $this->assertNotNull($probation);
        $this->assertSame(1, (int) $probation->user_id);
        $this->assertSame('2', (string) $probation->record_id);
        $this->assertSame('2', (string) $probation->company_ref);
        $probationBody = json_decode((string) $probation->body, true);
        $this->assertStringContainsString(
            'joined '.now()->subMonths(6)->addDays(5)->toDateString(),
            $probationBody['en']
        );
        $this->assertNotEmpty($probationBody['bn']);

        $this->assertDatabaseCount('pcns_notifications', 2);
        $this->assertDatabaseCount('pcns_events', 2);
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.employee.document_expiring',
            'record_type' => 'employee',
            'record_id' => '1',
            'status' => 'delivered',
            'recipient_count' => 1,
        ]);
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.probation.ending',
            'record_type' => 'employee',
            'record_id' => '2',
            'status' => 'delivered',
            'recipient_count' => 1,
        ]);

        $count = DB::table('pcns_notifications')->count();
        $this->artisan('pcns:scan')->assertSuccessful();
        $this->assertSame($count, DB::table('pcns_notifications')->count());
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
        $this->assertDatabaseHas('pcns_notifications', [
            'event_key' => 'hrm_demo.leave.submitted',
            'user_id' => 1,
            'record_type' => 'leave',
        ]);
        $leaveId = (int) DB::table('leaves')->max('id');

        // 2) LeaveStatusService::changeStatus (approved, then declined on a second row)
        $this->actingAs($this->admin);
        app(LeaveStatusService::class)->changeStatus($leaveId, 'approved', 1);
        $approved = DB::table('pcns_notifications')->where('event_key', 'hrm_demo.leave.approved')->first();
        $this->assertNotNull($approved);
        $this->assertSame('leave', $approved->record_type);
        $this->assertSame((string) $leaveId, (string) $approved->record_id);
        $this->assertSame(1, (int) $approved->user_id);
        $this->assertNotEmpty(json_decode((string) $approved->body, true)['en']);

        $otherLeaveId = DB::table('leaves')->insertGetId([
            'employeeId' => 1, 'leaveTypeId' => 1,
            'startDate' => now()->addDays(40)->toDateString(), 'endDate' => now()->addDays(41)->toDateString(),
            'reason' => 'Second', 'crBy' => '1', 'status' => 'pending',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        app(LeaveStatusService::class)->changeStatus((int) $otherLeaveId, 'declined', 1);
        $this->assertDatabaseHas('pcns_notifications', [
            'event_key' => 'hrm_demo.leave.rejected',
            'record_type' => 'leave',
            'record_id' => (string) $otherLeaveId,
            'user_id' => 1,
        ]);

        // 3) PayrollController@statusUpdate
        $this->loginAs($this->admin)->postJson('/api/v1/pay/status/update/1', ['status' => 'approved'])->assertOk();
        $payroll = DB::table('pcns_notifications')->where('event_key', 'hrm_demo.payroll.approved')->first();
        $this->assertNotNull($payroll);
        $this->assertSame('payroll', $payroll->record_type);
        $this->assertSame('1', (string) $payroll->record_id);
        $this->assertSame('1', (string) $payroll->company_ref);
        $payrollBody = json_decode((string) $payroll->body, true);
        $this->assertStringContainsString('2026-1', $payrollBody['en']);
        $this->assertStringContainsString('Rahim Uddin', $payrollBody['en']);
    }

    public function test_demo_seed_writes_local_inbox_row(): void
    {
        $this->artisan('pcns:demo-seed')->assertSuccessful();
        $this->assertDatabaseHas('pcns_notifications', [
            'event_key' => 'hrm_demo.leave.submitted',
            'user_id' => 1,
            'record_type' => 'leave',
            'record_id' => '1',
        ]);
        $this->assertDatabaseHas('pcns_events', [
            'event_key' => 'hrm_demo.leave.submitted',
            'recipient_count' => 1,
            'status' => 'delivered',
        ]);
    }
}
