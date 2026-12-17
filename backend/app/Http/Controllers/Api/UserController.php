<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminUserRequest;
use App\Http\Resources\UserResource;
use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use App\Models\MobileBiometricCredential;
use App\Models\Sector;
use App\Models\User;
use App\Models\UserHasRoles;
use App\Models\UserManagesSectors;
use Illuminate\Http\Request;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Facades\Route;
use Spatie\Permission\Models\Role;
use function PHPUnit\Framework\isEmpty;

// okkkkkkk
class UserController extends Controller
{

    public function clear()
    {
        Artisan::call('config:clear');
        Artisan::call('cache:clear');
        Artisan::call('config:cache');
        Artisan::call('route:clear');
        Artisan::call('view:clear');
        return response()->json([
            'message' => 'successful!'
        ], 200);
    }

    //   public function allUser()
    //   {
    //     try {
    //       $users = User::with(['roles.role', 'sectors.sector'])->latest()->get();
    //       return response()->json(['users' => UserResource::collection($users)]);
    //     } catch (DecryptException $e) {
    //       abort(404);
    //     }
    //   }

    public function allUser(Request $request)
    {
        //$username = $request->username ?? null;
        $userId = $request->userId ?? null;
        $email = $request->email ?? null;
        $employeeId = $request->employeeId ?? null;
        $zoneId = $request->zoneId ?? null;

        $query = User::with(['roles.role', 'sectors.sector'])->latest();

        // Filter by username
        // if ($username) {
        //     $query->where('username', 'LIKE', '%' . $username . '%');
        // }

        // User filter
        if ($userId) {
            $query->where('id', $userId);
        }

        // Filter by email
        if ($email) {
            //$query->orWhere('email', $email);
            $query->where('email', $email);
        }

        // Filter by employee
        if ($employeeId) {
            $query->where('employeeId', $employeeId);
        }

        // Zone filter
        if ($zoneId) {
            $query->whereJsonContains('zoneId', (int) $zoneId);
        }

        $users = $query->get();

        // Check if any users found
        if ($users->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }

        // Use the UserResource to transform the data
        $transformedUsers = UserResource::collection($users);

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedUsers
        ], 200);
    }

    public function userFilter(Request $request)
    {
        $isAdmin = $request->isAdmin;
        $isSuperAdmin = $request->isSuperAdmin;
        $employeeId = $request->employeeId;
        $userData =  User::with(['employee', 'roles.role', 'sectors.sector'])
            ->where('employeeId', $employeeId)
            ->orWhere('isSuperAdmin', $isSuperAdmin)
            ->orWhere('isAdmin', $isAdmin)->get();
        if ($userData->isEmpty()) {
            return response()->json([
                'message' => 'data not found!'
            ], 200);
        }
        return response()->json([
            'message' => 'data get successfully!',
            'users' => UserResource::collection($userData)
        ]);
    }


    public function getAdminUser($userId)
    {
        try {
            $users = User::with(['employee', 'roles.role', 'sectors.sector'])->find($userId);
            return response()->json(new UserResource($users));
        } catch (DecryptException $e) {
            abort(404);
        }
    }

    public function storeAdminUser(Request $request)
    {
        $roleIds = $request->roleIds ?? [];
        $sectorIds = $request->sectorIds ?? [];
        $zoneIds = $request->zoneId ?? [];

        try {
            $user = User::create([
                'name' => $request->name,
                'username' => $request->username,
                'email' => trim(strtolower($request->input('email'))),
                'isAdmin' => $request->isAdmin,
                'isSuperAdmin' => $request->isSuperAdmin,
                'employeeId' => $request->employeeId,
                // ADD
                'zoneId' => $zoneIds,
                'employeeCount' => $request->employeeCount,
                'status' => 1,
                'password' => Hash::make($request->input('password'))
            ]);

            foreach ($roleIds as $role) {
                $data = new UserHasRoles();
                $data->userId = $user->id;
                $data->roleId = $role;
                $data->save();
            }

            foreach ($sectorIds as $sectors) {
                $sector = new UserManagesSectors();
                $sector->sectorId = $sectors;
                $sector->userId = $user->id;
                $sector->save();
            }

            return response()->json(['message' => 'User created successfully'], 200);
        } catch (DecryptException $e) {
            abort(404);
        }
    }

    public function updateAdminUser(Request $request, $userId)
    {
        $roleIds = $request->input('roleIds', []);
        $sectorIds = $request->input('sectorIds', []);

        // TODO validate roleIds and sectorIds to have integers only
        try {
            $user = User::findOrFail($userId);

            $zoneIds = $request->has('zoneId')
                ? $request->input('zoneId')
                : $user->zoneId;

            $employeeCount = $request->has('employeeCount')
                ? $request->input('employeeCount')
                : $user->employeeCount;


            $user->update([
                'name' => $request->name ?? $user->name,
                'username' => $request->username ?? $user->username,
                'isAdmin' => $request->isAdmin ?? $user->isAdmin,
                'isSuperAdmin' => $request->isSuperAdmin ?? $user->isSuperAdmin,
                'isBanned' => $request->isBanned ?? $user->isBanned,
                'email' => $request->email ? trim(strtolower($request->input('email'))) : $user->email,
                'employeeId' => $request->employeeId,
                // ADD
                'zoneId' => $zoneIds,
                'employeeCount' => $employeeCount,
                'password' => $request->password ? Hash::make($request->input('password')) : $user->password,
            ]);

            $data = UserHasRoles::where('userId', $userId)->get();
            foreach ($data as $value) {
                $value->delete();
            }
            foreach ($roleIds as $role) {
                $data = new UserHasRoles();
                $data->userId = $user->id;
                $data->roleId = $role;
                $data->save();
            }
            $data = UserManagesSectors::where('userId', $userId)->get();
            foreach ($data as $value) {
                $value->delete();
            }
            foreach ($sectorIds as $sectors) {
                $sector = new UserManagesSectors();
                $sector->sectorId = $sectors;
                $sector->userId = $user->id;
                $sector->save();
            }
            return response()->json(['message' => 'User updated successfully'], 200);
        } catch (\Exception $e) {
            return response()->json(['error' => 'User not found', 'error' => $e], 404);
        }
    }

    public function deleteUser($userId)
    {
        $user = User::find($userId);
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if ($user->isSuperAdmin === '1') {
            return response()->json(['message' => 'Cannot Delete Super Admin'], 403);
        }

        $user->delete();
        $data = UserHasRoles::where('userId', $userId)->get();
        foreach ($data as $value) {
            $value->delete();
        }
        $data = UserManagesSectors::where('userId', $userId)->get();
        foreach ($data as $value) {
            $value->delete();
        }
        return response()->json(['message' => 'User delete successfully'], 200);
    }

    public function statusUpdate(Request $request, $id)
    {
        $user = User::find($id);
        $user->status = $request->status;
        $user->update();
        return response()->json([
            'message' => 'User Status change successfully',
        ], 200);
    }


    public function getSelf()
    {
        $userId = auth()->user()->id;

        $user = User::with(['roles2.permissions', 'employee'])->where('id', $userId)->first();

        // Extract permission names from roles
        $permissionNames = collect($user->roles2)->flatMap(function ($role) {
            return collect($role->permissions)->pluck('name');
        })->unique()->values()->all();

        $user['permissions'] = $permissionNames;
        $user['zoneId'] = $user->zoneId ?? [];
        $user['employeeCount'] = $user->employeeCount;

        $employeeId = is_numeric($user->employeeId) ? (int) $user->employeeId : null;
        $faceRegistration = null;
        if ($employeeId !== null) {
            $faceRegistration = FaceRegistrationAndroid::query()
                ->activePrimary()
                ->where('employeeId', $employeeId)
                ->latest('id')
                ->first();
        }

        $user['face_registration'] = $faceRegistration?->toMobilePayload();

        $user['biometric_preferences'] = MobileBiometricCredential::preferencesFrom($user->mobileBiometricPrefs);
        $user['biometric_credentials'] = $employeeId === null
            ? []
            : MobileBiometricCredential::query()
                ->active()
                ->where('employeeId', $employeeId)
                ->orderByDesc('id')
                ->get()
                ->map(fn (MobileBiometricCredential $credential) => $credential->toMobilePayload())
                ->values()
                ->all();
        $user->offsetUnset('mobileBiometricPrefs');

        $facility = null;
        if ($employeeId !== null) {
            $facility = EmployeeFacility::query()
                ->with([
                    'sector:id,name',
                    'department:id,name',
                    'designation:id,name',
                    'shift:id,shiftName,startTime,endTime',
                ])
                ->where('employeeId', $employeeId)
                ->whereIn('status', ['approved', 'Approved'])
                ->latest('id')
                ->first();
        }

        $employeeName = trim(($user->employee?->first_name ?? '') . ' ' . ($user->employee?->last_name ?? ''));
        if ($employeeName !== '') {
            $user['name'] = $employeeName;
        }

        $user['employee_id'] = $user->employee?->emp_id ?? $user->employeeId;
        $user['designation'] = $facility?->designation?->name;
        $user['department'] = $facility?->department?->name;
        $user['sector'] = $facility?->sector?->name;
        $user['joiningDate'] = $facility?->jDate ?? $user->employee?->doj;
        $user['phone'] = $user->employee?->phone_number;
        $user['current_facility'] = $facility;

        // What the attendance app may show from the sales/POS surface. The app
        // uses this to hide the screens; the routes behind them re-derive the
        // same scope server-side, so a tampered payload cannot widen access.
        $user['sales_scope'] = app(\App\Services\Mobile\MobileSalesScopeService::class)
            ->forMobilePayload($user);

        // Shift window, flattened for the Android app. The mobile check-in flow
        // closes a self-punch once the grace period after the shift start has
        // passed, and it reads these three keys directly rather than digging
        // into `current_facility.shift`. Null when the employee has no approved
        // facility or the facility has no shift — the app fails open in that
        // case, so a missing HR record never locks anyone out.
        $user['shift_start_time'] = $facility?->shift?->startTime;
        $user['shift_end_time'] = $facility?->shift?->endTime;
        $user['shift_name'] = $facility?->shift?->shiftName;

        return response()->json(['message' => 'User get successfully', 'user' => $user],  200);
    }
}
