<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateLeavesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('leaves', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('leaveTypeId')->nullable()->index();
            $table->date('startDate')->nullable();
            $table->date('endDate')->nullable();
            $table->string('document')->nullable();
            $table->string('note')->nullable();
            $table->longText('reason')->nullable();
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
        Schema::dropIfExists('leaves');
    }
}