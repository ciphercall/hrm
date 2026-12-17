<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateEmployeeFacilitiesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('employee_facilities', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->string('employeeType')->nullable();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->bigInteger('companyId')->nullable();
            $table->bigInteger('designationId')->nullable()->index();
            $table->bigInteger('departmentId')->nullable();
            $table->bigInteger('shiftId')->nullable();
            $table->date('fDate')->nullable();
            $table->date('jDate')->nullable();
            $table->string('mobileBill')->nullable();
            $table->string('probationPeriod')->nullable();
            $table->string('sGross')->nullable();
            $table->string('basics')->nullable();
            $table->string('houses')->nullable();
            $table->string('medicals')->nullable();
            $table->string('foods')->nullable();
            $table->string('pf')->nullable();
            $table->string('tLeave')->nullable();
            $table->string('mess')->nullable();
            $table->string('quarter')->nullable();
            $table->string('serviceBill')->nullable();
            $table->string('loanF')->nullable();
            $table->string('tax')->nullable();
            $table->string('others')->nullable();
            $table->string('othersPayable')->nullable();
            $table->string('paymentMethod')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
            $table->longText('note')->nullable();
            $table->string('status')->nullable();
            $table->integer('isFromFarm')->nullable();
            $table->integer('eligibleLeaves')->nullable();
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
        Schema::dropIfExists('employee_facilities');
    }
}