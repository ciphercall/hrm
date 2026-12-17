<?php

use App\Http\Controllers\ZKTeco\AdmsController;
use App\Http\Controllers\ZKTeco\UserRegistrationController;
use App\Http\Controllers\ZKTeco\DashboardController;
use App\Http\Controllers\Api\MobileAppDownloadController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    return view('welcome');
});

Route::get('/dashboard', function () {
    return view('dashboard');
})->middleware(['auth'])->name('dashboard');

// Stable download targets for the Android attendance app QR codes.
Route::get('/app/attendance/{abi}', [MobileAppDownloadController::class, 'redirect'])->name('app.attendance.download');

Route::prefix('zkteco')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('zkteco.dashboard');
    Route::get('/register-user', [UserRegistrationController::class, 'index'])->name('zkteco.register-user');
});

Route::prefix('iclock')->group(function () {
    Route::match(['GET', 'POST'], 'cdata', [AdmsController::class, 'cdata']);
    Route::match(['GET', 'POST'], 'registry', [AdmsController::class, 'registry']);
    Route::match(['GET', 'POST'], 'push', [AdmsController::class, 'push']);
    Route::match(['GET', 'POST'], 'ping', [AdmsController::class, 'ping']);
    Route::match(['GET', 'POST'], 'exchange', [AdmsController::class, 'exchange']);
    Route::match(['GET', 'POST'], 'getrequest', [AdmsController::class, 'getRequest']);
    Route::match(['GET', 'POST'], 'getreq', [AdmsController::class, 'getRequest']);
    Route::match(['GET', 'POST'], 'devicecmd', [AdmsController::class, 'deviceCmd']);
    Route::match(['GET', 'POST'], 'service/control', [AdmsController::class, 'serviceControl']);
    Route::match(['GET', 'POST'], 'querydata', [AdmsController::class, 'queryData']);
    Route::match(['GET', 'POST'], 'fdata', [AdmsController::class, 'fdata']);
    Route::match(['GET', 'POST'], '{any}', [AdmsController::class, 'fallback'])->where('any', '.*');
});

Route::get('/searchByempSectorIdShiftId',[\App\Http\Controllers\Api\EmployeeController::class,'searchByempSectorIdShiftId'])->name('searchByempSectorIdShiftId');
require __DIR__.'/auth.php';
