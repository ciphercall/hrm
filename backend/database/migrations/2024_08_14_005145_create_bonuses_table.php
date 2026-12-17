<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateBonusesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('bonuses', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('employeeId');
            $table->unsignedBigInteger('sectorId');
            $table->decimal('gross_salary', 15, 2)->nullable();
            $table->decimal('basic_salary', 15, 2)->nullable();
            $table->date('bonus_date')->nullable();
            $table->string('bonus_name')->nullable();
            $table->string('bonus_type')->nullable();  // 'flat' or 'percentage'
            $table->string('bonus_category')->nullable();
            // $table->decimal('bonus_percentage', 5, 2)->nullable();  // Only used if bonus_type is 'percentage'
            $table->decimal('amount', 15, 2)->nullable();  // Final bonus amount
            $table->string('status')->nullable();
            $table->string('crby')->nullable();
            $table->string('appby')->nullable();
            $table->timestamps();

            // Assuming Employee model exists
            $table->foreign('employeeId')->references('id')->on('employees')->onDelete('cascade');
            $table->foreign('sectorId')->references('id')->on('sectors')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('bonuses');
    }
}
