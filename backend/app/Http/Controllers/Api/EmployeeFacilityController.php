<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeFacilityRequest;
use App\Http\Resources\EmployeeFacilityLedgerResource;
use App\Http\Resources\EmployeeFacilityResource;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\EmployeeFacilityLedger;
use App\Traits\SectorFilter;
use Illuminate\Http\Request;
use App\Services\EmployeeFacilityLedgerService;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\EmployeeFacilityExport;
use App\Imports\EmployeeFacilityImport;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Models\User;
use App\Models\UserActivity;
use App\Services\Leave\FacilityLeaveSyncService;
use App\Services\UserOnboardingService;

class EmployeeFacilityController extends Controller
{
  use SectorFilter;

  private const APP_USER_KEYS = [
    'appUserEnabled',
    'appUserEmail',
    'appUserPassword',
    'appUserMobileAccess',
    'appUserResetPassword',
  ];

  private const APP_USER_RULES = [
    'appUserEnabled' => 'nullable|boolean',
    'appUserEmail' => 'nullable|email|max:255',
    'appUserPassword' => 'nullable|string|min:8|max:50',
    'appUserMobileAccess' => 'nullable|boolean',
    'appUserResetPassword' => 'nullable|boolean',
  ];

  public function __construct(private UserOnboardingService $onboarding)
  {
  }
  public function index(Request $request)
  {
    $employeeId = $request->employeeId ?? null;
    $sectorId = $request->sectorId ?? null;
    $startDate = $request->input('startDate');
    $endDate = $request->input('endDate');
    $status = $request->status ?? null;
    $deviceRegistered = $request->boolean('device_registered');

    $query = EmployeeFacility::query();
    $query = $this->applySectorFilter($query);

    $totalQuery = EmployeeFacility::query();
    $totalQuery = $this->applySectorFilter($totalQuery);

    if ($employeeId) {
      $query->where('employeeId', $employeeId);
      $totalQuery->where('employeeId', $employeeId);
    }

    if ($sectorId) {
      $query = $this->additionalSectorFilter($query, $sectorId);
      $totalQuery = $this->additionalSectorFilter($totalQuery, $sectorId);
    }

    if (!empty($startDate) && !empty($endDate)) {
      $query->whereBetween('jDate', [$startDate, $endDate]);
      $totalQuery->whereBetween('jDate', [$startDate, $endDate]);
    }

    if ($status) {
        $query->where('status', $status);
        $totalQuery->where('status', $status);
      }

    if ($deviceRegistered) {
      $query->whereZktecoDeviceRegistered();
      $totalQuery->whereZktecoDeviceRegistered();
    }

    // Pagination limit

    //$limit = $sectorId ? 250 : 100; //old

    // $employeefacilities = [];
    // if ($query) {
    //   $employeefacilities = $query->orderBy('id', 'desc')->paginate($limit);
    // } else {
    //   $employeefacilities =  EmployeeFacility::orderBy('id', 'desc')->paginate($limit);
    // } //old

    $defaultLimit = $sectorId ? 250 : 100;
    $requestedLimit = $request->input('limit');
    $limit = is_numeric($requestedLimit) && (int) $requestedLimit > 0
      ? min((int) $requestedLimit, 1000)
      : $defaultLimit;

    $employeefacilities = $query
    ->orderBy('id', 'desc')
    ->paginate($limit);

    $totalCount = $totalQuery->count();

    // $responseList = EmployeeFacilityResource::collection($employeefacilities); //old

    // return response()->json([
    //   'message' => 'Success!',
    //   'data' => $responseList,
    //   'totalCount' => $totalCount
    // ], 200); //old

    return response()->json([
        'message' => 'Success!',
        'data' => EmployeeFacilityResource::collection($employeefacilities),
        'totalCount' => $totalCount,
        'meta' => [
            'current_page' => $employeefacilities->currentPage(),
            'last_page'    => $employeefacilities->lastPage(),
            'per_page'     => $employeefacilities->perPage(),
            'total'        => $employeefacilities->total(),
        ]
    ], 200);
  }


