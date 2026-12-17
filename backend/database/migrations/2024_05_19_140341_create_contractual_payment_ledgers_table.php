<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateContractualPaymentLedgersTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('contractual_payment_ledgers', function (Blueprint $table) {
      $table->id();
      $table->date('billingDate')->nullable();
      $table->date('workStartDate')->nullable();
      $table->date('workEndDate')->nullable();
      $table->double('totalPayment')->nullable();
      $table->double('totalMealCost')->nullable();
      $table->double('totalOthersPayable')->nullable();
      $table->double('totalOthersReceivable')->nullable();
      $table->double('totalNetPayable')->nullable();
      $table->string('workerType')->default(''); 
      $table->string('status')->nullable()->default('pending');
      $table->string('crBy')->nullable();
      $table->string('appBy')->nullable();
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
    Schema::dropIfExists('contractual_payment_ledgers');
  }
}
