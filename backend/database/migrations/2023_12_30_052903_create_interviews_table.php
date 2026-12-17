<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateInterviewsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('interviews', function (Blueprint $table) {
            $table->id();
            $table->string('interviewId')->nullable();
 	        $table->bigInteger('companyId')->nullable()->index();
            $table->string('candidateCode')->nullable();
            $table->string('jobPosition')->nullable();
            $table->date('interviewDate')->nullable();
            $table->string('computerKnowledge')->nullable();
            $table->string('workExperience')->nullable();
            $table->string('leadership')->nullable();
            $table->string('maturity')->nullable();
            $table->string('attitudeEnergy')->nullable();
            $table->string('expectedSalary')->nullable();
            $table->string('selectedSalary')->nullable();
            $table->string('facility')->nullable();
            $table->string('interviewer')->nullable();
            $table->string('vivaMarks')->nullable();
            $table->string('writtenMarks')->nullable();
            $table->string('mcqMarks')->nullable();
            $table->string('totalMarks')->nullable();
            $table->string('recommendation')->nullable();
            $table->string('selection')->nullable();
            $table->string('appBy')->nullable();
            $table->string('crBy')->nullable();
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
        Schema::dropIfExists('interviews');
    }
}