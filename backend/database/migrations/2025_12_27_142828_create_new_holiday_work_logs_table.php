<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewHolidayWorkLogsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_holiday_work_logs', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('holidayId')->nullable()->index();
            $table->date('workDate')->nullable()->index();
            $table->decimal('hours', 6, 2)->nullable();
            $table->longText('note')->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->string('status', 32)->default('pending')->index();
            $table->timestamp('approved_at')->nullable();
            $table->softDeletes();
            $table->timestamps();
            $table->unique(['employeeId','holidayId','workDate'], 'uniq_emp_holiday_date');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('new_holiday_work_logs');
    }
}
