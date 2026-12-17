<?php

namespace App\Providers;

use App\Models\Sms;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     *
     * @return void
     */
    public function register()
    {
        //
    }

    public function boot()
    {
        Schema::defaultStringLength(191);

        $serviceToken = (string) config('integration.service_token');
        $needsServiceUser = $serviceToken !== '';
        if (! app()->environment('testing')
            && $needsServiceUser
            && ! config('integration.service_user_id')) {
            throw new \RuntimeException('INTEGRATION_SERVICE_USER_ID must be set when INTEGRATION_SERVICE_TOKEN is configured.');
        }

        if (app()->environment('testing')) {
            view()->share('sms', null);

            return;
        }

        try {
            if (Schema::hasTable('sms')) {
                $sms = Sms::latest()->first();
                view()->share('sms', $sms);
            } else {
                view()->share('sms', null);
            }
        } catch (\Throwable $e) {
            view()->share('sms', null);
        }
    }
}
