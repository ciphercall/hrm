<?php

namespace App\Exceptions;

use App\Support\ApiError;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Throwable;

/**
 * HRM previously had no render() at all, so every unhandled exception returned
 * Laravel's default body (or an HTML page when Accept was lost). All API errors
 * now use one envelope: { success:false, code, message, errors?, request_id }.
 */
class Handler extends ExceptionHandler
{
    /**
     * A list of the exception types that are not reported.
     *
     * @var array<int, class-string<Throwable>>
     */
    protected $dontReport = [
        //
    ];

    /**
     * A list of the inputs that are never flashed for validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     *
     * @return void
     */
    public function register()
    {
        $this->reportable(function (Throwable $e) {
            //
        });

        $this->renderable(function (Throwable $exception, $request) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return ApiError::handle($exception, $request);
            }

            return null;
        });
    }

    /**
     * Kept for direct callers.
     */
    public function handleApiException(Throwable $exception)
    {
        return ApiError::handle($exception, request())
            ?? ApiError::from($exception);
    }
}
