<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateAttendancesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->string('sectorId')->nullable();
            $table->string('shiftId')->nullable();
            $table->string('presentCount')->nullable();
            $table->string('absentCount')->nullable();
            $table->string('leaveCount')->nullable();
            $table->string('holidayCount')->nullable();
            $table->date('date')->nullable();
            $table->json('attendance')->nullable();
            $table->string('status')->nullable();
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
        Schema::dropIfExists('attendances');
    }
}
