<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateMealsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()


    {
        Schema::create('meals', function (Blueprint $table) {
            $table->id();
            $table->string('mealId')->nullable();
            $table->bigInteger('sectorId')->nullable();
            $table->date('mDate')->nullable();
            $table->string('bTotal')->nullable();
            $table->string('lTotal')->nullable();
            $table->string('dTotal')->nullable();

            $table->string('guestBTotal')->nullable();
            $table->string('guestLTotal')->nullable();
            $table->string('guestDTotal')->nullable();
            $table->string('otherMealsCount')->nullable();

            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
            $table->json('mealDetails')->nullable();
            $table->json('guestMealDetails')->nullable();
            $table->json('otherMealsDetails')->nullable();
            $table->longText('note')->nullable();
            $table->string('status')->nullable();

            // $table->enum('status', ['approved', 'declined'])->default('approved')->nullable();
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
        Schema::dropIfExists('meals');
    }
}
