<?php

use App\Pcns\Controller;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PCNS routes (mounted inside routes/api.php's jwt.verify api/v1 group)
|--------------------------------------------------------------------------
| Final URIs: /api/v1/pcns/*. Every inbox call reads the local
| pcns_notifications table as the authenticated JWT user; there is no proxy.
| Realtime is disabled (Laravel 8) — the frontend polls.
*/

Route::prefix('pcns')->group(function () {
    Route::get('context', [Controller::class, 'context']);
    Route::get('socket-token', [Controller::class, 'socket']);
    Route::post('socket-authorize', [Controller::class, 'authorizeSocket']);
    Route::get('inbox/{action?}', [Controller::class, 'inbox'])->where('action', 'unread-count|resolve');
    Route::patch('inbox/{action}', [Controller::class, 'inbox'])->where('action', '[0-9]+/read');
    Route::post('inbox/{action}', [Controller::class, 'inbox'])->where('action', 'read-all');
    Route::get('rules', [Controller::class, 'rules']);
    Route::post('rules', [Controller::class, 'save']);
    Route::patch('rules/{id}', [Controller::class, 'save'])->whereNumber('id');
    Route::post('rules/{id}/preview', [Controller::class, 'preview'])->whereNumber('id');
});
