<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateExpensesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('expense_category_id')->nullable();
            $table->string('reference')->nullable();
            $table->bigInteger('branch_id')->nullable();
            $table->string('date')->nullable();
            $table->string('expense_reason')->nullable();
            $table->bigInteger('expense_for')->nullable();
            $table->decimal('total_amount',15,2)->nullable();
            $table->string('is_recurring')->nullable();
            $table->string('recurring_interval')->nullable();
            $table->string('document')->nullable();
            $table->string('no_of_repetition')->nullable();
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
        Schema::dropIfExists('expenses');
    }
}
