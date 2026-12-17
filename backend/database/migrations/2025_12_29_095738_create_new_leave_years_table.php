<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewLeaveYearsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_leave_years', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('companyId')->nullable();
            $table->unsignedSmallInteger('year')->unique(); // 2025, 2026
            $table->date('startDate')->nullable()->index();
            $table->date('endDate')->nullable()->index();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->enum('status', ['open','closed'])->default('open');
            $table->softDeletes();
            $table->timestamps();
            $table->unique(['year'], 'uniq_leave_year');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('new_leave_years');
    }
}