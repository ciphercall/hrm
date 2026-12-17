<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateMessDepositsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('mess_deposits', function (Blueprint $table) {
            $table->id();
            $table->string('messDepositId')->nullable();
            $table->bigInteger('departmentId')->nullable()->index();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->string('payrollId')->nullable();
            $table->string('tType')->nullable();
            $table->integer('dAmount')->nullable();
            $table->integer('totalDepAmount')->nullable();
            $table->date('tDate')->nullable();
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
        Schema::dropIfExists('mess_deposits');
    }
}