<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Services\Mobile\MobileSalesScopeService;
use App\Services\Sales\SalesApiClient;
use App\Services\Sales\SalesApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * The attendance app's only route to sales data.
 *
 * Re-routing through HRM is what makes HRM roles and permissions govern these
 * screens: the phone holds an HRM token only, and every request here is gated
 * by a permission route guard plus a scope derived from the caller's HR record.
 * HRM then forwards the scope to the sales application, which enforces it in
 * SQL.
 *
 * What each mode may ask for:
 *
 *  - sales_person   — only his own employee id. Anything else in the request is
 *                     overwritten, so a hand-edited request cannot widen it.
 *  - depot_in_charge — only his depots, optionally narrowed to one sales person
 *                     (that person's other-depot sales stay hidden, because the
 *                     depot filter and the person filter are ANDed).
 *  - admin          — no scope at all.
 *  - none           — 403.
 */
class MobileSalesProxyController extends Controller
{
    public function __construct(
        private readonly MobileSalesScopeService $scopeService,
        private readonly SalesApiClient $sales,
    ) {
    }

    public function persons(Request $request): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        return $this->forward('/api/integration/feed-orders/persons', $context['query']);
    }

    /**
     * A sales person's own report. `employeeId` in the URL is ignored unless
     * the caller is a depot in-charge or an admin selecting a person.
     */
    public function personSales(Request $request, int $employeeId): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        $scope = $context['scope'];

        if ($scope['mode'] === MobileSalesScopeService::MODE_SALES_PERSON
            && (int) $scope['employeeId'] !== $employeeId) {
            return $this->forbidden('You can only view your own sales.');
        }

        if ($scope['mode'] === MobileSalesScopeService::MODE_DEPOT_IN_CHARGE) {
            $allowed = $this->sales->get('/api/integration/feed-orders/persons', $context['query']);

            if (! $allowed->ok) {
                return $this->upstreamFailure($allowed);
            }

            $ids = array_map(
                fn (array $person) => (int) ($person['employeeId'] ?? 0),
                $allowed->data()
            );

            if (! in_array($employeeId, $ids, true)) {
                return $this->forbidden('That sales person has no sales in your depots.');
            }
        }

        $validator = Validator::make($request->query(), [
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:from_date'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors()->toArray(),
            ], 422);
        }

        $query = $validator->validated() + $context['query'];

        return $this->forward(
            '/api/integration/feed-orders/person/'.$employeeId.'/sales',
            $query,
            envelop: false
        );
    }

    public function sectors(Request $request): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        return $this->forward('/api/integration/feed-order-sectors', $context['query']);
    }

    public function categories(Request $request): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        return $this->forward('/api/integration/feed-order-categories', $context['query']);
    }

    public function orders(Request $request): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        $validator = Validator::make($request->query(), [
            'category' => ['nullable', 'string', 'max:150'],
            'categoryId' => ['nullable', 'integer'],
            'subCategoryId' => ['nullable', 'integer'],
            'childCategoryId' => ['nullable', 'integer'],
            'startDate' => ['nullable', 'date'],
            'endDate' => ['nullable', 'date'],
            'page' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'salesPerson' => ['nullable', 'integer', 'min:1'],
            'sectorName' => ['nullable', 'string', 'max:150'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors()->toArray(),
            ], 422);
        }

        $filters = $validator->validated();
        $scope = $context['scope'];

        // The depot picker narrows *within* what the caller may already see. A
        // name outside that set is refused rather than silently widened, so a
        // hand-edited request cannot reach another depot.
        if (! empty($filters['sectorName'])) {
            $requested = mb_strtolower(trim((string) $filters['sectorName']));

            if ($scope['mode'] === MobileSalesScopeService::MODE_DEPOT_IN_CHARGE) {
                $allowed = array_map(fn (string $name) => mb_strtolower($name), $scope['depotNames']);

                if (! in_array($requested, $allowed, true)) {
                    return $this->forbidden('That depot is not assigned to you.');
                }
            }

            $filters['sectorNames'] = [(string) $filters['sectorName']];
        }

        unset($filters['sectorName']);

        $query = array_merge($filters, $context['query']);

        // A sales person's own scope carries a sector filter only when the app
        // asked for one; otherwise every depot is in play.
        if ($scope['mode'] === MobileSalesScopeService::MODE_SALES_PERSON
            && ! isset($filters['sectorNames'])) {
            unset($query['sectorNames'], $query['sectorCodes']);
        }

        return $this->forward('/api/integration/feed-orders/pos', $query);
    }

    public function orderShow(Request $request, int $id): JsonResponse
    {
        $context = $this->context($request);

        if ($context instanceof JsonResponse) {
            return $context;
        }

        return $this->forward('/api/integration/feed-orders/pos/'.$id, $context['query']);
    }

    /**
     * Build the scope query for this caller, or the denial to return.
     *
     * @return array{scope: array<string, mixed>, query: array<string, mixed>}|JsonResponse
     */
    private function context(Request $request)
    {
        $scope = $this->scopeService->forUser($request->user());

        if ($scope['mode'] === MobileSalesScopeService::MODE_NONE) {
            return $this->forbidden('You do not have a sales scope.');
        }

        $query = [];

        switch ($scope['mode']) {
            case MobileSalesScopeService::MODE_ADMIN:
                $query['allDepots'] = 1;
                break;

            case MobileSalesScopeService::MODE_DEPOT_IN_CHARGE:
                // A depot in-charge with no depot must see nothing, not
                // everything. Sending an empty scope would make the sales side
                // treat it as "all depots", so it is refused here.
                if ($scope['depotCodes'] === [] && $scope['depotNames'] === []) {
                    return $this->forbidden('No depot is assigned to your account.');
                }

                $query['sectorCodes'] = $scope['depotCodes'];
                $query['sectorNames'] = $scope['depotNames'];
                break;

            case MobileSalesScopeService::MODE_SALES_PERSON:
                $query['employeeId'] = $scope['employeeId'];
                break;
        }

        return ['scope' => $scope, 'query' => $query];
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function forward(string $path, array $query, bool $envelop = true): JsonResponse
    {
        $response = $this->sales->get($path, $query);

        if (! $response->ok) {
            return $this->upstreamFailure($response);
        }

        if (! $envelop) {
            return response()->json($response->body);
        }

        return response()->json([
            'success' => true,
            'message' => $response->body['message'] ?? 'OK',
            'data' => $response->data(),
            'meta' => $response->meta(),
        ]);
    }

    private function upstreamFailure(SalesApiResponse $response): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $response->message ?? 'The sales service could not answer.',
        ], $response->status ?? 502);
    }

    private function forbidden(string $message): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
        ], 403);
    }
}
