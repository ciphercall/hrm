<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateBazarDepositsTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('bazar_deposits', function (Blueprint $table) {
      $table->id();
      $table->string('bazarDepositId')->nullable();
      $table->bigInteger('departmentId')->nullable()->index();
      $table->bigInteger('sectorId')->nullable()->index();
      $table->string('depType')->nullable();
      $table->integer('dAmount')->nullable();
      $table->integer('totalDAmount')->nullable();
      $table->date('depDate')->nullable();
      $table->string('crBy')->nullable();
      $table->string('appBy')->nullable();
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
    Schema::dropIfExists('bazar_deposits');
  }
}
