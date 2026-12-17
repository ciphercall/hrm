<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewLeaveStocksTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_leave_stocks', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('newLeaveYearId')->nullable()->index();
            $table->bigInteger('newLeaveTypeId')->nullable()->index();
            $table->decimal('earned', 10, 2)->default(0);
            $table->decimal('used', 10, 2)->default(0);
            $table->decimal('adjusted', 10, 2)->default(0);
            $table->decimal('balance', 10, 2)->default(0);
            $table->date('lastUpdated')->nullable()->index();
            $table->softDeletes();
            $table->timestamps();
            $table->unique(['employeeId','newLeaveYearId','newLeaveTypeId'], 'uq_stock_emp_year_type');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('new_leave_stocks');
    }
}