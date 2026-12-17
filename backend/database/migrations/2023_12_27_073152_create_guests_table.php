<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateGuestsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('guests', function (Blueprint $table) {
            $table->id();
            $table->string('guestId')->nullable();
            $table->string('guestName')->nullable();
            $table->string('guestPhoneNumber')->nullable();
            $table->string('guestType')->nullable();
            $table->string('guestMeal')->nullable();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->string('comeFrom')->nullable();
            $table->date('comeDate')->nullable();
            $table->date('goDate')->nullable();
            $table->longText('guestDetails')->nullable();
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
        Schema::dropIfExists('guests');
    }
}
