<?php

use App\Http\Controllers\Api\AssessmentReport\AssessmentReportController;
use App\Http\Controllers\Api\Attendance\TeamAttendanceOverlayController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\BankListController;
use App\Http\Controllers\Api\BazarController;
use App\Http\Controllers\Api\BazarDepositController;
use App\Http\Controllers\Api\BazarDetailController;
use App\Http\Controllers\Api\BazarItemController;
use App\Http\Controllers\Api\BonusController;
use App\Http\Controllers\Api\CandidateController;
use App\Http\Controllers\Api\CircularController;
use App\Http\Controllers\Api\CurrencyController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\DesignationController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\ContractualPaymentLedgerController;
use App\Http\Controllers\Api\ContractualWorkerController;
use App\Http\Controllers\Api\ContractWorkerMealAttendanceController;
use App\Http\Controllers\Api\EmployeeFacilityController;
use App\Http\Controllers\Api\EmployeeKpiController;
use App\Http\Controllers\Api\EmployeeTransferController;
use App\Http\Controllers\Api\ExpenseCategoryController;
use App\Http\Controllers\Api\GuestController;
use App\Http\Controllers\Api\HolidayController;
use App\Http\Controllers\Api\HrSettingController;
use App\Http\Controllers\Api\IncrementController;
use App\Http\Controllers\Api\InterviewController;
use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\LeaveTypeController;
use App\Http\Controllers\Api\LoanController;
use App\Http\Controllers\Api\LoanPaymentController;
use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\LogActivityController;
use App\Http\Controllers\Api\MealController;
use App\Http\Controllers\Api\MealDetailController;
use App\Http\Controllers\Api\MessDepositController;
use App\Http\Controllers\Api\NoticeController;
use App\Http\Controllers\Api\OnboardUserController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\ProvidentFundController;
use App\Http\Controllers\Api\PunishmentController;
use App\Http\Controllers\Api\RegisterController;
use App\Http\Controllers\Api\SectorController;
use App\Http\Controllers\Api\ShiftController;
use App\Http\Controllers\Api\SmsController;
use App\Http\Controllers\Api\SmsSendController;
use App\Http\Controllers\Api\TerminationController;
use App\Http\Controllers\Api\UserActivity;
use App\Http\Controllers\Api\UserActivityController;
use App\Http\Controllers\AssessmentResultController;
use App\Http\Controllers\KPIAssesmentController;
use App\Http\Controllers\KPIQuestionController;
use App\Models\ContractualPaymentLedger;
use Illuminate\Support\Facades\Route;
// use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\AttendanceDetailController;
//new start
use App\Http\Controllers\Api\NewAttendanceController;
use App\Http\Controllers\Api\NewAttendanceLogController;
use App\Http\Controllers\Api\NewEmployeeDocumentController;
use App\Http\Controllers\Api\NewLeaveTypeController;
use App\Http\Controllers\Api\NewHolidayWorkLogController;
use App\Http\Controllers\Api\NewLeavePolicyController;
use App\Http\Controllers\Api\NewLeaveYearController;
use App\Http\Controllers\Api\NewLeaveStockController;
use App\Http\Controllers\Api\NewLeaveLedgerController;
use App\Http\Controllers\Api\NewLeaveAdjustmentController;
use App\Http\Controllers\Api\MobileAttendanceController;
use App\Http\Controllers\Api\MobileBiometricController;
use App\Http\Controllers\Api\MobileHolidayController;
use App\Http\Controllers\Api\MobileFaceRegistrationController;
use App\Http\Controllers\Api\AttendanceDeviceController;
use App\Http\Controllers\Api\AttendanceHistoryController;
use App\Http\Controllers\Api\AttendanceRequestWorkflowController;
use App\Http\Controllers\Api\AttendanceSupervisorAssignmentController;
use App\Http\Controllers\Api\InternetTimeController;
use App\Http\Controllers\Api\MobileIntegrityEventController;
use App\Http\Controllers\Api\MobileShiftWindowController;
use App\Http\Controllers\Api\Mobile\MobileSalesProxyController;

use App\Http\Controllers\Api\Integration\EmployeeShiftWindowController;
use App\Http\Controllers\Api\Integration\MobileAttendanceDayController;
use App\Http\Controllers\Api\Integration\TeamAttendanceIntegrationController;
use App\Http\Controllers\Api\Integration\ZktecoPinResolverController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

/*
|--------------------------------------------------------------------------
| Health probe
|--------------------------------------------------------------------------
|
| Unauthenticated liveness endpoint for the fleet gatekeeper and the
| container healthcheck. It touches no database and sits outside every auth
| middleware group; the `api` prefix from RouteServiceProvider makes the
| final URI /api/health. It answers 200 with {"ok":true} as soon as PHP-FPM
| can serve requests.
|
*/
Route::get('/health', function () {
  return response()->json(['ok' => true]);
})->name('health');

Route::get('/get-sales-employee-list', [EmployeeFacilityController::class, 'getSalesEmployees'])->name('getSalesEmployees');
Route::get('/get-all-employee-list', [EmployeeFacilityController::class, 'getAllEmployees'])->name('getAllEmployees');

