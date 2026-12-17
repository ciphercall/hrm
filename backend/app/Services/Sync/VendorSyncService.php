<?php

namespace App\Services\Sync;

use App\Models\SmsVendor;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class VendorSyncService
{
    private const ROW_LIMIT = 5000;

    public function sync(bool $dryRun = false): array
    {
        $baseUrl = rtrim((string) config('cross_project_sync.scm.base_url'), '/');
        $token = config('cross_project_sync.scm.token');
        $timeout = (int) config('cross_project_sync.scm.timeout');

        $created = 0;
        $updated = 0;
        $skipped = 0;
        $sourceIds = [];

        try {
            $request = Http::timeout($timeout)->acceptJson();

            if (filled($token)) {
                $request = $request->withToken($token);
            }

            $response = $request->get($baseUrl.'/api/v2/public/vendors', [
                'limit' => self::ROW_LIMIT,
            ]);
        } catch (\Throwable $e) {
            return $this->failure($e->getMessage(), $dryRun);
        }

        if (! $response->successful()) {
            return $this->failure('HTTP '.$response->status(), $dryRun);
        }

        $payload = $response->json();
        $data = is_array($payload) && is_array($payload['data'] ?? null) ? $payload['data'] : [];

        foreach ($data as $row) {
            if (! is_array($row)) {
                $skipped++;

                continue;
            }

            $sourceId = (int) ($row['id'] ?? 0);

            if ($sourceId < 1) {
                $skipped++;

                continue;
            }

            $sourceIds[$sourceId] = true;

            $vendor = SmsVendor::withTrashed()->firstOrNew(['sourceId' => $sourceId]);
            $wasTrashed = $vendor->exists && $vendor->trashed();
            $isNew = ! $vendor->exists;

            $vendor->fill([
                'vendorCode' => $this->value($row, 'vendor_code'),
                'companyId' => $this->intValue($row, 'company_id'),
                'legalName' => $this->value($row, 'legal_name'),
                'displayName' => $this->value($row, 'display_name'),
                'phone' => $this->value($row, 'phone'),
                'email' => $this->value($row, 'email'),
                'vendorCategory' => $this->value($row, 'vendor_category'),
                'vendorType' => $this->value($row, 'vendor_type'),
                'status' => (string) ($this->value($row, 'status') ?: 'active'),
            ]);

            $vendor->syncedAt = now();

            if ($isNew) {
                $created++;
            } elseif ($wasTrashed || $this->hasChanged($vendor)) {
                $updated++;
            }

            if ($dryRun) {
                continue;
            }

            if ($wasTrashed) {
                $vendor->restore();
            } elseif ($vendor->isDirty()) {
                $vendor->save();
            }
        }

        $deleted = $this->pruneMissing($sourceIds, $dryRun);

        return [
            'created' => $created,
            'updated' => $updated,
            'deleted' => $deleted,
            'skipped' => $skipped,
            'total' => SmsVendor::query()->count(),
            'pages' => $data === [] ? 0 : 1,
            'ok' => true,
            'message' => $dryRun
                ? 'Dry run: vendor sync simulated; nothing was changed.'
                : 'Vendor sync completed from the SCM API.',
            'dry_run' => $dryRun,
        ];
    }

    private function pruneMissing(array $sourceIds, bool $dryRun): int
    {
        if ($sourceIds === []) {
            return 0;
        }

        $query = SmsVendor::query()->whereNotIn('sourceId', array_keys($sourceIds));

        if ($dryRun) {
            return $query->count();
        }

        return (int) $query->delete();
    }

    private function failure(string $reason, bool $dryRun): array
    {
        Log::warning('Vendor sync skipped; existing data retained.', [
            'reason' => $reason,
        ]);

        return [
            'created' => 0,
            'updated' => 0,
            'deleted' => 0,
            'skipped' => 0,
            'total' => SmsVendor::query()->count(),
            'pages' => 0,
            'ok' => false,
            'message' => 'Vendor sync skipped; existing data retained.',
            'dry_run' => $dryRun,
        ];
    }

    private function hasChanged(SmsVendor $vendor): bool
    {
        return collect(array_keys($vendor->getDirty()))
            ->reject(fn ($field) => $field === 'syncedAt')
            ->isNotEmpty();
    }

    private function value(array $row, string $key)
    {
        return $row[$key] ?? null;
    }

    private function intValue(array $row, string $key): ?int
    {
        $value = $this->value($row, $key);

        return is_numeric($value) ? (int) $value : null;
    }
}
