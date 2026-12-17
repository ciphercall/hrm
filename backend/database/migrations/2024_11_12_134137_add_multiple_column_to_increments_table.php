<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMultipleColumnToIncrementsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('increments', function (Blueprint $table) {
            // $table->string('serviceBill')->nullable()->after('currSalary');
            // $table->date('jDate')->nullable()->after('serviceBill');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('increments', function (Blueprint $table) {
            // $table->dropColumn('serviceBill');
            // $table->dropColumn('jDate');
      });
    }
}