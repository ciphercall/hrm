<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use JWTAuth;
use Tests\TestCase;

class OnboardUserTest extends TestCase
{
    // The inherited migration set cannot be replayed from scratch (a legacy view
    // uses unquoted camelCase columns), so exercise the real schema in a
    // transaction that is rolled back after every test.
    use DatabaseTransactions;

    private User $admin;
    private string $token;
    private Employee $employee;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['isAdmin' => 1]);
        $this->token = JWTAuth::fromUser($this->admin);

        Role::create(['roleName' => 'Employee']);
        config(['hrm_mobile.default_role_id' => null, 'hrm_mobile.default_role_name' => 'Employee']);

        $this->employee = Employee::create([
            'emp_id' => 'emp-test-1',
            'first_name' => 'Rakib',
            'last_name' => 'Hasan',
            'email' => 'rakib@example.com',
            'phone_number' => '01700000000',
            'status' => 'approved',
        ]);
    }

    public function test_it_creates_a_user_with_encrypted_credentials_and_returns_them(): void
    {
        $response = $this->withToken($this->token)->postJson('/api/v1/onboard-user', [
            'name' => 'Rakib Hasan',
            'email' => 'Rakib@Example.com',
            'password' => 'SecretPass123',
            'employeeId' => (string) $this->employee->id,
            'mobileAppAccess' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.email', 'rakib@example.com')
            ->assertJsonPath('data.password', 'SecretPass123')
            ->assertJsonPath('data.mobile_app_access', true)
            ->assertJsonPath('data.role.name', 'Employee')
            ->assertJsonStructure(['data' => ['downloads' => ['arm64' => ['url'], 'armv7' => ['url']]]]);

        $user = User::where('email', 'rakib@example.com')->firstOrFail();

        $this->assertSame((string) $this->employee->id, (string) $user->employeeId);
        $this->assertSame(1, (int) $user->mobileAppAccess);
        $this->assertTrue(Hash::check('SecretPass123', $user->password));
        $this->assertSame('SecretPass123', Crypt::decryptString($user->initialPasswordEnc));
        $this->assertDatabaseHas('user_has_roles', ['userId' => (string) $user->id]);

        $this->withToken($this->token)
            ->getJson('/api/v1/onboard-user/'.$user->id.'/credentials')
            ->assertOk()
            ->assertJsonPath('data.email', 'rakib@example.com')
            ->assertJsonPath('data.password', 'SecretPass123');
    }

    public function test_it_rejects_an_employee_already_linked_to_a_user(): void
    {
        User::factory()->create(['employeeId' => (string) $this->employee->id]);

        $this->withToken($this->token)->postJson('/api/v1/onboard-user', [
            'name' => 'Second User',
            'email' => 'second@example.com',
            'password' => 'SecretPass123',
            'employeeId' => (string) $this->employee->id,
            'mobileAppAccess' => true,
        ])->assertStatus(422)
            ->assertJsonPath('message', 'This employee is already linked to another user account.');
    }

    public function test_mobile_login_is_blocked_when_mobile_app_access_is_off(): void
    {
        $user = User::factory()->create([
            'email' => 'mobile-off@example.com',
            'password' => Hash::make('SecretPass123'),
            'status' => 1,
            'mobileAppAccess' => 0,
        ]);

        $this->assertNotNull($user);

        $this->postJson('/api/v1/a/login', [
            'email' => 'mobile-off@example.com',
            'password' => 'SecretPass123',
        ])->assertStatus(403)
            ->assertJsonPath('message', 'Mobile app access is disabled for this account.');
    }

    public function test_mobile_login_works_with_the_printed_password(): void
    {
        $this->withToken($this->token)->postJson('/api/v1/onboard-user', [
            'name' => 'Mobile On',
            'email' => 'mobile-on@example.com',
            'password' => 'PrintedPass123',
            'employeeId' => (string) $this->employee->id,
            'mobileAppAccess' => true,
        ])->assertCreated();

        $this->postJson('/api/v1/a/login', [
            'email' => 'mobile-on@example.com',
            'password' => 'PrintedPass123',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['token']);
    }

    public function test_apk_download_route_redirects_to_the_configured_release(): void
    {
        $this->get('/app/attendance/arm64')
            ->assertStatus(302)
            ->assertRedirect(config('hrm_mobile.apks.arm64'));

        $this->get('/app/attendance/nope')->assertNotFound();
    }
}
