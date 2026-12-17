<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateHrSettingsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('hr_settings', function (Blueprint $table) {
            $table->id();
            $table->string('loanInt')->nullable();
            $table->string('pfInterest')->nullable();
            $table->string('totalHoliday')->nullable();
            $table->string('workerOverTimeRate')->nullable();
            $table->string('officerOverTimeRate')->nullable();
            $table->string('guestMealRate')->nullable();
            $table->string('workerMealRate')->nullable();
            $table->string('hOfficeEmpMealRate')->nullable();
            $table->string('pfProfit')->nullable();
            $table->date('goDate')->nullable();
            $table->string('messDepositAmount')->nullable();
            $table->string('probationPeriod')->nullable();
            $table->string('others')->nullable();
            $table->string('crBy')->nullable();
            $table->longText('note')->nullable();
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
        Schema::dropIfExists('hr_settings');
    }
}
