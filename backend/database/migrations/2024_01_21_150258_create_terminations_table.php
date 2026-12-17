<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateTerminationsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('terminations', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable();
            $table->string('terminationType')->nullable();
            $table->date('noticeDate')->nullable();
            $table->date('terminationDate')->nullable();
            $table->string('pfStatus')->nullable();
            $table->string('salaryStatus')->nullable();
            $table->string('attendanceStatus')->nullable();
            $table->string('messStatus')->nullable();
            $table->string('serviceStatus')->nullable();
            $table->string('attachment')->nullable();
            $table->string('others')->nullable();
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
        Schema::dropIfExists('terminations');
    }
}
