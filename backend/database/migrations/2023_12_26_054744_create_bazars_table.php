<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateBazarsTable extends Migration
{
  /**
   * Run the migrations.
   *
   * @return void
   */
  public function up()
  {
    Schema::create('bazars', function (Blueprint $table) {
      $table->id();
      $table->string('bId')->nullable();
      $table->string('sectorId')->nullable();
      $table->date('bDate')->nullable();
      $table->string('totalAmount')->nullable();
      $table->string('sumTotalAmount')->nullable();
      $table->string('discount')->nullable();
      $table->string('othersAmount')->nullable();
      $table->json('bazarDetails')->nullable();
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
    Schema::dropIfExists('bazars');
  }
}
