<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateProvidentFundsTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('provident_funds', function (Blueprint $table) {
      $table->id();
      $table->integer('employeeId');
      $table->double('openingBalance')->default(0); 
      $table->double('openingBalanceLedger')->default(0); // updated on each closing 
      $table->double('openingBalanceInterest')->default(0);
      $table->string('status')->default('pending');
      $table->string('month');
      $table->string('payrollId')->nullable();
      $table->integer('crBy');
      $table->integer('appBy')->nullable();
      $table->date('addDate');
      $table->date('wdrDate')->nullable();
      $table->double('monthlyPfAmount');
      $table->double('monthlyPfInterest');
      $table->double('pfAmountTotal'); // monthly pfAmount cumulative sum 
      $table->double('pfInterestTotal'); // monthly interest cumulative sum 
      $table->double('closingBalance')->nullable(); // updated on each closing 
      $table->double('closingBalanceProfit')->nullable();
      $table->double('closingBalanceWithProfit')->nullable();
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
    Schema::dropIfExists('provident_funds');
  }
}
