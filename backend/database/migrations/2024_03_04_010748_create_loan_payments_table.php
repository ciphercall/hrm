<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateLoanPaymentsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('loan_payments', function (Blueprint $table) {
            $table->id();
            $table->string('employeeId')->nullable();
            $table->string('amount')->nullable();
            $table->string('amountPaidSoFar')->nullable();
            $table->string('loanId')->nullable();
            $table->string('paymentMethod')->nullable();
            $table->string('payrollId')->nullable();
            $table->string('date')->nullable();
            $table->string('status')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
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
        Schema::dropIfExists('loan_payments');
    }
}