  public function store(EmployeeFacilityRequest $request)
  {
    try {
      $result = DB::transaction(function () use ($request) {
        $employeefacility = new EmployeeFacility();
        $employeefacility->fill($request->except(array_merge(self::APP_USER_KEYS, ['_method'])));
        $employeefacility->crBy = auth()->id();
        $employeefacility->status = 'pending';
        $employeefacility->save();

        $appUser = $this->provisionAppUser(
          $request,
          (string) $employeefacility->employeeId
        );

        addUserActivity(
            module: 'Employee Facility',
            actionMessage: 'Created new employee facility (ID: ' . $employeefacility->id . ')',
            details: $employeefacility->toArray()
        );

        return ['facility' => $employeefacility, 'appUser' => $appUser];
      });

      $payload = [
        'message' => 'EmployeeFacility created successfully',
        'data' => new EmployeeFacilityResource($result['facility']),
      ];

      if ($result['appUser']) {
        $payload['app_user'] = $result['appUser'];
      }

      return response()->json($payload, 200);
    } catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) {
      throw $e;
    } catch (ValidationException $e) {
      throw $e;
    } catch (\Exception $e) {
      return response()->json(['message' => 'An error occurred: ' . $e->getMessage()], 500);
    }
  }

  public function show($id)
  {
    $employeefacility = EmployeeFacility::find($id);
    if (!$employeefacility) {
      return response()->json(['message' => 'EmployeeFacility not found'], 404);
    }

    $data = (new EmployeeFacilityResource($employeefacility))->resolve(request());
    $data['app_user'] = $employeefacility->employeeId
      ? $this->onboarding->appUserSummary(
          $this->onboarding->findByEmployee((string) $employeefacility->employeeId)
        )
      : null;

    return response()->json(['data' => $data], 200);
  }


  public function findLastEmployeeFacility($employeeId)
  {
    $lastFacility = EmployeeFacility::where('employeeId', $employeeId)
      ->orderBy('created_at', 'desc')
      ->first();

    return $lastFacility;
  }

  public function getEmployeeData($employeeId)
  {
    $employeeFacility = EmployeeFacility::where('employeeId', $employeeId)->first();

    if (!$employeeFacility) {
      return response()->json(['error' => 'Employee not found'], 404);
    }
    return response()->json(['data' => $employeeFacility], 200);
  }


  public function updateMain(Request $request, $id)
  {
      try {
          $employeefacility = EmployeeFacility::find($id);
          if (!$employeefacility) {
              return $this->sendError('EmployeeFacility not found.');
          }

          // Check for restricted status
          $restrictedStatuses = ['approved', 'inactive'];
          $currentStatus = strtolower($employeefacility->status);

          if (in_array($currentStatus, $restrictedStatuses)) {
              $user = auth()->user();

              if ($user->isSuperAdmin != 1 && $user->isAdmin != 1) {
                  return response()->json([
                      'message' => 'You are not authorized to update this record with status "' . $employeefacility->status . '".'
                  ], 403);
              }
          }
          $originalCrBy = $employeefacility->crBy;
          $employeefacility->fill($request->all());
          // Preserve original Created By
          $employeefacility->crBy = $originalCrBy;
          $employeefacility->appBy = auth()->id();
          $employeefacility->status = 'pending';

          $employeefacility->save();

          return response()->json([
              'message' => 'EmployeeFacility Updated successfully',
              'data' => new EmployeeFacilityResource($employeefacility),
          ], 200);
      } catch (\Exception $e) {
          return response()->json(['message' => 'An error occurred: ' . $e->getMessage()], 500);
      }
  }

  public function update(Request $request, $id)
  {
      try {
          $employeefacility = EmployeeFacility::find($id);
          if (!$employeefacility) {
              return $this->sendError('EmployeeFacility not found.');
          }
          $oldData = $employeefacility->toArray(); // for before-update tracking
          // Check for restricted status
          $restrictedStatuses = ['approved', 'inactive'];
          $currentStatus = strtolower($employeefacility->status);

          if (in_array($currentStatus, $restrictedStatuses)) {
              $user = auth()->user();

            //
            // Allowed role names
            $allowedRoles = ['Admin Account', 'Head office Audit'];
            // Fetch user role names
            $userRoleNames = DB::table('user_has_roles as ur')
            ->join('roles as r', 'r.id', '=', 'ur.roleId')
            ->where('ur.userId', $user->id)
            ->pluck('r.roleName')
            ->toArray();
            //
              if ($user->isSuperAdmin != 1 && $user->isAdmin != 1 &&
              empty(array_intersect($allowedRoles, $userRoleNames))) {
                  return response()->json([
                      'message' => 'You are not authorized to update this record with status "' . $employeefacility->status . '".'
                  ], 403);
              }
          }

          $result = DB::transaction(function () use ($request, $employeefacility, $oldData, $id) {
              $originalCrBy = $employeefacility->crBy;
              $employeefacility->fill($request->except(array_merge(self::APP_USER_KEYS, ['_method'])));
              // Preserve original Created By
              $employeefacility->crBy = $originalCrBy;
              $employeefacility->appBy = auth()->id();
              $employeefacility->status = 'pending';

              $employeefacility->save();

              $appUser = $this->syncAppUser(
                  $request,
                  $employeefacility
              );

              addUserActivity(
                  module: 'Employee Facility',
                  actionMessage: 'Updated employee facility (ID: ' . $id . ')',
                  details: [
                      'before' => $oldData,
                      'after'  => $employeefacility->toArray()
                  ]
              );

              return ['facility' => $employeefacility, 'appUser' => $appUser];
          });

          $payload = [
              'message' => 'EmployeeFacility Updated successfully',
              'data' => new EmployeeFacilityResource($result['facility']),
          ];

          if ($result['appUser']) {
              $payload['app_user'] = $result['appUser'];
          }

          return response()->json($payload, 200);
      } catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) {
          throw $e;
      } catch (ValidationException $e) {
          throw $e;
      } catch (\Exception $e) {
          return response()->json(['message' => 'An error occurred: ' . $e->getMessage()], 500);
      }
  }

  /**
   * Creates the Android app login for a freshly saved employee facility.
   * Returns the credentials payload when a user was created.
   */
  private function provisionAppUser(Request $request, string $employeeId): ?array
  {
      if (! $request->hasAny(self::APP_USER_KEYS) || ! $request->boolean('appUserEnabled')) {
          return null;
      }

      $this->assertCanManageAppUsers();

      $employee = Employee::find($employeeId);

      if (! $employee) {
          throw ValidationException::withMessages([
              'employeeId' => 'Select an employee before enabling the Android app user.',
          ]);
      }

      if ($this->onboarding->findByEmployee($employeeId)) {
          throw ValidationException::withMessages([
              'appUserEnabled' => 'This employee is already linked to another user account.',
          ]);
      }

      $result = $this->onboarding->create([
          'name' => trim($employee->first_name.' '.$employee->last_name),
          'email' => $this->appUserEmail($request, $employeeId),
          'username' => null,
          'password' => $request->filled('appUserPassword')
              ? (string) $request->input('appUserPassword')
              : null,
          'employeeId' => $employeeId,
          'mobileAppAccess' => $request->has('appUserMobileAccess')
              ? $request->boolean('appUserMobileAccess')
              : true,
      ]);

      $result['user']->load('employee');

      return $this->onboarding->credentialsPayload($result['user']);
  }

  /**
   * Keeps the linked app account in step with the edit form: create, toggle
   * mobile access, update the email or issue a fresh password. Never deletes.
   */
  private function syncAppUser(Request $request, EmployeeFacility $employeefacility): ?array
  {
      if (! $request->hasAny(self::APP_USER_KEYS)) {
          return null;
      }

      $employeeId = (string) $employeefacility->employeeId;
      $existing = $employeeId === '' ? null : $this->onboarding->findByEmployee($employeeId);
      $enabled = $request->boolean('appUserEnabled');

      if (! $existing && ! $enabled) {
          return null;
      }

      if ($existing && ! $enabled && (int) $existing->mobileAppAccess === 0) {
          return null;
      }

      $this->assertCanManageAppUsers();

      if (! $existing) {
          return $this->provisionAppUser($request, $employeeId);
      }

      if (! $enabled) {
          $existing->mobileAppAccess = 0;
          $existing->save();

          return null;
      }

      $changed = false;

      if ($request->has('appUserMobileAccess')) {
          $existing->mobileAppAccess = $request->boolean('appUserMobileAccess') ? 1 : 0;
          $changed = true;
      }

      if ($request->filled('appUserEmail')) {
          $email = strtolower(trim((string) $request->input('appUserEmail')));

          if ($email !== strtolower((string) $existing->email)) {
              Validator::make(
                  ['appUserEmail' => $email],
                  ['appUserEmail' => 'required|email|max:255']
              )->validate();

              if (User::where('email', $email)->where('id', '!=', $existing->id)->exists()) {
                  throw ValidationException::withMessages([
                      'appUserEmail' => 'This email is already used by another user account.',
                  ]);
              }

              $existing->email = $email;
              $changed = true;
          }
      }

      if ($changed) {
          $existing->save();
      }

      if ($request->boolean('appUserResetPassword')) {
          $this->onboarding->resetPassword($existing);
          $existing->load('employee');

          return $this->onboarding->credentialsPayload($existing);
      }

      return null;
  }

  private function appUserEmail(Request $request, string $employeeId): string
  {
      if ($request->filled('appUserEmail')) {
          $email = strtolower(trim((string) $request->input('appUserEmail')));

          if (User::where('email', $email)->exists()) {
              throw ValidationException::withMessages([
                  'appUserEmail' => 'This email is already used by another user account.',
              ]);
          }

          return $email;
      }

      return $this->onboarding->suggestEmail($employeeId)['email'];
  }

  private function assertCanManageAppUsers(): void
  {
      $user = auth()->user();

      if (! $user || ! $this->onboarding->userCan($user, 'user.create')) {
          abort(403, 'You are not authorized to manage Android app users.');
      }
  }


  public function statusUpdateOLD(Request $request, $id)
{
    $employeefacility = EmployeeFacility::find($id);
    $employeefacility->status = $request->status;

    if ($request->status === 'authorized') {
        $employeefacility->crBy = auth()->id();
    } else {
        $employeefacility->appBy = auth()->id();
    }

    // Save the updated record
    $employeefacility->save(); // Use save() instead of update()

    return response()->json([
        'message' => 'EmployeeFacility Status changed successfully',
    ], 200);
}

