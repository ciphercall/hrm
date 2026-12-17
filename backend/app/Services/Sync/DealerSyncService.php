<?php

namespace App\Services\Sync;

use App\Models\SmsDealer;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class DealerSyncService
{
    private const PAGE_LIMIT = 500;

    private const MAX_PAGES = 50;

    public function sync(bool $dryRun = false): array
    {
        $baseUrl = rtrim((string) config('cross_project_sync.sales.base_url'), '/');
        $token = config('cross_project_sync.sales.token');
        $timeout = (int) config('cross_project_sync.sales.timeout');

        $created = 0;
        $updated = 0;
        $skipped = 0;
        $pages = 0;
        $sourceIds = [];

        for ($page = 1; $page <= self::MAX_PAGES; $page++) {
            try {
                $request = Http::timeout($timeout)->acceptJson();

                if (filled($token)) {
                    $request = $request->withToken($token);
                }

                $response = $request->get($baseUrl.'/api/public/dealers', [
                    'limit' => self::PAGE_LIMIT,
                    'page' => $page,
                    'status' => 'active',
                ]);
            } catch (\Throwable $e) {
                return $this->failure($e->getMessage(), $pages, $dryRun);
            }

            if (! $response->successful()) {
                return $this->failure('HTTP '.$response->status(), $pages, $dryRun);
            }

            $payload = $response->json();
            $data = is_array($payload) && is_array($payload['data'] ?? null) ? $payload['data'] : [];

            if ($data === []) {
                break;
            }

            $pages++;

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

                $dealer = SmsDealer::withTrashed()->firstOrNew(['sourceId' => $sourceId]);
                $wasTrashed = $dealer->exists && $dealer->trashed();
                $isNew = ! $dealer->exists;

                $dealer->fill([
                    'dealerCode' => $this->value($row, 'dealerCode'),
                    'tradeName' => $this->value($row, 'tradeName'),
                    'tradeNameBn' => $this->value($row, 'tradeNameBn'),
                    'contactPerson' => $this->value($row, 'contactPerson'),
                    'phone' => $this->value($row, 'phone'),
                    'alterPhone' => $this->value($row, 'alterPhone'),
                    'email' => $this->value($row, 'email'),
                    'address' => $this->value($row, 'address'),
                    'dealerGroup' => $this->value($row, 'dealerGroup'),
                    'dealerType' => $this->value($row, 'dealerType'),
                    'zoneId' => $this->intValue($row, 'zoneId'),
                    'zoneName' => $this->value($row, 'zoneName'),
                    'districtId' => $this->intValue($row, 'districtId'),
                    'districtName' => $this->value($row, 'districtName'),
                    'status' => (string) ($this->value($row, 'status') ?: 'active'),
                ]);

                $dealer->syncedAt = now();

                if ($isNew) {
                    $created++;
                } elseif ($wasTrashed || $this->hasChanged($dealer)) {
                    $updated++;
                }

                if ($dryRun) {
                    continue;
                }

                if ($wasTrashed) {
                    $dealer->restore();
                } elseif ($dealer->isDirty()) {
                    $dealer->save();
                }
            }

            $lastPage = (int) ($payload['last_page'] ?? 0);

            if ($lastPage > 0 && $page >= $lastPage) {
                break;
            }
        }

        $deleted = $this->pruneMissing($sourceIds, $pages, $dryRun);

        return [
            'created' => $created,
            'updated' => $updated,
            'deleted' => $deleted,
            'skipped' => $skipped,
            'total' => SmsDealer::query()->count(),
            'pages' => $pages,
            'ok' => true,
            'message' => $dryRun
                ? 'Dry run: dealer sync simulated; nothing was changed.'
                : 'Dealer sync completed from the Sales API.',
            'dry_run' => $dryRun,
        ];
    }

    private function pruneMissing(array $sourceIds, int $pages, bool $dryRun): int
    {
        if ($pages === 0 || $sourceIds === []) {
            return 0;
        }

        $query = SmsDealer::query()->whereNotIn('sourceId', array_keys($sourceIds));

        if ($dryRun) {
            return $query->count();
        }

        return (int) $query->delete();
    }

    private function failure(string $reason, int $pages, bool $dryRun): array
    {
        Log::warning('Dealer sync skipped; existing data retained.', [
            'reason' => $reason,
            'pages' => $pages,
        ]);

        return [
            'created' => 0,
            'updated' => 0,
            'deleted' => 0,
            'skipped' => 0,
            'total' => SmsDealer::query()->count(),
            'pages' => $pages,
            'ok' => false,
            'message' => 'Dealer sync skipped; existing data retained.',
            'dry_run' => $dryRun,
        ];
    }

    private function hasChanged(SmsDealer $dealer): bool
    {
        return collect(array_keys($dealer->getDirty()))
            ->reject(fn ($field) => $field === 'syncedAt')
            ->isNotEmpty();
    }

    private function value(array $row, string $key)
    {
        if (array_key_exists($key, $row)) {
            return $row[$key];
        }

        return $row[Str::snake($key)] ?? null;
    }

    private function intValue(array $row, string $key): ?int
    {
        $value = $this->value($row, $key);

        return is_numeric($value) ? (int) $value : null;
    }
}
