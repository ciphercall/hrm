<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateBazarDetailsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('bazar_details', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('sectorId')->nullable();
            $table->string('discount')->nullable();
            $table->date('bDate')->nullable();
            $table->string('othersAmount')->nullable();
            $table->string('totalAmount')->nullable();
            $table->json('bazarDetails')->nullable();
            $table->longText('note')->nullable();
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
        Schema::dropIfExists('bazar_details');
    }
}
