<?php

namespace App\Http\Controllers\Api;

use App\Exports\EmployeeExport;
use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Imports\EmployeeImport;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Interview;
use App\Models\UserManagesSectors;
use App\Services\ZKTeco\EmployeeDeviceSyncNotifier;
use App\Traits\SectorFilter;
use App\Traits\UploadAble;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class EmployeeController extends Controller
{
    use  UploadAble;

    public function index(Request $request)
    {
        $emp_id = $request->emp_id ?? null;
        $full_name = $request->full_name ?? null;
        $phone_number = $request->phone_number ?? null;
        $email = $request->email ?? null;
        $blood_group = $request->blood_group ?? null;
        $startDate = $request->input('startDate');
        $endDate = $request->input('endDate');
        $status = $request->status ?? null;

        $query = Employee::query();

        if (!empty($emp_id)) {
            $query->where('emp_id', 'LIKE', '%' . $emp_id . '%');
        }

        if (!empty($full_name)) {
            $query->where(function ($query) use ($full_name) {
                $query->where('first_name', 'LIKE', '%' . $full_name . '%')
                    ->orWhere('last_name', 'LIKE', '%' . $full_name . '%');
            });
        }

        if (!empty($phone_number)) {
            $query->where('phone_number', $phone_number);
        }

        if (!empty($email)) {
            $query->where('email', $email);
        }

        if (!empty($blood_group)) {
            $query->where('blood_group', $blood_group);
        }

        if (!empty($startDate) && !empty($endDate)) {
            $query->whereBetween('doj', [$startDate, $endDate]);
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $totalCount = $query->count();
        $limit = $totalCount > 50 ? 50 : $totalCount;
        $employees = $query->orderBy('id', 'desc')->paginate($limit);

        if ($employees->isEmpty()) {
            return response()->json([
                'message' => 'No Employee found',
                'data' => [],
            ], 200);
        }

        // Use the EmployeeResource to transform the data
        $transformedEmployees = EmployeeResource::collection($employees);

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedEmployees,
            'totalCount' => $totalCount
        ], 200);
    }


    //   public function employeeCount()
    //   {
    //     $userid = auth()->user()->id;
    //     $userHasSectors = UserManagesSectors::where('userId', $userid)->pluck('sectorId')->toArray();

    //     $sectorsWithEmployeeCounts = Employee::whereHas('facility', function ($facilityQuery) use ($userHasSectors) {
    //       $facilityQuery->whereIn('sectorId', $userHasSectors);
    //     })->with('facility.sector')->get()->groupBy('facility.sector.name')->map(function ($employees) {
    //       return $employees->count();
    //     });

    //     if ($sectorsWithEmployeeCounts->isEmpty()) {
    //       return response()->json([
    //         'message' => 'Data not found'
    //       ], 200);
    //     } else {
    //       return response()->json([
    //         'Sector-wise Employee Count' => $sectorsWithEmployeeCounts
    //       ], 200);
    //     }
    //   }
    public function employeeCount()
    {
        $userid = auth()->user()->id;
        $cacheKey = 'employee_count_user_' . $userid;

        $data = Cache::remember($cacheKey, 120, function () use ($userid) {
            $userHasSectors = UserManagesSectors::where('userId', $userid)->pluck('sectorId')->toArray();

            $employees = Employee::whereIn('status', ['approved', 'Approved'])
                ->whereHas('facility', function ($facilityQuery) use ($userHasSectors) {
                    $facilityQuery->whereIn('sectorId', $userHasSectors)
                        ->whereIn('status', ['approved', 'Approved']);
                })
                ->with('facility.sector')
                ->get();

            // Group by sector name
            $sectorWise = $employees->groupBy('facility.sector.name')->map(function ($group) {
                return $group->count();
            })->toArray(); // ✅ ensure array

            $total = $employees->count();

            return [
                'sectorWise' => $sectorWise,
                'total' => $total
            ];
        });

        if (empty($data['total'])) {
            return response()->json([
                'message' => 'Data not found'
            ], 200);
        } else {
            return response()->json([
                'Total Employees' => $data['total'],
                'Sector-wise Employee Count' => $data['sectorWise']
            ], 200);
        }
    }
    public function search(Request $request)
    {
        $query = Employee::query();
        if ($request->has('search')) {
            $searchTerm = $request->input('search');
            $query->where(function ($q) use ($searchTerm) {
                $q->where('first_name', 'like', '%' . $searchTerm . '%')
                    ->orWhere('last_name', 'like', '%' . $searchTerm . '%')
                    ->orWhere('email', 'like', '%' . $searchTerm . '%');
            });
        }

        $employees = $query->latest()->paginate(10);

        if ($employees->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }

        return EmployeeResource::collection($employees);
    }



    public function store(EmployeeRequest $request)
    {
        try {
            $lastEmployee = Employee::orderBy('id', 'desc')->first();
            if ($lastEmployee) {
                $nextId = $lastEmployee->id + 1;
            } else {
                $nextId = 1;
            }
            $employee = new Employee();
            $employee->emp_id = 'emp-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
            $employee->candidateCode = $request->candidateCode;
            $employee->first_name = $request->first_name;
            $employee->last_name = $request->last_name;
            $employee->doj = $request->doj;
            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.employee'));
                $employee->image = $filename;    //update new filename
            }
            $employee->email = $request->email;
            $employee->fathersName = $request->fathersName;
            $employee->mothersName = $request->mothersName;
            $employee->educationType = $request->educationType;
            $employee->educationalDetails = $request->educationalDetails;
            $employee->phone_number = $request->phone_number;
            $employee->officeNumber = $request->officeNumber;
            $employee->family_number = $request->family_number;
            $employee->nid = $request->nid;
            $employee->passport = $request->passport;
            $employee->dob = $request->dob;
            $employee->gender = $request->gender;
            $employee->marital_status = $request->marital_status;
            $employee->blood_group = $request->blood_group;
            $employee->current_address = $request->current_address;
            $employee->permanent_address = $request->permanent_address;
            $employee->crBy = auth()->id();
            $employee->status = 'pending';

            $employee->save();
            // dd($employee);
            return response()->json([
                'message' => 'Employee created successfully',
                'data' => new EmployeeResource($employee),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $employee = Employee::with(['facility', 'facility.company', 'facility.sector', 'facility.department', 'facility.designation', 'facility.shift'])->find($id);
        if (!$employee) {
            return response()->json(['message' => 'Employee not found'], 404);
        }
        return new EmployeeResource($employee, true);
    }



    public function update(EmployeeRequest $request, $id)
    {
        try {

            $employee = Employee::find($id);

            if (!$employee) {
                return $this->sendError('Employee not found.');
            }

            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.employee'));
                $this->deleteOne(config('imagepath.employee'), $employee->image);
                $employee->update(['image' => $filename]);
            } else {
                $employeeimg = Employee::find($id);
                $employee->image = $employeeimg->image;
            }
            $employee->candidateCode = $request->candidateCode;
            $employee->first_name = $request->first_name;
            $employee->last_name = $request->last_name;
            $employee->doj = $request->doj;
            $employee->email = $request->email;
            $employee->fathersName = $request->fathersName;
            $employee->mothersName = $request->mothersName;
            $employee->educationType = $request->educationType;
            $employee->educationalDetails = $request->educationalDetails;
            $employee->officeNumber = $request->officeNumber;
            $employee->phone_number = $request->phone_number;
            $employee->family_number = $request->family_number;
            $employee->nid = $request->nid;
            $employee->passport = $request->passport;
            $employee->dob = $request->dob;
            $employee->gender = $request->gender;
            $employee->marital_status = $request->marital_status;
            $employee->blood_group = $request->blood_group;
            $employee->current_address = $request->current_address;
            $employee->permanent_address = $request->permanent_address;
            $employee->status = 'pending';

            $employee->update();

            return response()->json([
                'message' => 'Employee Updated successfully',
                'data' => new EmployeeResource($employee),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    //   public function statusUpdate(Request $request, $id)
    //   {
    //     $employee = Employee::find($id);
    //     $employee->status = $request->status;

    //     $interview = null;

    //     if (strtolower($request->status) == 'approved' && isset($employee->candidateCode) && $employee->candidateCode) {
    //       // Get the approved interview
    //       $interview = Interview::where('candidateCode', $employee->candidateCode)
    //         ->where('status', 'approved')
    //         ->first();

    //       // return response()->json([
    //       //   'data' => $interview
    //       // ], 400);

    //       $interview->status = 'hired';
    //       $interview->save();
    //     }

    //     $employee->update();
    //     return response()->json([
    //       'message' => 'Employee Status change successfully',
    //     ], 200);
    //   }

    public function statusUpdate(Request $request, $id)
    {
        // Find the employee by ID
        $employee = Employee::find($id);
        if (!$employee) {
            return response()->json(['message' => 'Employee not found'], 404);
        }

        // Update the employee's status
        $previousStatus = strtolower((string) $employee->status);
        $employee->status = $request->status;
        $employee->appBy = auth()->id();

        // Check if the status is 'approved' and the employee has a candidateCode
        if (strtolower($request->status) == 'approved' && isset($employee->candidateCode) && $employee->candidateCode) {
            // Get the approved interview
            $interview = Interview::where('candidateCode', $employee->candidateCode)
                ->where('status', 'approved')
                ->first();

            // Check if an approved interview was found
            if ($interview) {
                // Update the interview status to 'hired'
                $interview->status = 'hired';
                $interview->save();
            }
        }

        // Save the updated employee data
        $employee->save();

        // An approval adds the employee to every device; a termination removes
        // them. The device platform returns which devices took the change and
        // which are offline, and that is what the UI toasts.
        $deviceSync = $this->syncEmployeeToDevices($employee, $previousStatus);

        $response = ['message' => 'Employee status changed successfully'];
        if ($deviceSync !== null) {
            $response['device_sync'] = $deviceSync;
        }

        // Return a success response
        return response()->json($response, 200);
    }

    /**
     * @return array{devices: list<array<string, mixed>>, summary: array<string, int>, reason?: string}|null
     */
    private function syncEmployeeToDevices(Employee $employee, string $previousStatus): ?array
    {
        $newStatus = strtolower((string) $employee->status);

        if ($newStatus === $previousStatus) {
            return null;
        }

        if ($newStatus === 'approved') {
            $event = EmployeeDeviceSyncNotifier::EVENT_APPROVED;
        } elseif ($newStatus === 'terminated') {
            $event = EmployeeDeviceSyncNotifier::EVENT_TERMINATED;
        } else {
            return null;
        }

        try {
            return app(EmployeeDeviceSyncNotifier::class)->notify($employee, $event);
        } catch (\Throwable $e) {
            Log::warning('employee_device_sync.notify_failed', [
                'employee_id' => $employee->id,
                'event' => $event,
                'error' => $e->getMessage(),
            ]);

            return [
                'devices' => [],
                'summary' => ['updated' => 0, 'pending' => 0],
                'reason' => 'device_sync_failed',
            ];
        }
    }

    public function destroy($id)
    {
        $employee = Employee::find($id);
        if (!$employee) {
            return response()->json(['message' => 'Employee not found'], 404);
        }
        //        Attendance::where('employee_id', $id)->get()->each->delete();
        //        TaskTarget::where('employee_id', $id)->get()->each->delete();
        //        LeaveManage::where('employee_id', $id)->get()->each->delete();

        if ($employee->image) {
            $this->deleteOne(config('imagepath.employee'), $employee->image);
        }

        $employee->delete();

        // A deleted employee must stop opening doors too.
        $deviceSync = null;
        try {
            $deviceSync = app(EmployeeDeviceSyncNotifier::class)
                ->notify($employee, EmployeeDeviceSyncNotifier::EVENT_TERMINATED);
        } catch (\Throwable $e) {
            Log::warning('employee_device_sync.notify_failed', [
                'employee_id' => $employee->id,
                'event' => EmployeeDeviceSyncNotifier::EVENT_TERMINATED,
                'error' => $e->getMessage(),
            ]);
        }

        $response = ['message' => 'Employee deleted successfully'];
        if ($deviceSync !== null) {
            $response['device_sync'] = $deviceSync;
        }

        return response()->json($response, 200);
    }

    public function getEmpSectorIdShiftId(Request $request)
    {
        $newDate = (new \DateTime())->format('Y-m-d');
        $currentDate = $request->date ? $request->date : $newDate;

        // First query facilities with shiftId
        $facilities = EmployeeFacility::where('shiftId', $request->shiftId)
            ->where('sectorId', $request->sectorId)
            ->select('id', 'employeeId', 'sectorId', 'shiftId', 'status')
            ->get();

        // Then query employees with employee.leave with the leave date condition above
        $employees = Employee::with(['leave' => function ($query) use ($currentDate) {
            $query->where('startDate', '<=', $currentDate)
                ->where('endDate', '>=', $currentDate)
                ->where('status', 'approved');
        }])->get(['id', 'emp_id', 'first_name', 'last_name', 'status', 'image']);

        // Create an associative array called employeesMap
        $employeesMap = [];
        foreach ($employees as $employee) {
            $employeesMap[$employee->id] = $employee;
        }

        // Associate each facility with its employee
        foreach ($facilities as $facility) {
            $facility->employee = $employeesMap[$facility->employeeId] ?? null;
        }

        return response()->json([
            'message' => 'Get Data successfully',
            'data' => $facilities
        ]);
    }


    public function importExcel(Request $request)
    {
        //        dd($request->all());
        $this->validate($request, [
            'file'           => 'required|file|mimes:csv',
        ]);
        $file = $request->file('file');
        try {
            Excel::import(new EmployeeImport, $request->file('file'));
            return response()->json([
                'message' => 'data insert successfully!'
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'There Are Some Error Please Check'
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 403);
        }
    }
    public function exportExcel()
    {
        return Excel::download(new EmployeeExport, 'employee.csv');
    }

    public function getEmployeeList()
    {
        $approvedEmployees = Employee::where('status', 'approved')
            ->select('id', 'emp_id', 'first_name', 'last_name')
            ->get();
        return response()->json([
            'data' => $approvedEmployees
        ], 200);
    }
    public function getEmployeeListSearchinfo(Request $request)
    {
        $sectorId = $request->input('sectorId') ?: $request->input('sector_id');

        $sql = "
        SELECT DISTINCT
            e.emp_id,
            e.first_name,
            e.last_name,
            ef.jDate AS join_date,
            ef.sGross AS gross_salary,
            d.name AS department,
            des.name AS designation
        FROM employees AS e
        LEFT JOIN employee_facilities AS ef
            ON ef.employeeId = e.id
        LEFT JOIN departments AS d
            ON d.id = ef.departmentId
        LEFT JOIN designations AS des
            ON des.id = ef.designationId
        WHERE e.status = 'approved'
        AND (
            ? IS NULL
            OR ? = ''
            OR ef.sectorId = ?
        )
        ORDER BY e.emp_id ASC
    ";

        $employees = DB::select($sql, [$sectorId, $sectorId, $sectorId]);

        if ($request->attributes->get('integration_public_read')) {
            $employees = array_map(function ($row) {
                $data = (array) $row;
                unset($data['gross_salary'], $data['join_date']);

                return $data;
            }, $employees);
        }

        return response()->json([
            'data' => $employees
        ], 200);
    }
    // $sectorInput = $request->input('sectorId') ?: $request->input('sector_id');
    // $sectorId = is_numeric($sectorInput) && (int) $sectorInput > 0 ? (int) $sectorInput : null;

    // $term = trim((string) (
    //   $request->input('search')
    //   ?? $request->input('q')
    //   ?? $request->input('full_name')
    //   ?? ''
    // ));

    // $limit = min(max((int) $request->input('limit', 50), 1), 100);

    // $query = Employee::query()
    //   ->where('status', 'approved')
    //   ->when($sectorId, function ($query) use ($sectorId) {
    //     $query->whereHas('facilities', function ($facilityQuery) use ($sectorId) {
    //       $facilityQuery->where('sectorId', $sectorId)
    //         ->whereIn('status', ['approved', 'Approved']);
    //     });
    //   })
    //   ->when($term !== '', function ($query) use ($term) {
    //     $query->where(function ($nested) use ($term) {
    //       if (ctype_digit($term)) {
    //         $nested->where('id', (int) $term);
    //       }

    //       $nested->orWhere('emp_id', 'LIKE', '%' . $term . '%')
    //         ->orWhere('first_name', 'LIKE', '%' . $term . '%')
    //         ->orWhere('last_name', 'LIKE', '%' . $term . '%');
    //     });
    //   })
    //   ->orderBy('first_name')
    //   ->orderBy('last_name')
    //   ->limit($limit)
    //   ->get(['id', 'emp_id', 'first_name', 'last_name']);

    // return response()->json([
    //   'data' => $query->map(function (Employee $employee) {
    //     $name = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''));

    //     return [
    //       'id' => (int) $employee->id,
    //       'name' => $name !== '' ? $name : 'Employee #' . $employee->id,
    //       'emp_code' => $employee->emp_id,
    //     ];
    //   })->values(),
    // ], 200);
    //   }
}
