<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateContractWorkerMealAttendancesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('contract_worker_meal_attendances', function (Blueprint $table) {
            $table->id();
            $table->string('sectorId')->nullable();
            $table->bigInteger('totalMeals')->nullable();
            $table->bigInteger('totalPresent')->nullable();
            $table->date('cwDate')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
            $table->string('paymentStatus')->nullable();
            $table->string('status')->nullable();
            $table->softDeletes();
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
        Schema::dropIfExists('contract_worker_meal_attendances');
    }
}