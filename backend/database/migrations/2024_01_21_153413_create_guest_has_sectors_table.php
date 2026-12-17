<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateGuestHasSectorsTable extends Migration
{
    public function up()
    {
        Schema::create('guest_has_sectors', function (Blueprint $table) {
            $table->id();
            $table->string('guestId')->nullable();
            $table->string('sectorId')->nullable();

            $table->softDeletes();
            $table->timestamps();
        });
    }


    public function down()
    {
        Schema::dropIfExists('guest_has_sectors');
    }
}
