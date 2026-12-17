<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateContractualWorkersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('contractual_workers', function (Blueprint $table) {
            $table->id();
            $table->string('conWorkerId')->nullable();
            $table->string('name')->nullable();
            $table->string('mobile')->nullable();
            $table->string('address')->nullable();
            $table->string('workerType')->nullable();
            $table->string('paymentCycle')->nullable();
            $table->Integer('paymentAmount')->nullable();
            $table->date('joinDate')->nullable();
            $table->longText('note')->nullable();
            $table->string('referBy')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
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
        Schema::dropIfExists('contractual_workers');
    }
}