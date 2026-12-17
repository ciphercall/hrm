<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class DropAdvanceAmountFromEmployeeFacilitiesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('employee_facilities', function (Blueprint $table) {
            $table->dropColumn('advanceAmount');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('employee_facilities', function (Blueprint $table) {
            $table->decimal('advanceAmount', 15, 2)
                ->nullable()
                ->default(0)
                ->after('zoneId');
        });
    }
}
