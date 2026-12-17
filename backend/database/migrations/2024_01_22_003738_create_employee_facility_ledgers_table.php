<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateEmployeeFacilityLedgersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('employee_facility_ledgers', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            // $table->string('employeeId')->nullable();
            $table->string('transferId')->nullable();
            $table->date('transferDate')->nullable();
            $table->string('incrementId')->nullable();
            $table->date('incrementDate')->nullable();
            $table->json('facilityDetails')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
            $table->string('status')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('employee_facility_ledgers');
    }
}