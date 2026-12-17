<?php

namespace App\Console\Commands;

use App\Models\ZktecoRawLog;
use App\Services\ZKTeco\ZktecoAnalyticsIngestionService;
use Illuminate\Console\Command;

class ZktecoBackfillAnalytics extends Command
{
    protected $signature = 'zkteco:backfill-analytics {--chunk=500 : Number of raw logs to process per batch}';

    protected $description = 'Backfill parsed ZKTeco dashboard analytics tables from stored raw logs';

    public function handle(ZktecoAnalyticsIngestionService $ingestionService): int
    {
        $chunk = max(50, (int) $this->option('chunk'));
        $processedLogs = 0;
        $ingestedAccessEvents = 0;
        $ingestedStatuses = 0;

        ZktecoRawLog::query()
            ->where(function ($query) {
                $query
                    ->where(function ($inner) {
                        $inner
                            ->where('endpoint', '/iclock/cdata')
                            ->where('method', 'POST')
                            ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.table')) in ('rtlog', 'rtstate')");
                    })
                    ->orWhere(function ($inner) {
                        $inner
                            ->where('endpoint', '/iclock/querydata')
                            ->where('method', 'POST');
                    });
            })
            ->orderBy('id')
            ->chunkById($chunk, function ($logs) use ($ingestionService, &$processedLogs, &$ingestedAccessEvents, &$ingestedStatuses) {
                foreach ($logs as $log) {
                    $processedLogs++;
                    $queryParams = is_array($log->query_params) ? $log->query_params : [];
                    $table = strtolower((string) ($queryParams['table'] ?? ''));

                    if ($log->endpoint === '/iclock/cdata' && $table === 'rtlog') {
                        $ingestedAccessEvents += $ingestionService->ingestRtlog($log);
                        continue;
                    }

                    if ($log->endpoint === '/iclock/cdata' && $table === 'rtstate') {
                        $ingestedStatuses += $ingestionService->ingestRtstate($log);
                        continue;
                    }

                    if ($log->endpoint === '/iclock/querydata') {
                        $ingestedAccessEvents += $ingestionService->ingestTransactionQuery($log);
                    }
                }

                $this->output->write('.');
            });

        $this->newLine(2);
        $this->info("Processed {$processedLogs} raw logs");
        $this->info("Upserted {$ingestedAccessEvents} access-event rows");
        $this->info("Upserted {$ingestedStatuses} device-status rows");

        return self::SUCCESS;
    }
}