Route::prefix('zkteco')->group(function () {
  Route::get('stats', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'stats']);
  Route::get('access-events', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'accessEvents']);
  Route::get('device-status', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'deviceStatus']);
  Route::get('users', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'users']);
  Route::get('raw-logs', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'rawLogs']);
  Route::get('timeline', [\App\Http\Controllers\ZKTeco\DashboardController::class, 'timeline']);

  Route::get('raw-logs-list', [\App\Http\Controllers\ZKTeco\RawLogsController::class, 'index']);
  Route::post('register-user', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'store']);
  Route::put('device-users/{id}', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'update']);
  Route::delete('device-users/{id}', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'destroy']);
  Route::post('sync-device-users', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'syncDeviceUsers']);
  Route::get('device-users-list', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'deviceUsersList']);
  Route::get('command-status/{device_sn}/{pin}', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'commandStatus']);
  Route::get('known-devices', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'knownDevices']);
  Route::get('registration-options', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'registrationOptions']);
  Route::get('employee-options', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'employeeOptions']);
  Route::get('registration-stats', [\App\Http\Controllers\ZKTeco\UserRegistrationController::class, 'registrationStats']);
});


Route::group(['prefix' => 'v1'], function () {
  Route::post('register', [RegisterController::class, 'register']);
  Route::post('/a/login', [RegisterController::class, 'login'])
    ->middleware('throttle:login');
  // Public, device-bound biometric proof. The app signs a server nonce with the
  // ECDSA key held in Android Keystore; no password is sent.
  Route::post('mobile/biometric-challenge', [MobileBiometricController::class, 'challenge'])
    ->middleware('throttle:biometric-challenge');
  Route::post('mobile/biometric-login', [MobileBiometricController::class, 'login'])
    ->middleware('throttle:biometric-login');
  // Face sign-in: a device-bound credential mints a session, so it must work with
  // no session to present. Unknown, revoked and wrong-secret all answer 401.
  Route::post('mobile/face-login', [MobileBiometricController::class, 'faceLogin'])
    ->middleware('throttle:20,1');
  // Public internet-time probe. The server clock is not evidence, and neither is
  // the phone's, so the app asks what time it is and sends its own answer back
  // with the punch for a server-side drift check.
  Route::get('time', [InternetTimeController::class, 'show'])
    ->middleware('throttle:attendance-time')
    ->name('attendance.time');
  // Outside jwt.verify so expired tokens can still refresh within refresh_ttl.
  Route::post('refresh', [RegisterController::class, 'refresh']);
});

Route::group(['prefix' => 'v1', 'middleware' => 'integration.auth'], function () {
  Route::get('/getsectorlisturl', [SectorController::class, 'getSectorList'])->name('integration.getSectorList');
  Route::get('allsectors', [SectorController::class, 'getApprovedSectors'])->name('getApprovedSectors');
  Route::get('getEmployeeListSearchinfo', [EmployeeController::class, 'getEmployeeListSearchinfo'])->name('getEmployeeListSearchinfo');
  Route::get('getemployeelisturl', [EmployeeController::class, 'getEmployeeList'])->name('getEmployeeList');
  Route::get('/empfacility', [EmployeeFacilityController::class, 'index'])->name('integration.empfacility.index');
  Route::get('/team-attendance-details', [AttendanceController::class, 'teamAttendanceDetails']);
  Route::get('/team-attendance-details-zkteco', [TeamAttendanceOverlayController::class, 'index']);

  Route::prefix('integration')->group(function () {
    Route::get('/attendance-details-bulk', [TeamAttendanceIntegrationController::class, 'attendanceDetailsBulk']);
    Route::get('/attendance-requests-bulk', [TeamAttendanceIntegrationController::class, 'attendanceRequestsBulk'])
      ->name('integration.attendanceRequestsBulk');
    Route::get('/attendance-logs-bulk', [TeamAttendanceIntegrationController::class, 'attendanceLogsBulk']);
    Route::get('/employee-attendance-meta', [TeamAttendanceIntegrationController::class, 'employeeAttendanceMeta']);
    Route::get('/accessible-employee-ids', [TeamAttendanceIntegrationController::class, 'accessibleEmployeeIds']);
    Route::get('/zkteco/resolve-pin/{pin}', [ZktecoPinResolverController::class, 'resolvePin'])
      ->name('integration.zkteco.resolvePin');
    // Same guard as resolve-pin: the ZKTeco companion app resolves a PIN and asks
    // for that employee's shift window in one hop.
    Route::get('/employee-shift-window', [EmployeeShiftWindowController::class, 'show'])
      ->name('integration.employeeShiftWindow');
    Route::get('/employee-shift-windows-bulk', [EmployeeShiftWindowController::class, 'bulk'])
      ->name('integration.employeeShiftWindowsBulk');
  });
});

// Mirror intake: one employee-day arrives from the ZKTeco side and is span
// merged into new_attendance_requests (earliest in, latest out). Cross-domain
// endpoints stay outside the auth guards by convention.
Route::post('/v1/integration/mobile-attendance-day', [MobileAttendanceDayController::class, 'store'])
  ->name('integration.mobileAttendanceDay');




// Sales and POS data for the attendance app. Every route carries a permission
// guard; the controller then narrows the result to the caller's own sales scope.
// See docs/MOBILE_SALES_POS_PROXY.md.
Route::group(['prefix' => 'v1/mobile/sales', 'middleware' => 'jwt.verify'], function () {
    Route::get('persons', [MobileSalesProxyController::class, 'persons'])->middleware('permission:salesOrder.read');
    Route::get('person/{employeeId}/sales', [MobileSalesProxyController::class, 'personSales'])->middleware('permission:salesOrder.read');
    Route::get('pos/sectors', [MobileSalesProxyController::class, 'sectors'])->middleware('permission:posOrder.read');
    Route::get('pos/categories', [MobileSalesProxyController::class, 'categories'])->middleware('permission:posOrder.read');
    Route::get('pos/orders', [MobileSalesProxyController::class, 'orders'])->middleware('permission:posOrder.read');
    Route::get('pos/orders/{id}', [MobileSalesProxyController::class, 'orderShow'])->middleware('permission:posOrder.read');
});

