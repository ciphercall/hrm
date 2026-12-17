<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\Role;
use App\Models\User;
use App\Models\UserHasRoles;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserOnboardingService
{
    private const DOWNLOAD_VARIANTS = [
        'arm64' => [
            'label' => 'Modern Android phones (arm64-v8a)',
            'file' => 'app-arm64-v8a-release.apk',
        ],
        'armv7' => [
            'label' => 'Older Android phones (armeabi-v7a)',
            'file' => 'app-armeabi-v7a-release.apk',
        ],
    ];

    public function resolveDefaultRole(): ?Role
    {
        $roleId = config('hrm_mobile.default_role_id');

        if ($roleId) {
            $role = Role::find($roleId);

            if ($role) {
                return $role;
            }
        }

        $name = trim((string) config('hrm_mobile.default_role_name'));

        if ($name === '') {
            return null;
        }

        $target = mb_strtolower($name);
        $roles = Role::all(['id', 'roleName']);

        return $roles->first(fn ($role) => mb_strtolower(trim((string) $role->roleName)) === $target)
            ?: $roles->first(fn ($role) => str_contains(mb_strtolower((string) $role->roleName), $target));
    }

    /**
     * @param  array{name:string,email:string,username?:?string,password?:?string,employeeId:string,mobileAppAccess?:mixed}  $data
     * @return array{user:User,password:string,role:?Role}
     */
    public function create(array $data): array
    {
        $password = isset($data['password']) && $data['password'] !== ''
            ? (string) $data['password']
            : $this->generatePassword();

        $role = $this->resolveDefaultRole();

        $user = DB::transaction(function () use ($data, $password, $role) {
            $user = User::create([
                'name' => trim($data['name']),
                'username' => isset($data['username']) && $data['username'] !== '' ? trim($data['username']) : null,
                'email' => strtolower(trim($data['email'])),
                'employeeId' => (string) $data['employeeId'],
                'mobileAppAccess' => filter_var($data['mobileAppAccess'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                'status' => 1,
                'password' => Hash::make($password),
                'initialPasswordEnc' => Crypt::encryptString($password),
                'initialPasswordSetAt' => now(),
            ]);

            if ($role) {
                UserHasRoles::create([
                    'userId' => (string) $user->id,
                    'roleId' => (string) $role->id,
                ]);
            }

            return $user;
        });

        return [
            'user' => $user,
            'password' => $password,
            'role' => $role,
        ];
    }

    /**
     * Permission check shared by the onboarding endpoints and the employee facility form.
     */
    public function userCan(User $user, string $permission): bool
    {
        if ((int) ($user->isSuperAdmin ?? 0) === 1 || (int) ($user->isAdmin ?? 0) === 1) {
            return true;
        }

        return $user->roles2
            ->flatMap(fn ($role) => $role->permissions->pluck('name'))
            ->contains($permission);
    }

    /**
     * Suggests the app login email for an employee: firstname.lastname.<emp_id>@gmail.com
     */
    public function suggestEmail(string $employeeId): array
    {
        $employee = Employee::find($employeeId);

        if (! $employee) {
            abort(404, 'Employee not found.');
        }

        $name = trim($employee->first_name.' '.$employee->last_name);
        $slug = str_replace('-', '.', (string) Str::slug($name));

        if ($slug === '') {
            $slug = 'employee';
        }

        $code = preg_replace('/[^a-z0-9]/i', '', (string) ($employee->emp_id ?: $employee->id));

        if ($code === '') {
            $code = (string) $employee->id;
        }

        $base = strtolower($slug.'.'.$code);
        $email = $base.'@gmail.com';
        $suffix = 1;

        while (User::where('email', $email)->exists()) {
            $suffix += 1;
            $email = $base.'.'.$suffix.'@gmail.com';
        }

        return [
            'employee_id' => (string) $employee->id,
            'employee_code' => $employee->emp_id,
            'name' => $name,
            'email' => $email,
        ];
    }

    public function findByEmployee(string $employeeId): ?User
    {
        return User::where('employeeId', (string) $employeeId)
            ->first();
    }

    /**
     * Edit-page view of the linked account. Never exposes the password.
     */
    public function appUserSummary(?User $user): ?array
    {
        if (! $user) {
            return null;
        }

        return [
            'id' => $user->id,
            'email' => $user->email,
            'username' => $user->username,
            'mobile_app_access' => $user->mobileAppAccess === null || (int) $user->mobileAppAccess === 1,
            'password_set_at' => $user->initialPasswordSetAt ? (string) $user->initialPasswordSetAt : null,
            'has_password' => $this->decryptPassword($user) !== null,
        ];
    }

    /**
     * Issues a fresh password and stores it the same way create() does.
     */
    public function resetPassword(User $user): string
    {
        $password = $this->generatePassword();

        $user->password = Hash::make($password);
        $user->initialPasswordEnc = Crypt::encryptString($password);
        $user->initialPasswordSetAt = now();
        $user->save();

        return $password;
    }

    public function credentialsPayload(User $user): array
    {
        $user->loadMissing('employee');

        $employee = $user->employee;
        $role = $user->roles2()->first();
        $password = $this->decryptPassword($user);
        $warnings = [];

        if ($password === null) {
            $warnings[] = 'The initial password is not stored for this account. Reset the password to issue new credentials.';
        }

        if ($user->mobileAppAccess !== null && (int) $user->mobileAppAccess === 0) {
            $warnings[] = 'Mobile app access is disabled for this account.';
        }

        if (! $role) {
            $warnings[] = 'No role is attached, so the mobile app will not show any module until a role is assigned.';
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'username' => $user->username,
            'password' => $password,
            'password_set_at' => $user->initialPasswordSetAt ? (string) $user->initialPasswordSetAt : null,
            'mobile_app_access' => $user->mobileAppAccess === null || (int) $user->mobileAppAccess === 1,
            'employee' => $employee ? [
                'id' => (string) $employee->id,
                'code' => $employee->emp_id,
                'name' => trim($employee->first_name.' '.$employee->last_name),
            ] : null,
            'role' => $role ? [
                'id' => $role->id,
                'name' => $role->roleName,
            ] : null,
            'app' => [
                'version' => config('hrm_mobile.app_version'),
                'published_at' => config('hrm_mobile.published_at'),
            ],
            'downloads' => $this->downloads(),
            'warnings' => $warnings,
        ];
    }

    public function downloads(): array
    {
        $downloads = [];

        foreach (self::DOWNLOAD_VARIANTS as $key => $variant) {
            $downloads[$key] = [
                'label' => $variant['label'],
                'file' => $variant['file'],
                'url' => $this->downloadUrl($key),
                'release_url' => config('hrm_mobile.apks.'.$key),
            ];
        }

        return $downloads;
    }

    public function appInfo(): array
    {
        return [
            'version' => config('hrm_mobile.app_version'),
            'published_at' => config('hrm_mobile.published_at'),
        ];
    }

    private function downloadUrl(string $abi): string
    {
        $base = trim((string) config('hrm_mobile.download_base_url'), '/');

        if (str_starts_with($base, 'http://') || str_starts_with($base, 'https://')) {
            return $base.'/'.$abi;
        }

        return url('/'.trim($base, '/').'/'.$abi);
    }

    private function decryptPassword(User $user): ?string
    {
        if (! $user->initialPasswordEnc) {
            return null;
        }

        try {
            return Crypt::decryptString($user->initialPasswordEnc);
        } catch (\Throwable $e) {
            return null;
        }
    }

    private function generatePassword(int $length = 12): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        $max = strlen($alphabet) - 1;
        $password = '';

        for ($i = 0; $i < $length; $i++) {
            $password .= $alphabet[random_int(0, $max)];
        }

        return $password;
    }
}
