<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateEmployeeTransfersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('employee_transfers', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('companyId')->nullable();
            $table->bigInteger('employeeId')->nullable();
            $table->bigInteger('departmentId')->nullable();
            $table->bigInteger('designationId')->nullable();
            $table->bigInteger('sectorId')->nullable();
            $table->bigInteger('shiftId')->nullable();
            $table->date('transferDate')->nullable();
            $table->json('facilityDetails')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
            $table->longText('description')->nullable();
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
        Schema::dropIfExists('employee_transfers');
    }
}
