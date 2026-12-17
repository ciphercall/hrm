<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewLeaveLedgersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_leave_ledgers', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->bigInteger('newLeaveYearId')->nullable()->index();
            $table->bigInteger('newLeaveTypeId')->nullable()->index();
            $table->date('trxDate')->nullable()->index();
            $table->enum('trxType', ['accrual','usage','adjustment','year_reset','compoff_earn','expire']);
            $table->decimal('days', 10, 2); // + / -
            $table->string('refTable', 40)->nullable();
            $table->unsignedBigInteger('refId')->nullable();
            $table->longText('note')->nullable();
            $table->bigInteger('crBy')->nullable();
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
        Schema::dropIfExists('new_leave_ledgers');
    }
}