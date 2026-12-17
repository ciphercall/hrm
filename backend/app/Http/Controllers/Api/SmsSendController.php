<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SmsSendRequest;
use App\Http\Resources\SmsMessageResource;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Sms;
use App\Models\SmsDealer;
use App\Models\SmsMessage;
use App\Models\SmsVendor;
use App\Models\User;
use App\Services\Sms\SmsSendService;
use App\Services\Sync\DealerSyncService;
use App\Services\Sync\VendorSyncService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class SmsSendController extends Controller
{
    public function __construct(
        private SmsSendService $sendService,
        private DealerSyncService $dealerSyncService,
        private VendorSyncService $vendorSyncService
    ) {
    }

    public function index(Request $request)
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.read')) {
            return response()->json(['message' => 'You are not authorized to view SMS logs.'], 403);
        }

        $summary = [
            'sent' => $this->filteredQuery($request)->where('status', 'sent')->count(),
            'failed' => $this->filteredQuery($request)->where('status', 'failed')->count(),
            'skipped' => $this->filteredQuery($request)->where('status', 'skipped')->count(),
            'dry_run' => $this->filteredQuery($request)->where('status', 'dry_run')->count(),
        ];

        $limit = max(1, min((int) $request->limit ?: 50, 200));

        $rows = $this->filteredQuery($request)
            ->with('sender:id,name')
            ->orderByDesc('id')
            ->paginate($limit);

        return response()->json([
            'message' => 'Success!',
            'data' => SmsMessageResource::collection($rows->getCollection())->resolve(),
            'meta' => [
                'total' => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
            ],
            'summary' => $summary,
        ], 200);
    }

    public function store(SmsSendRequest $request)
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.create')) {
            return response()->json(['message' => 'You are not authorized to send SMS.'], 403);
        }

        $recipients = $request->recipients;
        $maxRecipients = (int) config('sms_send.max_recipients');

        if (count($recipients) > $maxRecipients) {
            return response()->json([
                'message' => 'You can send to at most '.$maxRecipients.' recipients per batch.',
            ], 422);
        }

        $resolved = $this->sendService->resolveRecipients($recipients);

        if (! config('sms_send.dry_run') && ! $this->gatewayConfigured()) {
            return response()->json([
                'message' => 'SMS gateway is not configured. Set the gateway URL, API key and sender ID on Settings → SMS.',
            ], 422);
        }

        $result = $this->sendService->sendBatch(
            $resolved['sendable'],
            (string) $request->message,
            $user->id,
            $resolved['skipped']
        );

        $result['rows']->each(fn (SmsMessage $row) => $row->load('sender:id,name'));

        return response()->json([
            'message' => $result['dryRun']
                ? 'SMS batch recorded in dry-run mode; no messages were sent.'
                : 'SMS batch processed successfully.',
            'data' => [
                'batchId' => $result['batchId'],
                'total' => $result['total'],
                'sent' => $result['sent'],
                'failed' => $result['failed'],
                'skipped' => $result['skipped'],
                'dryRun' => $result['dryRun'],
            ],
            'rows' => SmsMessageResource::collection($result['rows'])->resolve(),
        ], 201);
    }

    public function meta()
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.read')) {
            return response()->json(['message' => 'You are not authorized to view SMS settings.'], 403);
        }

        $dealersSyncedAt = SmsDealer::query()->max('syncedAt');
        $vendorsSyncedAt = SmsVendor::query()->max('syncedAt');

        return response()->json([
            'data' => [
                'dealers' => SmsDealer::query()->count(),
                'vendors' => SmsVendor::query()->count(),
                'employees' => Employee::query()
                    ->whereIn('status', ['approved', 'Approved'])
                    ->whereNotNull('phone_number')
                    ->where('phone_number', '<>', '')
                    ->count(),
                'dealersSyncedAt' => $dealersSyncedAt ? (string) $dealersSyncedAt : null,
                'vendorsSyncedAt' => $vendorsSyncedAt ? (string) $vendorsSyncedAt : null,
                'gatewayConfigured' => $this->gatewayConfigured(),
                'dryRun' => (bool) config('sms_send.dry_run'),
            ],
        ], 200);
    }

    public function recipients(Request $request)
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.read')) {
            return response()->json(['message' => 'You are not authorized to load SMS recipients.'], 403);
        }

        $validated = $request->validate([
            'type' => 'required|in:dealer,vendor,employee',
            'search' => 'nullable|string|max:100',
            'limit' => 'nullable|integer|min:1|max:500',
            'page' => 'nullable|integer|min:1',
            'dealerGroup' => 'nullable|string|max:50',
            'zoneId' => 'nullable|integer',
            'vendorCategory' => 'nullable|string|max:20',
            'sectorId' => 'nullable|integer',
            'departmentId' => 'nullable|integer',
        ]);

        $type = $validated['type'];
        $limit = max(1, min((int) ($request->limit ?: 50), 500));
        $page = max(1, (int) ($request->page ?: 1));

        if ($type === 'dealer') {
            $query = SmsDealer::query()
                ->whereNotNull('phone')
                ->where('phone', '<>', '');

            $this->applySearch($query, $request->search, ['tradeName', 'tradeNameBn', 'dealerCode', 'phone']);

            if ($request->filled('dealerGroup')) {
                $query->where('dealerGroup', $request->dealerGroup);
            }

            if ($request->filled('zoneId')) {
                $query->where('zoneId', (int) $request->zoneId);
            }

            $rows = $query->orderBy('tradeName')->orderBy('id')->paginate($limit, ['*'], 'page', $page);

            $data = collect($rows->items())->map(fn (SmsDealer $dealer) => [
                'id' => $dealer->id,
                'type' => 'dealer',
                'name' => $dealer->displayLabel(),
                'phone' => $dealer->phone,
                'subtitle' => trim(implode(' - ', array_filter([
                    $dealer->dealerCode,
                    $dealer->contactPerson,
                    $dealer->districtName,
                ]))),
                'meta' => [
                    'group' => $dealer->dealerGroup,
                    'zone' => $dealer->zoneName,
                    'status' => $dealer->status,
                    'dealerCode' => $dealer->dealerCode,
                    'dealerType' => $dealer->dealerType,
                    'district' => $dealer->districtName,
                ],
            ])->values();
        } elseif ($type === 'vendor') {
            $query = SmsVendor::query()
                ->whereNotNull('phone')
                ->where('phone', '<>', '');

            $this->applySearch($query, $request->search, ['displayName', 'legalName', 'vendorCode', 'phone']);

            if ($request->filled('vendorCategory')) {
                $query->where('vendorCategory', $request->vendorCategory);
            }

            $rows = $query->orderBy('displayName')->orderBy('id')->paginate($limit, ['*'], 'page', $page);

            $data = collect($rows->items())->map(fn (SmsVendor $vendor) => [
                'id' => $vendor->id,
                'type' => 'vendor',
                'name' => $vendor->displayLabel(),
                'phone' => $vendor->phone,
                'subtitle' => trim(implode(' - ', array_filter([
                    $vendor->vendorCode,
                    $vendor->legalName,
                ]))),
                'meta' => [
                    'group' => $vendor->vendorCategory,
                    'zone' => $vendor->vendorType,
                    'status' => $vendor->status,
                    'vendorCode' => $vendor->vendorCode,
                ],
            ])->values();
        } else {
            $latestFacilityIds = EmployeeFacility::query()
                ->where('status', 'approved')
                ->selectRaw('MAX(id) as id')
                ->groupBy('employeeId');

            $query = Employee::query()
                ->whereIn('status', ['approved', 'Approved'])
                ->whereNotNull('phone_number')
                ->where('phone_number', '<>', '');

            $this->applySearch($query, $request->search, ['first_name', 'last_name', 'emp_id', 'phone_number']);

            if ($request->filled('sectorId') || $request->filled('departmentId')) {
                $facilityQuery = EmployeeFacility::query()
                    ->whereIn('id', $latestFacilityIds)
                    ->select('employeeId');

                if ($request->filled('sectorId')) {
                    $facilityQuery->where('sectorId', (int) $request->sectorId);
                }

                if ($request->filled('departmentId')) {
                    $facilityQuery->where('departmentId', (int) $request->departmentId);
                }

                $query->whereIn('id', $facilityQuery);
            }

            $rows = $query->orderBy('first_name')->orderBy('id')->paginate($limit, ['*'], 'page', $page);

            $facilities = EmployeeFacility::query()
                ->with(['designation:id,name', 'department:id,name', 'sector:id,name'])
                ->whereIn('id', $latestFacilityIds)
                ->whereIn('employeeId', collect($rows->items())->pluck('id')->all())
                ->get()
                ->keyBy('employeeId');

            $data = collect($rows->items())->map(function (Employee $employee) use ($facilities) {
                $facility = $facilities->get($employee->id);
                $name = trim(($employee->first_name ?? '').' '.($employee->last_name ?? ''));

                return [
                    'id' => $employee->id,
                    'type' => 'employee',
                    'name' => $name === '' ? 'Employee #'.$employee->id : $name,
                    'phone' => $employee->phone_number,
                    'subtitle' => trim(implode(' - ', array_filter([
                        $facility?->designation?->name,
                        $facility?->department?->name,
                        $facility?->sector?->name,
                    ]))),
                    'meta' => [
                        'group' => $facility?->department?->name,
                        'zone' => $facility?->sector?->name,
                        'status' => $employee->status,
                        'empId' => $employee->emp_id,
                        'designation' => $facility?->designation?->name,
                    ],
                ];
            })->values();
        }

        return response()->json([
            'message' => 'SMS recipients fetched successfully.',
            'data' => $data,
            'meta' => [
                'total' => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
            ],
        ], 200);
    }

    public function sync(Request $request)
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.create')) {
            return response()->json(['message' => 'You are not authorized to sync SMS master data.'], 403);
        }

        $validated = $request->validate([
            'type' => 'required|in:dealers,vendors,all',
            'dry_run' => 'nullable|boolean',
        ]);

        $dryRun = $request->boolean('dry_run');
        $data = [];

        if (in_array($validated['type'], ['dealers', 'all'], true)) {
            $data['dealers'] = $this->dealerSyncService->sync($dryRun);
        }

        if (in_array($validated['type'], ['vendors', 'all'], true)) {
            $data['vendors'] = $this->vendorSyncService->sync($dryRun);
        }

        $ok = collect($data)->every(fn ($result) => (bool) ($result['ok'] ?? false));

        return response()->json([
            'message' => $ok
                ? 'SMS master data sync completed.'
                : 'SMS master data sync skipped; existing data retained.',
            'data' => $data,
        ], 200);
    }

    public function retry($id)
    {
        $user = $this->currentUser();

        if (! $this->can($user, 'smsSend.create')) {
            return response()->json(['message' => 'You are not authorized to retry SMS.'], 403);
        }

        $row = SmsMessage::query()->with('sender:id,name')->find($id);

        if (! $row) {
            return response()->json(['message' => 'SMS log not found.'], 404);
        }

        if (! in_array($row->status, ['failed', 'skipped'], true)) {
            return response()->json([
                'message' => 'Only failed or skipped SMS rows can be retried.',
            ], 422);
        }

        $row = $this->sendService->retry($row);
        $row->load('sender:id,name');

        return response()->json([
            'message' => 'SMS retry processed.',
            'data' => new SmsMessageResource($row),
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

    private function filteredQuery(Request $request): Builder
    {
        $query = SmsMessage::query();

        if ($request->filled('type')) {
            $query->where('recipientType', $request->type);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('batchId')) {
            $query->where('batchId', $request->batchId);
        }

        $this->applySearch($query, $request->search, ['recipientName', 'recipientPhone']);

        if ($request->filled('fromDate')) {
            $query->whereDate('created_at', '>=', $request->fromDate);
        }

        if ($request->filled('toDate')) {
            $query->whereDate('created_at', '<=', $request->toDate);
        }

        return $query;
    }

    private function applySearch(Builder $query, $search, array $columns): void
    {
        $term = trim((string) $search);

        if ($term === '') {
            return;
        }

        $query->where(function (Builder $inner) use ($columns, $term) {
            foreach ($columns as $column) {
                $inner->orWhere($column, 'like', "%{$term}%");
            }
        });
    }

    private function gatewayConfigured(): bool
    {
        $gateway = Sms::query()->latest()->first();

        return $gateway !== null
            && filled($gateway->url)
            && filled($gateway->apiKey)
            && filled($gateway->senderId);
    }
}
