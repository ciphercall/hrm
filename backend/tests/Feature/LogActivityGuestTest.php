<?php

namespace Tests\Feature;

use App\Models\LogActivity;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\TestCase;

class LogActivityGuestTest extends TestCase
{
    use DatabaseTransactions;

    private function activeUser(array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ], $overrides));
    }

    public function test_a_failed_login_returns_401_and_logs_a_guest_row(): void
    {
        $user = $this->activeUser();

        $response = $this->postJson('/api/v1/a/login', [
            'email' => $user->email,
            'password' => 'wrong-password-123',
        ]);

        $response->assertStatus(401);
        $response->assertJsonPath('success', false);
        $response->assertJsonPath('message', 'Invalid credentials.');

        $this->assertDatabaseHas('log_activities', [
            'subject' => 'Login failed: Wrong credentials.',
            'user_id' => null,
        ]);
    }

    public function test_a_successful_login_logs_the_user_id(): void
    {
        $user = $this->activeUser();

        $response = $this->postJson('/api/v1/a/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);

        $this->assertDatabaseHas('log_activities', [
            'subject' => 'Login successful for ' . $user->email,
            'user_id' => $user->id,
        ]);
    }

    public function test_the_activity_log_list_handles_guest_rows(): void
    {
        $user = $this->activeUser();

        LogActivity::create([
            'subject' => 'Guest activity for the list endpoint',
            'url' => 'http://localhost/api/v1/a/login',
            'method' => 'POST',
            'ip' => '127.0.0.1',
            'agent' => 'phpunit',
            'user_id' => null,
        ]);

        $response = $this->withToken(JWTAuth::fromUser($user))
            ->getJson('/api/v1/get/log/list');

        $response->assertOk();

        $guestRow = collect($response->json('data'))
            ->firstWhere('subject', 'Guest activity for the list endpoint');

        $this->assertNotNull($guestRow);
        $this->assertNull($guestRow['user_id']);
        $this->assertNull($guestRow['user_name']);
    }
}
