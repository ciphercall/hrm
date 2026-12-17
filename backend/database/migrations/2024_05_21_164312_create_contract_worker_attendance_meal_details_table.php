<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateContractWorkerAttendanceMealDetailsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('contract_worker_attendance_meal_details', function (Blueprint $table) {
            $table->id();
            $table->string('conWorkerId')->nullable();
            $table->string('mealAttendanceId')->nullable();
            $table->bigInteger('breakfast')->nullable();
            $table->bigInteger('lunch')->nullable();
            $table->bigInteger('dinner')->nullable();
            $table->string('workerType')->nullable();
            $table->string('workAttendance')->nullable();
            $table->date('cwDate')->nullable();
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
        Schema::dropIfExists('contract_worker_attendance_meal_details');
    }
}
