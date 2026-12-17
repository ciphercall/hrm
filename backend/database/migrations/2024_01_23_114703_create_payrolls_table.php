<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreatePayrollsTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('payrolls', function (Blueprint $table) {
      $table->id();
      $table->integer('employeeId');
      $table->integer('sectorId');
      $table->string('month');
      $table->float('houses')->default(0);
      $table->float('basics')->default(0);
      $table->float('medicals')->default(0);
      $table->float('foods')->default(0);
      $table->float('sGross')->default(0);
      $table->integer('absentDays')->default(0);
      $table->integer('holidays')->default(0);
      $table->integer('leaves')->default(0);
      $table->integer('presentDays')->default(0);
      $table->float('absenceDeduction')->default(0);
      $table->float('providentFund')->default(0);
      $table->float('serviceBill')->default(0);
      $table->float('loan')->default(0);
      $table->float('tax')->default(0);
      $table->float('punishment')->default(0);
      $table->float('mess')->default(0);
      $table->float('messDeposit')->default(0);
      $table->float('others')->default(0);
      $table->float('othersPayable')->default(0);
      $table->float('netSalary')->default(0);
      $table->float('netPay')->default(0);
      $table->float('netReceivable')->default(0);
      $table->float('adjustment')->default(0);
      $table->string('status')->default('pending');
      $table->integer('crBy')->nullable();
      $table->integer('appBy')->nullable();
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
    Schema::dropIfExists('payrolls');
  }
}