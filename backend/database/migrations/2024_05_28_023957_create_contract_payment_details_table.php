<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateContractPaymentDetailsTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('contract_payment_details', function (Blueprint $table) {
      $table->id();
      $table->string('conWorkerId')->nullable();
      $table->bigInteger('ledgerId');
      $table->string('workingDays')->nullable();
      $table->double('amount')->nullable();
      $table->double('mealAmount')->nullable();
      $table->double('othersPayable')->nullable();
      $table->double('othersReceivable')->nullable();
      $table->string('netPayable')->nullable();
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
    Schema::dropIfExists('contract_payment_details');
  }
}
