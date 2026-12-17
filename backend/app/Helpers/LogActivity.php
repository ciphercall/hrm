<?php

namespace App\Helpers;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Request;
use App\Models\LogActivity as LogActivityModel;


class LogActivity
{


    public static function addToLog($subject, $userId = null)
    {
        try {
            if ($userId === null && auth()->check()) {
                $userId = auth()->user()->id;
            }

            $log = [];
            $log['subject'] = $subject;
            $log['url'] = Request::fullUrl();
            $log['method'] = Request::method();
            $log['ip'] = Request::ip();
            $log['agent'] = Request::header('user-agent');
            $log['user_id'] = is_numeric($userId) ? (int) $userId : null;
            LogActivityModel::create($log);
        } catch (\Throwable $e) {
            // Audit logging must never break the request it is recording.
            Log::warning('Activity log write failed.', [
                'subject' => $subject,
                'error' => $e->getMessage(),
            ]);
        }
    }


    public static function logActivityLists()
    {
        return LogActivityModel::latest()->get();
    }


}
