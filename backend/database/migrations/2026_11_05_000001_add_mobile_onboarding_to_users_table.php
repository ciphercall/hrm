<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'mobileAppAccess')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('mobileAppAccess')->default(true)->after('status');
            });
        }

        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'initialPasswordEnc')) {
            Schema::table('users', function (Blueprint $table) {
                $table->text('initialPasswordEnc')->nullable();
                $table->timestamp('initialPasswordSetAt')->nullable();
            });
        }

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'mobileAppAccess')) {
            DB::table('users')->whereNull('mobileAppAccess')->update(['mobileAppAccess' => true]);
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'mobileAppAccess')) {
                $table->dropColumn('mobileAppAccess');
            }
            if (Schema::hasColumn('users', 'initialPasswordEnc')) {
                $table->dropColumn(['initialPasswordEnc', 'initialPasswordSetAt']);
            }
        });
    }
};
