<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateLoansTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('loans', function (Blueprint $table) {
            $table->id();
            $table->string('loanId')->nullable();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->date('loanAddDate')->nullable();
            $table->date('loanApproveDate')->nullable();
            $table->string('loanType')->nullable();
            $table->string('amount')->nullable();
            $table->string('interestPercentage')->nullable();
            $table->string('installmentCount')->nullable();
            $table->string('installmentAmount')->nullable();
            $table->date('deadlineDate');
            $table->string('installmentType')->nullable();
            $table->string('crBy')->nullable();
            $table->string('appBy')->nullable();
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
        Schema::dropIfExists('loans');
    }
}