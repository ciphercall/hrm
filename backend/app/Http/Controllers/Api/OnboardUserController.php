<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\UserOnboardingService;
use Illuminate\Http\Request;

class OnboardUserController extends Controller
{
    public function __construct(private UserOnboardingService $onboarding)
    {
    }

    public function options()
    {
        if (! $this->can($this->currentUser(), 'user.create')) {
            return response()->json(['message' => 'You are not authorized to add users.'], 403);
        }

        $role = $this->onboarding->resolveDefaultRole();

        return response()->json([
            'default_role' => $role ? ['id' => $role->id, 'name' => $role->roleName] : null,
            'linked_employee_ids' => User::whereNotNull('employeeId')
                ->pluck('employeeId')
                ->map(fn ($id) => (string) $id)
                ->unique()
                ->values(),
            'app' => $this->onboarding->appInfo(),
            'downloads' => $this->onboarding->downloads(),
        ], 200);
    }

    public function emailSuggestion(Request $request)
    {
        if (! $this->can($this->currentUser(), 'user.create')) {
            return response()->json(['message' => 'You are not authorized to add users.'], 403);
        }

        $data = $request->validate([
            'employeeId' => 'required|string|exists:employees,id',
        ]);

        return response()->json([
            'message' => 'Success!',
            'data' => $this->onboarding->suggestEmail((string) $data['employeeId']),
        ], 200);
    }

    public function store(Request $request)
    {
        if (! $this->can($this->currentUser(), 'user.create')) {
            return response()->json(['message' => 'You are not authorized to add users.'], 403);
        }

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'username' => 'nullable|string|max:255|unique:users,username',
            'password' => 'nullable|string|min:8|max:50',
            'employeeId' => 'required|string|exists:employees,id',
            'mobileAppAccess' => 'nullable|boolean',
        ]);

        if (User::where('employeeId', (string) $data['employeeId'])->exists()) {
            return response()->json([
                'message' => 'This employee is already linked to another user account.',
            ], 422);
        }

        $result = $this->onboarding->create($data);
        $result['user']->load('employee');

        return response()->json([
            'message' => 'User created successfully.',
            'data' => $this->onboarding->credentialsPayload($result['user']),
        ], 201);
    }

    public function credentials($userId)
    {
        if (! $this->can($this->currentUser(), 'user.create')) {
            return response()->json(['message' => 'You are not authorized to view user credentials.'], 403);
        }

        $user = User::with('employee')->find($userId);

        if (! $user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => $this->onboarding->credentialsPayload($user),
        ], 200);
    }

    private function currentUser(): User
    {
        return User::with('roles2.permissions')->findOrFail(auth()->id());
    }

    private function can(User $user, string $permission): bool
    {
        if ((int) ($user->isSuperAdmin ?? 0) === 1 || (int) ($user->isAdmin ?? 0) === 1) {
            return true;
        }

        return $user->roles2
            ->flatMap(fn ($role) => $role->permissions->pluck('name'))
            ->contains($permission);
    }
}