public function statusUpdate28(Request $request, $id)
{
    $request->validate(['status' => 'required|string']);

    $facility = EmployeeFacility::findOrFail($id);
    $prev = strtolower(trim((string)$facility->status));
    $next = strtolower(trim((string)$request->status)); // Approved/approved normalize

    if (!in_array($next, ['declined','pending','authorized','approved'], true)) {
        return response()->json(['message' => 'Invalid status'], 422);
    }

    // if ($prev === 'approved') {
    //     return response()->json(['message' => "Already approved. Status can't be changed."], 400);
    // }

    if ($next === 'pending' || $next === 'authorized') {
        $facility->status = $next;
        if ($next === 'authorized') $facility->crBy = auth()->id();
        else $facility->appBy = null;

        $facility->save();

        return response()->json(['message' => 'EmployeeFacility status updated (no leave posted).'], 200);
    }

    // approved
    // try {
    //     $monthlyLeaveTypeId = 3; // Casual leave id

    //     app(\App\Services\NewLeave\FacilityApprovalLeaveService::class)
    //         ->approveOnce((int)$id, $monthlyLeaveTypeId, auth()->id());

    //     return response()->json(['message' => 'EmployeeFacility approved and leave posted successfully.'], 200);
    try {
        $monthlyLeaveTypeId = 3; // Casual leave id
        $employeeId = (int) $facility->employeeId; // <-- change field name if different


        // ✅ If BOTH stock & ledger already exist, skip posting
        $stockExists = \App\Models\NewLeaveStock::query()
            ->where('employeeId', $employeeId)
            ->where('newLeaveTypeId', $monthlyLeaveTypeId)

            ->exists();

        $ledgerExists = \App\Models\NewLeaveLedger::query()
            ->where('employeeId', $employeeId)
            ->where('newLeaveTypeId', $monthlyLeaveTypeId)
            ->exists();

        if ($stockExists && $ledgerExists) {
            $facility->status = 'approved';
            $facility->appBy  = auth()->id();
            $facility->save();

            return response()->json([
                'message' => 'EmployeeFacility approved (leave already exists, skipped posting).'
            ], 200);
        }

        // otherwise post leave once
        app(\App\Services\NewLeave\FacilityApprovalLeaveService::class)
            ->approveOnce((int) $id, $monthlyLeaveTypeId, auth()->id());

        return response()->json(['message' => 'EmployeeFacility approved and leave posted successfully.'], 200);

        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Approval failed',
                'error' => $e->getMessage(),
            ], 500);
        }
}

