<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewLeavePoliciesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_leave_policies', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('newLeaveTypeId')->nullable()->index();
            $table->enum('scopeType', ['global','sector','department','designation','employee']);
            $table->bigInteger('sectorId')->nullable()->index();
            $table->bigInteger('designationId')->nullable()->index();
            $table->bigInteger('departmentId')->nullable();
            $table->bigInteger('companyId')->nullable();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->enum('accrualMethod', ['monthly','yearly_fixed','manual_event']); // monthly/annual/compoff
            $table->decimal('monthlyDays', 6, 2)->nullable(); // 4/3
            $table->decimal('yearlyDays', 6, 2)->nullable();  // HO 7
            $table->unsignedSmallInteger('probationMonths')->default(0); // HO=6
            $table->boolean('prorataOnJoin')->default(true); // monthly join prorata
            $table->boolean('yearlyProrataAfterProbation')->default(false); // HO join mid-year prorata
            $table->decimal('compoffDaysPerHolidayWork', 6, 2)->nullable();
            $table->unsignedSmallInteger('compoffExpiryDays')->nullable(); // optional e.g 365
            $table->boolean('active')->default(true);
            $table->date('effectiveFrom')->nullable()->index();
            $table->date('effectiveTo')->nullable()->index();
            $table->decimal('monthlyForOfficer', 10, 2)->nullable();
            $table->decimal('monthlyForWorker', 10, 2)->nullable();
            $table->decimal('monthlyForSupervisor', 10, 2)->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->string('status', 32)->default('pending')->index();
            $table->softDeletes();
            $table->timestamps();
            $table->unique(
                ['newLeaveTypeId','scopeType','sectorId','designationId','departmentId','employeeId','effectiveFrom'],
                'uniq_leave_policy_scope'
              );
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('new_leave_policies');
    }
}
