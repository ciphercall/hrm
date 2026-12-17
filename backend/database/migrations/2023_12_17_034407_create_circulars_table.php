<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateCircularsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('circulars', function (Blueprint $table) {
            $table->id();
            $table->string('cId')->nullable();
            $table->string('cName')->nullable();
            $table->string('campaignType')->nullable();
            $table->bigInteger('departmentId')->nullable()->index();
            $table->bigInteger('designationId')->nullable()->index();
            $table->string('education')->nullable();
            $table->string('qualification')->nullable();
            $table->string('age')->nullable();
            $table->string('jobType')->nullable();
            $table->string('experience')->nullable();
            $table->string('salaryRange')->nullable();
            $table->string('vacancy')->nullable();
            $table->date('postDate')->nullable();
            $table->date('lastDate')->nullable();
            $table->string('circularAssignBy')->nullable();
            $table->string('crBy')->nullable();
            $table->longText('description')->nullable();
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
        Schema::dropIfExists('circulars');
    }
}