public function statusUpdate(Request $request, $id)
{
    $request->validate(['status' => 'required|string']);

    $facility = EmployeeFacility::findOrFail($id);
    $prev = strtolower(trim((string)$facility->status));
    $next = strtolower(trim((string)$request->status));

    if (!in_array($next, ['declined','pending','authorized','approved'], true)) {
        return response()->json(['message' => 'Invalid status'], 422);
    }

    // ✅ Only user id 4 & 6 can approve
    $approverIds = [4, 2];
    if ($next === 'approved' && !in_array((int)auth()->id(), $approverIds, true)) {
        return response()->json([
            'message' => "You don't have permission to approve."
        ], 403);
    }

    // ✅ Non-approvers can do pending/authorized/declined
    if ($next === 'pending' || $next === 'authorized' || $next === 'declined') {

        $facility->status = $next;

        if ($next === 'authorized') {
            $facility->crBy = auth()->id();
        }

        // আপনি চাইলে declined দিলে appBy null করতে পারেন
        if ($next !== 'approved') {
            $facility->appBy = null;
        }

        $facility->save();

        return response()->json(['message' => 'EmployeeFacility status updated (no leave posted).'], 200);
    }

    // ✅ approved (only id 4,6 reaches here)
    try {
        $monthlyLeaveTypeId = 3; // Casual leave id
        $employeeId = (int) $facility->employeeId;

        $stockExists = \App\Models\NewLeaveStock::query()
            ->where('employeeId', $employeeId)
            ->where('newLeaveTypeId', $monthlyLeaveTypeId)
            ->exists();

        $ledgerExists = \App\Models\NewLeaveLedger::query()
            ->where('employeeId', $employeeId)
            ->where('newLeaveTypeId', $monthlyLeaveTypeId)
            ->exists();

        if ($stockExists && $ledgerExists) {
            $facility->status = 'approved';
            $facility->appBy  = auth()->id();
            $facility->save();

            return response()->json([
                'message' => 'EmployeeFacility approved (leave already exists, skipped posting).'
            ], 200);
        }

        app(\App\Services\NewLeave\FacilityApprovalLeaveService::class)
            ->approveOnce((int) $id, $monthlyLeaveTypeId, auth()->id());

        return response()->json(['message' => 'EmployeeFacility approved and leave posted successfully.'], 200);

    } catch (\Throwable $e) {
        return response()->json([
            'message' => 'Approval failed',
            'error' => $e->getMessage(),
        ], 500);
    }
}

  public function destroy($id)
  {
    $employeefacility = EmployeeFacility::find($id);
    if (!$employeefacility) {
      return response()->json(['message' => 'EmployeeFacility not found'], 404);
    }
    $employeefacility->delete();
    return response()->json([
      'message' => 'EmployeeFacility deleted successfully',
    ], 200);
  }

  public function employeefacilityledgersList(Request $request)
  {
    $employeeId = $request->employeeId;
    $query = EmployeeFacilityLedger::query();
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }
    if ($query) {
      $facilityLedger = $query->latest()->paginate(10);
    } else {
      $facilityLedger = EmployeeFacilityLedger::latest()->paginate(10);
    }

    if ($facilityLedger->isEmpty()) {
      return response()->json([
        'message' => 'No Data found',
        'data' => []
      ], 200);
    }
    return EmployeeFacilityLedgerResource::collection($facilityLedger);
  }

  public function employeeFacilityLedger(Request $request)
  {
    $employeeId = $request->input('employeeId', '');
    // $sectorId = $request->input('sectorId', '');
    // $incrementId = $request->input('sectorId', '');
    $startDate = $request->input('startDate', '');
    $endDate = $request->input('endDate', '');

    // Call service class here
    $svc = new EmployeeFacilityLedgerService();

    // Build query here
    $query = $svc->filterQuery($startDate, $endDate, $employeeId);

    $raw = $query->toSql();
    $bindings = $query->getBindings();

    // Execute query here
    $records = $query->get();

    // Response
    $responseData = [];
    $responseData = $svc->processLedger($records);

    return response()->json([
      'message' => 'Employee Facility Ledgers get successfully',
      'data' => $responseData,
      'raw' => $raw,
      'bindings' => $bindings
    ]);
  }

  // public function employeeFacilityLedger(Request $request)
  // {
  //     $employeeId = $request->input('employeeId', '');
  //     $employeeId = $request->input('employeeId', '');
  //    $startDate = $request->input('startDate', '');
  //     $endDate = $request->input('endDate', '');

  //     $query = EmployeeFacilityLedger::query();

  //     if ($employeeId) {
  //         $query->where('employeeId', $employeeId);
  //     }
  //     if ($startDate && $endDate) {
  //         $query->where(function ($query) use ($startDate, $endDate) {
  //             $query->whereBetween('transferDate', [$startDate, $endDate])
  //                 ->orWhereBetween('incrementDate', [$startDate, $endDate]);
  //         });
  //     }

  //     $svc = new EmployeeFacilityLedgerService();

  //     $query = $svc->filterQuery($query, $startDate, $endDate, $employeeId);

  //     $records = $query->get();

  //     $responseData = $svc->processLedger($records);

  //     return response()->json([
  //         'message' => 'Employee Facility Ledgers retrieved successfully',
  //         'data' => $responseData
  //     ]);
  // }

  public function getEmployeesOptionsList()
  {
    try {
      $query = EmployeeFacility::query()
       ->where('status', '!=', 'inactive')
      ->with(['employee' => function ($q) {
        $q->select('id', 'first_name', 'last_name', 'emp_id');
      }]);

      $query = $this->applySectorFilter($query);
      $list = $query->get();

      $res = [];

      foreach ($list as $item) {
        $temp = [
          'sectorId' => $item->sectorId,
          'id' => $item->employee->id,
          'emp_id' => $item->employee->emp_id,
          'first_name' => $item->employee->first_name,
          'last_name' => $item->employee->last_name,
        ];

        $res[] = $temp;
      }

      return response()->json([
        'message' => 'Success!',
        'data' => $res
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }

    //   public function employeeOptionsForMeal()
    //   {
    //     try {
    //       $query = EmployeeFacility::query()->with([
    //         'employee' => function ($q) {
    //           $q->select('id', 'first_name', 'last_name', 'emp_id');
    //         },
    //         'sector' => function ($q) {
    //           $q->select('id', 'name');
    //         }
    //       ]);

    //       $list = $query->get();

    //       $res = [];

    //       foreach ($list as $item) {
    //         $temp = [
    //           'sectorId' => $item->sectorId,
    //           'sectorName' => $item->sector->name,
    //           'id' => $item->employee->id,
    //           'emp_id' => $item->employee->emp_id,
    //           'employeeId' => $item->employeeId,
    //           'first_name' => $item->employee->first_name,
    //           'last_name' => $item->employee->last_name,
    //         ];

    //         $res[] = $temp;
    //       }

    //       return response()->json([
    //         'message' => 'Success!',
    //         'data' => $res
    //       ], 200);
    //     } catch (\Exception $e) {
    //       return response()->json([
    //         'message' => 'Internal server error!',
    //         'error' => $e
    //       ], 500);
    //     }
    //   }

    // HeadOffice not showing OutsideEmployees list
public function employeeOptionsForMeal()
{
    try {

        $headOfficeSectorId = 1;

        $query = EmployeeFacility::query()->with([
            'employee' => function ($q) {

                $q->select('id', 'first_name', 'last_name', 'emp_id');
            },
            'sector' => function ($q) {

                $q->select('id', 'name');
            }
        ]);


        $list = $query->get()->filter(function ($item) use ($headOfficeSectorId) {
            return $item->sectorId != $headOfficeSectorId;
        });

        $res = [];


        foreach ($list as $item) {
            $temp = [
                'sectorId' => $item->sectorId,
                'sectorName' => $item->sector->name,
                'id' => $item->employee->id,
                'emp_id' => $item->employee->emp_id,
                'employeeId' => $item->employeeId,
                'first_name' => $item->employee->first_name,
                'last_name' => $item->employee->last_name,
            ];

            $res[] = $temp;
        }

        return response()->json([
            'message' => 'Success!',
            'data' => $res
        ], 200);
    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Internal server error!',
            'error' => $e->getMessage()
        ], 500);
    }
}

  public function getEmpFoundList()
  {
    try {
      $employees = Employee::select('id', 'first_name', 'last_name', 'emp_id')->get();

      return response()->json([
        'message' => 'Success!',
        'data' => $employees
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e->getMessage()
      ], 500);
    }
  }

  public function getFacilityByEmployeeId(Request $request)
  {
    try {
      $ef = EmployeeFacility::query()
        ->where('employeeId', $request->employeeId)
        ->first();

      if (!$ef) {
        return response()->json([
          'message' => 'Success!',
          'data' => null
        ], 200);
      }

      return response()->json([
        'message' => 'Success!',
        'data' => new EmployeeFacilityResource($ef)
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e->getMessage()
      ], 500);
    }
  }

  public function importExcel(Request $request)
  {
    //dd($request->all());
    $this->validate($request, [
      'file' => 'required|file|mimes:csv',
    ]);
    $file = $request->file('file');
    try {
      Excel::import(new EmployeeFacilityImport, $request->file('file'));
      return response()->json([
        'message' => 'data insert successfully!'
      ], 200);
    } catch (ValidationException $e) {
      return response()->json([
        'message' => 'There Are Some Error Please Check'
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => $e->getMessage()
      ], 403);
    }
  }
  public function exportExcel()
  {
    return Excel::download(new EmployeeFacilityExport, 'employee_facilities.csv');
  }


  // public function getLeaveEmpList()
  //   {
  //     $leaveEmpList = EmployeeFacility::where('status', 'approved')
  //       ->select('id', 'employeeId', 'employeeName', 'sectorId')
  //       ->get();
  //     return response()->json([
  //       'data' => $leaveEmpList
  //     ], 200);
  //   }

  public function getLeaveEmpList()
  {
    $query = EmployeeFacility::with('employee')
      ->where('status', 'approved')
      ->select('id', 'employeeId', 'sectorId', 'tLeave');

    $query = $this->applySectorFilter($query);

    $leaveEmpList = $query->get()
      ->map(function ($item) {
        return [
          'id' => $item->employee->id,
          'employeeId' => $item->employee->id,
          'tLeave' => $item->tLeave,
          'empId' => $item->employee->emp_id,
          'employeeName' => $item->employee->first_name . ' ' . $item->employee->last_name,
          'sectorName' => $item->sector->name
        ];
      });

    return response()->json([
      'data' => $leaveEmpList
    ], 200);
  }

  //EmpCountList
  public function getEmpCountList()
{
  $query = EmployeeFacility::with('employee')
    // ->where('status', 'approved')
    ->select('id', 'employeeId', 'sectorId', 'tLeave');

  $query = $this->applySectorFilter($query);

  $countEmpList = $query->get()
    ->map(function ($item) {
      return [
        'id' => $item->employee->id,
        'employeeId' => $item->employee->id,
        'tLeave' => $item->tLeave,
        'empId' => $item->employee->emp_id,
        'employeeName' => $item->employee->first_name . ' ' . $item->employee->last_name,
        'sectorName' => $item->sector->name
      ];
    });

  return response()->json([
    'data' => $countEmpList
  ], 200);
}


//   public function getSalesEmployees()
//   {
//       $salesEmployees = EmployeeFacility::where('status', 'approved')
//           ->whereHas('department', function($query) {
//               $query->where('name', 'Sales & Marketing');
//           })
//           ->select('id', 'employeeId')
//           ->get();

//       return response()->json([
//           'data' => $salesEmployees
//       ], 200);
//   }

public function getSalesEmployeesOLD()
{
    // $salesEmployees = EmployeeFacility::where('status', 'approved')
    //     ->where(function($query) {
    //         $query->whereHas('department', function($subQuery) {
    //             $subQuery->whereIn('name', [
    //                 'Sales & Marketing',
    //                 'Accounts Department',
    //                 'IT Department'
    //             ]);
    //         })
    //         // ->orWhere('sectorId', 13); // Allow sectorId = 13 as an extra filter
    //         ->orWhereIn('sectorId', [13, 8]);
    //     })
    //     ->with(['employee', 'company', 'sector', 'department', 'designation'])
        $salesEmployees = EmployeeFacility::whereIn('status', [
            'approved',
            'inactive'
        ])
        ->with([
            'employee',
            'company',
            'sector',
            'department',
            'designation'
        ])
        ->get()
        ->map(function($facility) {
            return [
                'employeeId'      => $facility->employee?->id,
                'employeeName'    => $facility->employee
                    ? $facility->employee->first_name . ' ' . $facility->employee->last_name . ' (' . $facility->employee->emp_id . ')'
                    : null,
                'employeephone'   => $facility->employee?->phone_number,
                'officeNumber'    => $facility->employee?->officeNumber, // Added office number
                'companyName'     => $facility->company?->nameEn,
                'sectorId'        => $facility->sector?->id, // Added sector id
                'sectorName'      => $facility->sector?->name,
                'departmentName'  => $facility->department?->name,
                'designationName' => $facility->designation?->name,
                'status'          => $facility->status,
                'sGross'          => $facility->sGross,
                'jDate'           => $facility->jDate,
                'tLeave'          => $facility->tLeave,
            ];
        });

    return response()->json([
        'data' => $salesEmployees
    ], 200);
}
public function getSalesEmployees()
{
    $salesEmployees = EmployeeFacility::whereIn('status', [
            'approved',
            'inactive'
        ])
        ->where(function ($query) {
            $query->whereHas('department', function ($subQuery) {
                $subQuery->whereIn('name', [
                    'Sales & Marketing',
                    'Accounts Department',
                    'IT Department'
                ]);
            })
            ->orWhereIn('sectorId', [13, 8, 14, 12]);
        })
        ->with([
            'employee',
            'company',
            'sector',
            'department',
            'designation'
        ])
        ->get()
        ->map(function ($facility) {
            return [
                'employeeId'      => $facility->employee?->id,
                'employeeName'    => $facility->employee
                    ? $facility->employee->first_name . ' ' .
                      $facility->employee->last_name . ' (' .
                      $facility->employee->emp_id . ')'
                    : null,

                'employeephone'   => $facility->employee?->phone_number,
                'officeNumber'    => $facility->employee?->officeNumber,
                'companyName'     => $facility->company?->nameEn,
                'sectorId'        => $facility->sector?->id,
                'sectorName'      => $facility->sector?->name,
                'departmentName'  => $facility->department?->name,
                'designationName' => $facility->designation?->name,
                'status'          => $facility->status,
                'sGross'          => $facility->sGross,
                'jDate'           => $facility->jDate,
                'tLeave'          => $facility->tLeave,
            ];
        });

    return response()->json([
        'data' => $salesEmployees
    ], 200);
}
public function getAllEmployees()
{
    $employees = EmployeeFacility::whereIn('status', [
            'approved',
            'inactive'
        ])
        ->with([
            'employee',
            'company',
            'sector',
            'department',
            'designation'
        ])
        ->get()
        ->map(function ($facility) {
            return [
                'employeeId'      => $facility->employee?->id,

                'employeeName'    => $facility->employee
                    ? $facility->employee->first_name . ' ' .
                      $facility->employee->last_name . ' (' .
                      $facility->employee->emp_id . ')'
                    : null,

                'employeeCode'    => $facility->employee?->emp_id,
                'firstName'       => $facility->employee?->first_name,
                'lastName'        => $facility->employee?->last_name,
                'employeePhone'   => $facility->employee?->phone_number,
                'officeNumber'    => $facility->employee?->officeNumber,

                'companyId'       => $facility->company?->id,
                'companyName'     => $facility->company?->nameEn,

                'sectorId'        => $facility->sector?->id,
                'sectorName'      => $facility->sector?->name,

                'departmentId'    => $facility->department?->id,
                'departmentName'  => $facility->department?->name,

                'designationId'   => $facility->designation?->id,
                'designationName' => $facility->designation?->name,

                'status'          => $facility->status,
                'sGross'          => $facility->sGross,
                'jDate'           => $facility->jDate,
                'tLeave'          => $facility->tLeave,
            ];
        })
        ->filter(function ($employee) {
            return $employee['employeeId'] !== null;
        })
        ->values();

    return response()->json([
        'success' => true,
        'total'   => $employees->count(),
        'data'    => $employees,
    ], 200);
}
// Update tLeave employee ID wise
public function updateTLeave(Request $request)
{
    $validated = $request->validate([
        'employeeIds' => 'required|array',
        'employeeIds.*' => 'exists:employee_facilities,employeeId',
        'tLeave' => 'required|numeric|min:0',
    ]);

    EmployeeFacility::whereIn('employeeId', $validated['employeeIds'])
        ->update(['tLeave' => $validated['tLeave']]);

    return response()->json([
        'message' => 'tLeave updated successfully',
        'updatedEmployees' => $validated['employeeIds'],
        'newTLeave' => $validated['tLeave']
    ], 200);
}

public function getFilteredEmployeeFacilities(Request $request)
{
    $leaveCount = $request->input('leaveCount');                 // e.g. 4
    $facilityType = $request->input('facilityType');             // e.g. "Officer"
    $sectorId = $request->input('sectorId');                     // e.g. 5
    $status = $request->input('status', 'approved');             // e.g. "Approved"

    $query = EmployeeFacility::with(['employee', 'designation', 'department', 'sector'])
        ->whereRaw('LOWER(status) = ?', [Str::lower($status)])   // case-insensitive status
        ->whereHas('designation', function ($q) use ($leaveCount, $facilityType) {
            if ($facilityType) {
                $q->whereRaw('LOWER(facilityType) = ?', [Str::lower($facilityType)]);
            }
            if (!is_null($leaveCount)) {
                $q->where('leaveCount', $leaveCount);
            }
        })
        ->whereHas('department', function ($q) {
            $q->where('id', 6); // fixed department
        });

    if (!is_null($sectorId)) {
        $query->where('sectorId', $sectorId);
    }

    $employees = $query->get();

    return response()->json([
        'message' => 'Filtered employee facility list',
        'data' => EmployeeFacilityResource::collection($employees),
    ], 200);
}

public function updateFilteredTLeave(Request $request)
{
    $validated = $request->validate([
        'leaveCount' => 'required|numeric',
        'facilityType' => 'required|string',
        'addTLeave' => 'required|numeric|min:0',
        'sectorId' => 'nullable|integer',
        'status' => 'nullable|string',
    ]);

    $facilityType = Str::lower($validated['facilityType']);
    $leaveCount = $validated['leaveCount'];
    $addTLeave = $validated['addTLeave'];
    $status = Str::lower($validated['status'] ?? 'approved');
    $sectorId = $validated['sectorId'] ?? null;

    // Fetch matching employee facilities
    $employees = EmployeeFacility::with(['designation', 'department'])
        ->whereRaw('LOWER(status) = ?', [$status])
        ->whereHas('designation', function ($q) use ($facilityType, $leaveCount) {
            $q->whereRaw('LOWER(facilityType) = ?', [$facilityType])
              ->where('leaveCount', $leaveCount);
        })
        ->whereHas('department', function ($q) {
            $q->where('id', 6); // fixed department
        });

    if (!is_null($sectorId)) {
        $employees->where('sectorId', $sectorId);
    }

    $matchedEmployees = $employees->get();

    // Collect updated IDs
    $updatedIds = [];

    // Perform updates
    foreach ($matchedEmployees as $employee) {
        $employee->tLeave += $addTLeave;
        $employee->save();
        $updatedIds[] = $employee->employeeId;
    }

    return response()->json([
        'message' => 'tLeave updated successfully for matched employees.',
        'updatedEmployeeIds' => $updatedIds,
        'addTLeave' => $addTLeave,
        'matchedCount' => count($updatedIds)
    ], 200);
}

    //  MAIN SYNC API
    public function syncTLeaveFromAttendance(Request $request, FacilityLeaveSyncService $svc)
    {
        $validated = $request->validate([
            'start_date' => 'required|date',
            'end_date'   => 'required|date|after_or_equal:start_date',

            'sector_id'  => 'nullable|integer',
            'department_id' => 'nullable|integer',
            'designation_id' => 'nullable|integer',
            'facility_type'  => 'nullable|string|max:60',

            'weekend_days'   => 'nullable|string|max:20',
            'count_unpaid_in_spent' => 'nullable|boolean',
            'attendance_scope' => 'nullable|in:all,only_searched_sector',
        ]);

        $opt = [
            'sector_id' => $validated['sector_id'] ?? null,
            'department_id' => $validated['department_id'] ?? null,
            'designation_id' => $validated['designation_id'] ?? null,
            'facility_type' => $validated['facility_type'] ?? null,

            'weekend_days' => $validated['weekend_days'] ?? '5,6',
            'count_unpaid_in_spent' => (bool)($validated['count_unpaid_in_spent'] ?? false),
            'attendance_scope' => $validated['attendance_scope'] ?? 'all',
            'limit' => 200,
        ];

        $res = $svc->syncFromAttendanceSummary(
            $validated['start_date'],
            $validated['end_date'],
            $opt
        );

        return response()->json([
            'success' => true,
            'message' => 'employee_facilities.tLeave synced from Attendance totalAvailableLeave (only mismatched updated).',
            'data' => $res,
        ]);
    }

    //  DEBUG API
    public function debugTLeaveSync(Request $request, FacilityLeaveSyncService $svc)
    {
        $validated = $request->validate([
            'start_date' => 'required|date',
            'end_date'   => 'required|date|after_or_equal:start_date',

            'employee_id'    => 'required|integer|min:1',
            'sector_id'      => 'required|integer|min:1',
            'department_id'  => 'required|integer|min:1',
            'designation_id' => 'required|integer|min:1',

            // optional (attendance summary options)
            'weekend_days'   => 'nullable|string|max:20',
            'count_unpaid_in_spent' => 'nullable|boolean',
            'attendance_scope' => 'nullable|in:all,only_searched_sector',
            'facility_type'  => 'nullable|string|max:60',

            // optional: attendance summary search override
            'search' => 'nullable|string|max:80',
        ]);

        $opt = [
            'weekend_days' => $validated['weekend_days'] ?? '5,6',
            'count_unpaid_in_spent' => (bool)($validated['count_unpaid_in_spent'] ?? false),
            'attendance_scope' => $validated['attendance_scope'] ?? 'all',
            'facility_type' => $validated['facility_type'] ?? null,
            'search' => $validated['search'] ?? null,
        ];

        $key = [
            'employeeId'    => (int)$validated['employee_id'],
            'sectorId'      => (int)$validated['sector_id'],
            'departmentId'  => (int)$validated['department_id'],
            'designationId' => (int)$validated['designation_id'],
        ];

        $dbg = $svc->debugOne(
            $validated['start_date'],
            $validated['end_date'],
            $opt,
            $key
        );

        return response()->json([
            'success' => true,
            'message' => 'Debug only (no update performed).',
            'data' => $dbg,
        ]);
    }

    //

public function getZoneList()
{
    try {
        $response = \Illuminate\Support\Facades\Http::timeout(15)
            ->acceptJson()
            ->get('https://sales.ciphercall.dev/api/get-zone');

        if (!$response->successful()) {
            return response()->json([
                'message' => 'Failed to fetch zone list.',
                'data' => [],
            ], 502);
        }

        $body = $response->json();

        if (!is_array($body) || !isset($body['data']) || !is_array($body['data'])) {
            return response()->json([
                'message' => 'Invalid zone API response.',
                'data' => [],
            ], 502);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => collect($body['data'])
                ->map(function ($zone) {
                    return [
                        'id' => $zone['id'],
                        'zoneName' => $zone['zoneName'],
                    ];
                })
                ->values(),
        ], 200);

    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Unable to fetch zone list.',
            'data' => [],
        ], 502);
    }
}

    //


}
