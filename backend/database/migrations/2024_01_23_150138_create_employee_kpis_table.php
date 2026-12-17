<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateEmployeeKpisTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('employee_kpis', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->string('kpiPerson')->nullable();
            $table->date('selectMonth')->nullable();
            $table->json('workExperienceOfficer')->nullable();
            $table->json('workExperienceWorker')->nullable();
            $table->string('totalEmpXp')->nullable();
            $table->string('totalWorkerXp')->nullable();
            $table->string('note')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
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
        Schema::dropIfExists('employee_kpis');

   }
}
