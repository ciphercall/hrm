<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateSectorsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('sectors', function (Blueprint $table) {
            $table->id();
            $table->string('name')->nullable();
            $table->integer('isFarm')->nullable();
            $table->tinyInteger('isMealProvider')->default(0);
            $table->tinyInteger('isSalesPoint')->default(0);
            $table->tinyText('messName')->nullable();
            $table->longText('description')->nullable();
            $table->string('status')->default('pending')->nullable();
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
        Schema::dropIfExists('sectors');
    }
}
