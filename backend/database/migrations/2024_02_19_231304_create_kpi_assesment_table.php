<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateKpiAssesmentTable extends Migration
{
    public function up()
    {
        Schema::create('kpi_assesments', function (Blueprint $table) {
            $table->id();
            $table->integer('totalMark');
            $table->string('name');
            $table->string('assessmentFor');
            $table->unsignedBigInteger('sectorId');
            $table->string('month');
            $table->string('status')->default('pending');
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('kpi_assesments');
    }
}