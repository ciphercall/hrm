<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewLeaveTypesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_leave_types', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('companyId')->nullable()->index();
            $table->string('code', 30)->unique();
            $table->string('leaveName')->nullable();
            $table->boolean('isPaid')->default(true);
            $table->boolean('resetYearly')->default(true);
            $table->boolean('allowNegative')->default(false);
            $table->longText(column: 'description')->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->string('status', 32)->default('pending')->index();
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
        Schema::dropIfExists('new_leave_types');
    }
}
