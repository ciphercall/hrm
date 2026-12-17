<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMultipleColumnToLeaveTypesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        if (!Schema::hasTable('leave_types')) {
            return;
        }

        Schema::table('leave_types', function (Blueprint $table) {
            if (!Schema::hasColumn('leave_types', 'companyId')) {
                $table->bigInteger('companyId')->after('days')->nullable()->index();
            }

            if (!Schema::hasColumn('leave_types', 'code')) {
                $table->string('code', 30)->nullable()->after('companyId');
            }

            if (!Schema::hasColumn('leave_types', 'resetYearly')) {
                $table->boolean('resetYearly')->default(true)->after('code');
            }

            if (!Schema::hasColumn('leave_types', 'allowNegative')) {
                $table->boolean('allowNegative')->default(false)->after('resetYearly');
            }

            if (!Schema::hasColumn('leave_types', 'crBy')) {
                $table->bigInteger('crBy')->after('description')->nullable();
            }

            if (!Schema::hasColumn('leave_types', 'appBy')) {
                $table->bigInteger('appBy')->after('crBy')->nullable();
            }

        });

    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        if (!Schema::hasTable('leave_types')) {
            return;
        }

        Schema::table('leave_types', function (Blueprint $table) {
            $columns = array_values(array_filter([
                Schema::hasColumn('leave_types', 'companyId') ? 'companyId' : null,
                Schema::hasColumn('leave_types', 'code') ? 'code' : null,
                Schema::hasColumn('leave_types', 'resetYearly') ? 'resetYearly' : null,
                Schema::hasColumn('leave_types', 'allowNegative') ? 'allowNegative' : null,
                Schema::hasColumn('leave_types', 'crBy') ? 'crBy' : null,
                Schema::hasColumn('leave_types', 'appBy') ? 'appBy' : null,
            ]));

            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
}