Route::group(['prefix' => 'v1', 'middleware' => 'jwt.verify'], function () {
  Route::get('get-countries', [LocationController::class, 'getAllCountries'])->name('get-countries');
  Route::get('get-divisions', [LocationController::class, 'getAllDivisions'])->name('get-divisions');
  Route::get('get-only-divisions', [LocationController::class, 'getOnlyDivisions'])->name('get-only-divisions');
  Route::get('get-districts', [LocationController::class, 'getDistricts'])->name('getDistrict');
  Route::get('get-districts/{division_id}', [LocationController::class, 'getAllDistricts'])->name('get-districts');
  Route::get('get-upazilas/{district_id}', [LocationController::class, 'getAllUpazilas'])->name('get-upazilas');
  Route::get('get-upazilas', [LocationController::class, 'getUpazilas'])->name('getUpazila');
  Route::get('/leave/balance', [AttendanceController::class, 'getLeaveBalance']);

  Route::get('logout', [RegisterController::class, 'logout']);
  // admin roles
  Route::get('/get_roles', [\App\Http\Controllers\Api\RoleController::class, 'index']);
  Route::post('/add/role', [\App\Http\Controllers\Api\RoleController::class, 'storeRole']);
  Route::get('/single_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'search_by_role']);
  Route::post('/update_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'update_role_By_RoleId']);
  Route::delete('/delete_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'delete_role_By_RoleId']);
  //manage permission
  Route::get('/get_permissions', [\App\Http\Controllers\Api\RoleController::class, 'permission']);
  Route::post('/store/permission', [\App\Http\Controllers\Api\RoleController::class, 'store']);
  Route::post('/update_permission/{id}', [\App\Http\Controllers\Api\RoleController::class, 'updatePermission']);
  Route::delete('/delete_permission/{id}', [\App\Http\Controllers\Api\RoleController::class, 'deletePermission']);

  //role-has-permission
  Route::get('/role/permission/list', [\App\Http\Controllers\Api\RoleController::class, 'getRolePermission']);
  Route::post('/role/permission/store', [\App\Http\Controllers\Api\RoleController::class, 'storeRolePermission']);
  Route::post('/role/permission/update', [\App\Http\Controllers\Api\RoleController::class, 'updateRolePermission']);
  Route::get('/getPermissionByRole', [\App\Http\Controllers\Api\RoleController::class, 'getPermissionByRole']);

  //    //role has user
  //    Route::post('/user/assign/ByRole',[\App\Http\Controllers\Api\RoleController::class,'userHasRole']);
  //    Route::post('/update/assign/ByRole',[\App\Http\Controllers\Api\RoleController::class,'updateUserHasRole']);

  Route::get('increments/eligible-employees', [IncrementController::class, 'eligibleEmployees']);
  Route::middleware(['throttle:300,1'])->group(function () {
    Route::apiResource('increment', IncrementController::class);
    Route::post('/inc/status/update/{id}', [IncrementController::class, 'statusUpdate'])
        ->name('Status-update');
  });

  // admin user module
  Route::get('/user/list', [\App\Http\Controllers\Api\UserController::class, 'allUser']);
  Route::get('/get-my-info', [\App\Http\Controllers\Api\UserController::class, 'getSelf']);
  Route::prefix('onboard-user')->group(function () {
    Route::get('/options', [OnboardUserController::class, 'options']);
    Route::get('/email-suggestion', [OnboardUserController::class, 'emailSuggestion']);
    Route::post('/', [OnboardUserController::class, 'store']);
    Route::get('/{userId}/credentials', [OnboardUserController::class, 'credentials']);
  });
  Route::prefix('mobile')->group(function () {
    Route::get('/attendance-requests', [MobileAttendanceController::class, 'index']);
    Route::post('/attendance-requests', [MobileAttendanceController::class, 'store']);
    // Location backfill: the app punches immediately after the face verifies and
    // fills the coordinates in here once the GPS fix lands.
    Route::post('/attendance-requests/{id}/location', [MobileAttendanceController::class, 'updateLocation']);
    Route::get('/face-registration', [MobileFaceRegistrationController::class, 'show']);
    Route::post('/face-registration', [MobileFaceRegistrationController::class, 'store']);
    Route::post('/biometric-punch-authorization', [MobileBiometricController::class, 'punchAuthorization']);
    Route::get('/shift-window', [MobileShiftWindowController::class, 'show']);
    Route::post('/integrity-events', [MobileIntegrityEventController::class, 'store'])
      ->middleware('throttle:30,1');
    Route::get('/biometric-credentials', [MobileBiometricController::class, 'index']);
    Route::post('/biometric-credentials', [MobileBiometricController::class, 'store']);
    Route::delete('/biometric-credentials/{credentialId}', [MobileBiometricController::class, 'destroy']);
    Route::put('/biometric-preferences', [MobileBiometricController::class, 'updatePreferences']);
    Route::get('/holidays', [MobileHolidayController::class, 'index']);
  });
  Route::prefix('attendance-requests')->group(function () {
    Route::get('/', [AttendanceRequestWorkflowController::class, 'index']);
    Route::get('/{id}', [AttendanceRequestWorkflowController::class, 'show']);
    Route::post('/{id}/supervisor-decision', [AttendanceRequestWorkflowController::class, 'supervisorDecision']);
    Route::post('/{id}/hr-decision', [AttendanceRequestWorkflowController::class, 'hrDecision']);
  });
  Route::prefix('attendance-supervisor-assignments')->group(function () {
    Route::get('/', [AttendanceSupervisorAssignmentController::class, 'index']);
    Route::post('/', [AttendanceSupervisorAssignmentController::class, 'store']);
    Route::put('/{id}', [AttendanceSupervisorAssignmentController::class, 'update']);
    Route::delete('/{id}', [AttendanceSupervisorAssignmentController::class, 'destroy']);
    Route::get('/options/list', [AttendanceSupervisorAssignmentController::class, 'options']);
  });
  Route::prefix('attendance-devices')->group(function () {
    Route::get('/', [AttendanceDeviceController::class, 'index']);
    Route::post('/{id}/approve', [AttendanceDeviceController::class, 'approve']);
    Route::post('/{id}/reject', [AttendanceDeviceController::class, 'reject']);
    Route::delete('/{id}', [AttendanceDeviceController::class, 'destroy']);
    Route::get('/registered-faces', [AttendanceDeviceController::class, 'faces']);
    Route::get('/registered-biometrics', [AttendanceDeviceController::class, 'registeredBiometrics']);
    Route::post('/registered-biometrics/{credentialId}/revoke', [AttendanceDeviceController::class, 'revokeRegisteredBiometric']);
  });
  Route::get('/user-single/{id}', [\App\Http\Controllers\Api\UserController::class, 'getAdminUser']);
  Route::post('/user/store', [\App\Http\Controllers\Api\UserController::class, 'storeAdminUser']);
  Route::get('/get-my-information/{userId}', [\App\Http\Controllers\Api\UserController::class, 'getAdminUser']);
  Route::put('/user/update/{userId}', [\App\Http\Controllers\Api\UserController::class, 'updateAdminUser']);
  Route::delete('/user/delete/{userId}', [\App\Http\Controllers\Api\UserController::class, 'deleteUser']);
  Route::post('/users/status/update/{id}', [\App\Http\Controllers\Api\UserController::class, 'statusUpdate'])->name('Status-update');
  Route::get('/user/listByValue', [\App\Http\Controllers\Api\UserController::class, 'userFilter']);

  Route::post('update/{id}', [RegisterController::class, 'update']);
  //department
  Route::apiResource('departments', DepartmentController::class);
  Route::apiResource('companies', CompanyController::class);
  Route::apiResource('sectors', SectorController::class);

  Route::apiResource('designations', DesignationController::class);
  Route::apiResource('circulars', CircularController::class);
  Route::apiResource('currency', CurrencyController::class);
  Route::apiResource('sms', SmsController::class);
  Route::apiResource('leavetypes', LeaveTypeController::class);
  Route::apiResource('leaves', LeaveController::class);
  Route::apiResource('holidays', HolidayController::class);
  Route::apiResource('emptransfers', EmployeeTransferController::class);
  Route::apiResource('providentfunds', ProvidentFundController::class);
  Route::apiResource('notices', NoticeController::class);
  Route::get('/get-notice-dashboard', [NoticeController::class, 'getNoticeDashboard'])->name('getNoticeDashboard');

  Route::apiResource('loan', LoanController::class);
//   Route::apiResource('increment', IncrementController::class);
  Route::apiResource('employees', EmployeeController::class);
//   Route::get('/employee/list', [EmployeeController::class, 'getEmployeeListSearch'])->name('employee.list');



  Route::apiResource('shift', ShiftController::class);
  Route::apiResource('messdeposit', MessDepositController::class);
  Route::apiResource('bazardeposit', BazarDepositController::class);
  Route::apiResource('bazar', BazarController::class);
  Route::apiResource('bazaritem', BazarItemController::class);
  Route::apiResource('bazardetail', BazarDetailController::class);
  Route::apiResource('meal', MealController::class);
  Route::apiResource('mealdetail', MealDetailController::class);
  Route::apiResource('guest', GuestController::class);
  Route::apiResource('candidate', CandidateController::class);
  Route::get('/selectedcandidate', [CandidateController::class, 'selectedCandidate'])->name('selectedCandidate');
  Route::get('/get-candidate-list', [CandidateController::class, 'getCandidateList'])->name('getCandidateList');

  Route::apiResource('interview', InterviewController::class);
  Route::apiResource('expense-categories', ExpenseCategoryController::class);
  Route::apiResource('empfacility', EmployeeFacilityController::class)->except(['index']);
  Route::post('/update-tleave',[EmployeeFacilityController::class,'updateTLeave']);
  // Route::get('/getfacilitylisturl',[EmployeeFacilityController::class,'getFacilitiesWithEmployees'])->name('getFacilitiesWithEmployees');
  Route::get('/get-leave-employee-list', [EmployeeFacilityController::class, 'getLeaveEmpList'])->name('getLeaveEmpList');
  Route::get('/get-count-employee-list', [EmployeeFacilityController::class, 'getEmpCountList'])->name('getEmpCountList');

  Route::post('/attendance/upsert', [AttendanceController::class, 'upsert'])->name('attendance.upsert');
  Route::apiResource('attendance', AttendanceController::class);
  Route::apiResource('hrsetting', HrSettingController::class);
  Route::apiResource('termination', TerminationController::class);
  Route::apiResource('payroll', PayrollController::class);
  Route::apiResource('empkpi', EmployeeKpiController::class);
  Route::apiResource('kpiAssesment', KPIAssesmentController::class);
  Route::apiResource('assesmentResult', AssessmentResultController::class);
  Route::apiResource('banklist', BankListController::class);
  Route::apiResource('punishments',PunishmentController::class);
  Route::get('/assesmentResult/leaderboard/list', [AssessmentResultController::class, 'sort']);
  Route::get('/assesmentResult/leaderboard/ByMonth', [AssessmentResultController::class, 'sortByMonth']);

  Route::post('/attendance/status/update/{id}', [AttendanceController::class, 'statusUpdate'])->name('attendance.status.update');
  Route::get('/getemployeefaci/{employeeId}', [EmployeeFacilityController::class, 'getEmployeeData']);
  Route::get('/employeefacilityledgers', [EmployeeFacilityController::class, 'employeeFacilityLedger']);
  Route::get('/employeefacilityledgersList', [EmployeeFacilityController::class, 'employeefacilityledgersList']);
  Route::get('/searchByEmployee', [AttendanceController::class, 'searchByEmpId'])->name('searchByEmpId');
  Route::get('/searchBySectorIdShiftIdDate', [AttendanceController::class, 'searchBySectorIdShiftIdDate'])->name('searchBySectorIdShiftIdDate');
  Route::get('/searchBySectorIdDate', [AttendanceController::class, 'searchBySectorIdDate'])->name('searchBySectorIdDate');
  Route::get('/searchByEmployeeIdMonth', [AttendanceController::class, 'searchByEmployeeIdMonth'])->name('searchByEmployeeIdMonth');
  Route::get('/searchByEmployeeIdStartDateEndDate', [AttendanceController::class, 'searchByEmployeeIdStartDateEndDate'])->name('searchByEmployeeIdStartDateEndDate');
  Route::get('/att-records-with-filter', [AttendanceController::class, 'searchBySectorIdShiftIdStartDateEndDate'])->name('searchBySectorIdShiftIdStartDateEndDate');
  Route::get('/search', [EmployeeController::class, 'search'])->name('search');
  Route::get('/getEmpSectorIdShiftId', [EmployeeController::class, 'getEmpSectorIdShiftId'])->name('getEmpSectorIdShiftId');
  Route::post('/emp/status/update/{id}', [EmployeeController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/baz/status/update/{id}', [BazarController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/bdp/status/update/{id}', [BazarDepositController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/can/status/update/{id}', [CandidateController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/cir/status/update/{id}', [CircularController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/com/status/update/{id}', [CompanyController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/dep/status/update/{id}', [DepartmentController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/deg/status/update/{id}', [DesignationController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/empf/status/update/{id}', [EmployeeFacilityController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/empt/status/update/{id}', [EmployeeTransferController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/gst/status/update/{id}', [GuestController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/hday/status/update/{id}', [HolidayController::class, 'statusUpdate'])->name('Status-update');
//   Route::post('/inc/status/update/{id}', [IncrementController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/int/status/update/{id}', [InterviewController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/lv/status/update/{id}', [LeaveController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/ltype/status/update/{id}', [LeaveTypeController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/lon/status/update/{id}', [LoanController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/mel/status/update/{id}', [MealController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/mdp/status/update/{id}', [MessDepositController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/noti/status/update/{id}', [NoticeController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/pvf/status/update/{id}', [ProvidentFundController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/sec/status/update/{id}', [SectorController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/hset/status/update/{id}', [HrSettingController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/trm/status/update/{id}', [TerminationController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/pay/status/update/{id}', [PayrollController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/kpi/status/update/{id}', [EmployeeKpiController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/bank/status/update/{id}', [BankListController::class, 'statusUpdate'])->name('Status-update');
  Route::post('/pun/status/update/{id}', [PunishmentController::class, 'statusUpdate'])->name('Status-update');

  Route::get('/searchBySectorIdStartDateEndDate', [MealController::class, 'searchBySectorIdStartDateEndDate'])->name('searchBySectorIdStartDateEndDate');
  Route::get('/searchMealByEmployeeIdMonth', [MealController::class, 'searchByEmployeeIdMonth'])->name('searchByEmployeeIdMonth');

  Route::get('/searchBySectorIdDate', [BazarController::class, 'searchBySectorIdDate']);
  Route::get('/searchBySectorIdAndMonth', [MealController::class, 'searchBySectorIdAndMonth']);
  Route::get('/gustMealCostCalculate', [MealController::class, 'gustMealCostCalculate']);
  Route::get('/mealbypermission', [MealController::class, 'getDataShamim'])->name('mealbypermission');

  Route::get('/get/list', [UserActivityController::class, 'index'])->name('get_list');
  Route::get('/get/useracti_list', [UserActivityController::class, 'useracti_list'])->name('useracti_list');
  Route::get('/get/log/list', [LogActivityController::class, 'index'])->name('get-list');
  Route::delete('/delete/log/list', [LogActivityController::class, 'destroy'])->name('delete_list');

  // KPI Question
  Route::post('/kpi-questions', [KPIQuestionController::class, 'store'])->name('CreateKPIQuestion');
  Route::get('/kpi-questions/list', [KPIQuestionController::class, 'index'])->name('KPIQuestionsList');
  Route::get('/kpi-questions/{id}', [KPIQuestionController::class, 'show'])->name('OneKPIQuestion');
  Route::post('/update/kpi-questions/{id}', [KPIQuestionController::class, 'update'])->name('UpdateKPIQuestions');
  Route::delete('/delete/kpi-question/{id}', [KPIQuestionController::class, 'destroy'])->name('DeleteKPIQuestion');
  Route::get('/deleted/kpi-questions', [KPIQuestionController::class, 'getDeletedData'])->name('DeletedKPIQuestion');
  Route::put('/restore/kpi-questions/{id}', [KPIQuestionController::class, 'makeRestoreData'])->name('makeRestoreDataKPIQuestion');
  Route::delete('/dataDeletePermanently/{id}', [KPIQuestionController::class, 'dataDeletePermanently'])->name('dataDeletePermanently');

  Route::post('/assessment-result-status-update/{id}', [AssessmentResultController::class, 'updateStatus']);

  // Payroll
  Route::post('/payroll-generate', [PayrollController::class, 'createPayroll'])->name('GeneratePayroll');
  Route::post('/make-db-entries', [PayrollController::class, 'dbEntry'])->name('MakeDBEntries');
  Route::get('/payroll-summary-grouped', [PayrollController::class, 'sectorMonthSummary'])->name('GetSectorMonthPayrollSummary');
  Route::get('/get-payrolls-with', [PayrollController::class, 'getPayrollsWith'])->name('GetPayrollsWith');
  Route::post('/update-payrolls', [PayrollController::class, 'updatePayrolls'])->name('UpdatePayrolls');
  // Route::post('/update-payrolls-status', [PayrollController::class, 'updatePayrollsStatus'])->name('UpdatePayrollsStatus');
  Route::get('/get-bank-payrolls', [BankListController::class, 'getBankListPayrolls'])->name('getBankListPayrolls');


  // Provident fund additional operations
  Route::post('/close-provident-funds', [ProvidentFundCOntroller::class, 'closeProvidentFund'])->name('ClosePF');
  Route::get('/provident-fund-closing-range', [ProvidentFundCOntroller::class, 'getClosingRange'])->name('GetClosingRange');

  Route::get('/get/pay-loan', [LoanPaymentController::class, 'index']);
  Route::post('/pay-loan/store', [LoanPaymentController::class, 'store']);
  Route::get('/pay-loan/show/{id}', [LoanPaymentController::class, 'show']);
  Route::put('/pay-loan/update/{id}', [LoanPaymentController::class, 'update']);
  Route::delete('/pay-loan/delete/{id}', [LoanPaymentController::class, 'delete']);
  Route::post('/pay-loan/update-status/{id}', [LoanPaymentController::class, 'updateStatus']);


  //import excel
  Route::post('/import/employee/csv', [EmployeeController::class, 'importExcel']);
  Route::get('/export/employee/csv', [EmployeeController::class, 'exportExcel']);

  Route::post('/import/employeefacility/csv', [EmployeeFacilityController::class, 'importExcel']);
  Route::get('/export/employeefacility/csv', [EmployeeFacilityController::class, 'exportExcel']);

  Route::post('/import/employeebank/csv', [BankListController::class, 'importExcel']);
  Route::get('/export/employeebank/csv', [BankListController::class, 'exportExcel']);

  Route::get('/export/useractivity/csv', [UserActivityController::class, 'exportExcel']);
  Route::delete('/delete/user/list', [UserActivityController::class, 'destroy'])->name('delete_activity_list');


  //dashboard api
  Route::get('/employee/count', [EmployeeController::class, 'employeeCount']);
  Route::get('/get/attendance', [AttendanceController::class, 'attendanceCountByDays']);
  Route::get('/attendance-default-date', [AttendanceController::class, 'getDefaultDate']);
  Route::get('/employee-track-attendance', [AttendanceController::class, 'employeeTrack']);
  Route::get('/single-employee-attendance-details', [AttendanceController::class, 'singleEmployeeAttendanceDetails']);
  Route::get('/attendance-history-report', [AttendanceHistoryController::class, 'index']);
  Route::post('/update-employee-attendance', [AttendanceController::class, 'individualUpdate']);

  Route::get('/get/leave/count', [AttendanceController::class, 'leaveCountByDays']);
  Route::post('/increase-leave', [LeaveController::class, 'increaseLeave']);

  Route::get('/get/sectorWiseBazarAmount', [BazarController::class, 'sectorWiseBazarAmount']);
  Route::get('/get/sectorWiseBazarDeposit', [BazarDepositController::class, 'sectorWiseBazarDeposit']);
  Route::get('/employeewiseLoan', [LoanController::class, 'employeewiseLoan']);
  Route::get('/employeewiseLoanPayment', [LoanPaymentController::class, 'employeewiseLoanPayment']);
  Route::get('/employeeWisePF', [ProvidentFundController::class, 'employeeWisePF']);

  // Loan with employeeId
  Route::get('/loans-employee', [LoanController::class, 'getLoansWithEmployeeId']);
  Route::get('/loan-payments-loan-id', [LoanPaymentController::class, 'getPaymentWithLoanId']);

  // Provident fund additional APIs
  Route::post('/providentfunds-withdraw', [ProvidentFundController::class, 'withdrawProvidentFund']);
  Route::get('/providentfunds-employee', [ProvidentFundController::class, 'pfWithEmployee']);

  // Options endpoints
  Route::get('/employees-options', [EmployeeFacilityController::class, 'getEmployeesOptionsList']);
  Route::get('/employees-options-meals', [EmployeeFacilityController::class, 'employeeOptionsForMeal']);
  Route::get('/get-emp-options', [EmployeeFacilityController::class, 'getEmpFoundList']);
  Route::get('/employee-facility/officer-leave-list', [EmployeeFacilityController::class, 'getFilteredEmployeeFacilities']);
  Route::post('/employee-facility/update-filtered-tleave', [EmployeeFacilityController::class, 'updateFilteredTLeave']);

  // Add new routes for bonus management
Route::apiResource('bonus',BonusController::class);
Route::get('/populate-employees-for-bonus', [BonusController::class, 'populateEmployeesForBonus'])->name('populateEmployeesForBonus');
Route::post('/store-or-update-bonus', [BonusController::class, 'storeOrUpdateBonus'])->name('storeOrUpdateBonus');
Route::get('/bonus-summary-grouped', [BonusController::class, 'bonusSummary'])->name('bonusSummary');
Route::get('/bonus-sum-view', [BonusController::class, 'getBonusSumView'])->name('getBonusSumView');
Route::post('/approve-bonus', [BonusController::class, 'updateBonusStatus']);
Route::delete('/delete-bonus-sum', [BonusController::class, 'deleteBonusSum']);

  // Mess deposit with employeeId
  Route::get('/mess-deposit-employee', [MessDepositController::class, 'getMessDepositByEmployeeId']);

  // Facility with employeeId
  Route::get('/facility-employee', [EmployeeFacilityController::class, 'getFacilityByEmployeeId']);

  // Bazar balance and cost
  Route::get('/bazar-balance', [BazarDepositController::class, 'getBalance']);
  Route::get('/bazar-cost', [BazarDepositController::class, 'getBazarCosts']);

  // Meals
  Route::get('/meals-summary', [MealController::class, 'getSummaryWithMonth']);
  Route::get('/meals-summary-cost', [MealController::class, 'getCostSummaryWithMonth']);
  Route::get('/employee-meal-track', [MealController::class, 'trackEmployee']);
  Route::get('/meal-default-date', [MealController::class, 'getDefaultDate']);
  Route::get('/meal-val-on-load', [MealController::class, 'validateOnLoad']);

  Route::get('/php-sucks/{id}', [LoanController::class, 'phpSucks']);
  Route::post('/approve-payroll', [PayrollController::class, 'updatePayrollsStatus']);
  Route::get('/att-val-on-load', [AttendanceController::class, 'validateOnLoad']);

  Route::get('/track-meals-before-update', [MealController::class, 'trackBeforeUpdate']);
  Route::post('/update-meal-individually', [MealController::class, 'updateMealIndividually']);

  Route::get('/assessment-result-leaderboard', [AssessmentResultController::class, 'assessmentPercentageBySector']);

  //contractual worker
  Route::apiResource('contractual-worker', ContractualWorkerController::class);
  Route::post('/contractual-worker/status/update/{id}', [ContractualWorkerController::class, 'statusUpdate'])->name('CWStatus-update');
  Route::get('/contractual-workers-list', [ContractualWorkerController::class, 'getListForAttendance']);
  Route::get('/contractual-worker-track/{id}', [ContractualWorkerController::class, 'getWorkerTrack']);

  Route::apiResource('contractual-payment-ledger', ContractualPaymentLedgerController::class);
  Route::post('/contractual-payment-ledger/status/update/{id}', [ContractualPaymentLedgerController::class, 'statusUpdate'])->name('CWPayStatus-update');
  Route::get('/contractual-payment-summary', [ContractualPaymentLedger::class, 'getSectorSummary']);

  Route::apiResource('c-w-meal-attendance', ContractWorkerMealAttendanceController::class);
  Route::post('/c-w-meal-attendance/status/update/{id}', [ContractWorkerMealAttendanceController::class, 'statusUpdate'])->name('CWAttStatus-update');

  Route::post('/contractual-payment-generate', [ContractualPaymentLedgerController::class, 'generatePayment'])->name('GenerateCWPayment');
  //
  Route::get('/employees/{id}/details', [EmployeeController::class, 'getEmployeeDetails'])->name('getEmployeeDetails');

  // cash clear
  Route::get('clear', [\App\Http\Controllers\Api\UserController::class, 'clear']);

  //new api
  Route::get('circulars/details/{id}', [CircularController::class, 'getAllDetails']);
  //  Route::apiResource('expense', ExpenseController::class);
  Route::middleware('auth:sanctum')->group(function () {
  });

  Route::get('/attendance-summary', [AttendanceController::class, 'getAttendanceSummary'])->name('attendance-summary');
  Route::get('/total-attendance-summary', [AttendanceController::class, 'getAllAttendanceSummary'])->name('total-attendance-summary');

  //GuestMeal
  Route::get('/guest-meal-sum', [MealController::class, 'getGuestMealSummary'])->name('guest-meal-sum');
//Attandance view Table api


// Route::get('/view-attendance-details', [AttendanceDetailController::class, 'index']);
// Route::get('/view-attendance-summary', [AttendanceDetailController::class, 'summary']);

  /* ================================== auth API ends ==================================*/

  /* ================================== admin API starts ==================================*/
  Route::group(['middleware' => 'auth:sanctum', 'prefix' => 'my-account', 'as' => 'my-account.'], function () {
    //write admin api

  });
  /* ================================== admin API ends ==================================*/

  /* ================================== New API starts ==================================*/

    Route::prefix('new-attendance')->group(function () {
        Route::get('/',              [NewAttendanceController::class, 'index']);
        Route::post('/',             [NewAttendanceController::class, 'store']);
        Route::get('/{id}',          [NewAttendanceController::class, 'show']);
        Route::post('/{id}',          [NewAttendanceController::class, 'update']);
        Route::delete('/{id}',       [NewAttendanceController::class, 'destroy']);
        Route::post('/{id}/status',  [NewAttendanceController::class, 'statusUpdate']);
        Route::post('/{id}/details', [NewAttendanceController::class, 'upsertDetails']);
        Route::delete('/details/{detailId}', [NewAttendanceController::class, 'deleteDetail']);
    });

    Route::prefix('new-attendance-logs')->group(function () {
      Route::get('/',           [NewAttendanceLogController::class, 'index']);
      Route::post('/',          [NewAttendanceLogController::class, 'store']);
      Route::get('/{id}',       [NewAttendanceLogController::class, 'show']);
      Route::delete('/{id}',    [NewAttendanceLogController::class, 'destroy']);
      Route::post('/bulk',      [NewAttendanceLogController::class, 'bulkStore']);
      Route::delete('/purge',   [NewAttendanceLogController::class, 'purge']); // optional
    });


    Route::prefix('new-employee-documents')->group(function () {
        Route::get('/',        [NewEmployeeDocumentController::class, 'index']);
        Route::post('/',       [NewEmployeeDocumentController::class, 'store']);
        Route::get('/{id}',    [NewEmployeeDocumentController::class, 'show']);
        Route::post('/{id}',   [NewEmployeeDocumentController::class, 'update']);
        Route::delete('/{id}', [NewEmployeeDocumentController::class, 'destroy']);
    });


    Route::prefix('new-leave-types')->group(function () {
        Route::get('/',              [NewLeaveTypeController::class, 'index']);
        Route::post('/',             [NewLeaveTypeController::class, 'store']);
        Route::get('/{id}',          [NewLeaveTypeController::class, 'show']);
        Route::post('/{id}',         [NewLeaveTypeController::class, 'update']);
        Route::delete('/{id}',       [NewLeaveTypeController::class, 'destroy']);
        Route::post('/{id}/status',  [NewLeaveTypeController::class, 'statusUpdate']);
    });


    Route::prefix('new-holiday-work-logs')->group(function () {
        Route::get('/',              [NewHolidayWorkLogController::class, 'index']);
        Route::post('/',             [NewHolidayWorkLogController::class, 'store']);
        Route::get('/{id}',          [NewHolidayWorkLogController::class, 'show']);
        Route::post('/{id}',         [NewHolidayWorkLogController::class, 'update']);
        Route::delete('/{id}',       [NewHolidayWorkLogController::class, 'destroy']);
        Route::post('/{id}/status',  [NewHolidayWorkLogController::class, 'statusUpdate']);
        Route::post('/bulk',         [NewHolidayWorkLogController::class, 'bulkUpsert']);
    });

    Route::prefix('new-leave-policies')->group(function () {
        Route::get('/',              [NewLeavePolicyController::class, 'index']);
        Route::post('/',             [NewLeavePolicyController::class, 'store']);
        Route::get('/{id}',          [NewLeavePolicyController::class, 'show']);
        Route::post('/{id}',         [NewLeavePolicyController::class, 'update']);
        Route::delete('/{id}',       [NewLeavePolicyController::class, 'destroy']);
        Route::post('/{id}/status',  [NewLeavePolicyController::class, 'statusUpdate']);
        Route::post('/bulk',         [NewLeavePolicyController::class, 'bulkUpsert']);
    });

    Route::prefix('new-leave-years')->group(function () {
        Route::get('/',               [NewLeaveYearController::class, 'index']);
        Route::post('/',              [NewLeaveYearController::class, 'store']);
        Route::get('/{id}',           [NewLeaveYearController::class, 'show']);
        Route::post('/{id}',          [NewLeaveYearController::class, 'update']);
        Route::delete('/{id}',        [NewLeaveYearController::class, 'destroy']);
        Route::post('/{id}/status',   [NewLeaveYearController::class, 'statusUpdate']);
    });

    Route::prefix('new-leave-stocks')->group(function () {
      Route::get('/',        [NewLeaveStockController::class, 'index']);
      Route::post('/',       [NewLeaveStockController::class, 'store']);
      Route::get('/{id}',    [NewLeaveStockController::class, 'show']);
      Route::post('/{id}',   [NewLeaveStockController::class, 'update']); // your style
      Route::delete('/{id}', [NewLeaveStockController::class, 'destroy']);
      Route::post('/bulk',   [NewLeaveStockController::class, 'bulkUpsert']);
    });


    Route::prefix('new-leave-ledgers')->group(function () {
        Route::get('/',        [NewLeaveLedgerController::class, 'index']);
        Route::post('/',       [NewLeaveLedgerController::class, 'store']);
        Route::get('/{id}',    [NewLeaveLedgerController::class, 'show']);
        Route::post('/{id}',   [NewLeaveLedgerController::class, 'update']);
        Route::delete('/{id}', [NewLeaveLedgerController::class, 'destroy']);
        Route::post('/bulk',   [NewLeaveLedgerController::class, 'bulkInsert']);
    });

    Route::prefix('sms-send')->group(function () {
        Route::get('/meta', [SmsSendController::class, 'meta']);
        Route::get('/recipients', [SmsSendController::class, 'recipients']);
        Route::post('/sync', [SmsSendController::class, 'sync']);
        Route::get('/', [SmsSendController::class, 'index']);
        Route::post('/', [SmsSendController::class, 'store']);
        Route::post('/{id}/retry', [SmsSendController::class, 'retry'])->whereNumber('id');
    });



Route::apiResource('new-leave-adjustments', controller: NewLeaveAdjustmentController::class);

Route::post('new-leave-adjustments/{id}/status', [NewLeaveAdjustmentController::class, 'updateStatus']);
Route::post('new-leave-adjustments/bulk-status', [NewLeaveAdjustmentController::class, 'bulkStatus']);

//
Route::post('employee-facilities/sync-tleave-from-attendance', [EmployeeFacilityController::class, 'syncTLeaveFromAttendance']);
Route::post('employee-facilities/debug-tleave-sync', [EmployeeFacilityController::class, 'debugTLeaveSync']);

//

Route::get('/assessment-question-wise-report',[AssessmentReportController::class,'questionWiseReport']);

Route::post('/mdp/status/bulk-update',[MessDepositController::class, 'bulkUpdateStatus']);

/* ================================== admin API ends ==================================*/

// sales project zones
Route::get('/get-zone-list', [EmployeeFacilityController::class,'getZoneList']);

  // PCNS notifications: /api/v1/pcns/* (see docs/PCNS_NOTIFICATION.md)
  require __DIR__ . '/pcns.php';

});