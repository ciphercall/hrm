<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateIncrementsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('increments', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->string('currDeg')->nullable();
            $table->string('newDeg')->nullable();
            $table->bigInteger('companyId')->nullable()->index();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->string('incTitle')->nullable();
            $table->date('incDate')->nullable();
            $table->longText('incNote')->nullable();
            $table->string('currSalary')->nullable();
            $table->string('incAmount')->nullable();
            $table->string('totalSalary')->nullable();
            $table->string('appBy')->nullable();
            $table->string('crBy')->nullable();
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
        Schema::dropIfExists('increments');
    }
}