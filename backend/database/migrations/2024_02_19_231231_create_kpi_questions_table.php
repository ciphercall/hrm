<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateKpiQuestionsTable extends Migration
{
    public function up()
    {
        Schema::create('kpi_questions', function (Blueprint $table) {
            $table->id();
            $table->string('question');
            $table->boolean('forWorker');
            $table->boolean('forOfficer');
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('kpi_questions');
    }
}