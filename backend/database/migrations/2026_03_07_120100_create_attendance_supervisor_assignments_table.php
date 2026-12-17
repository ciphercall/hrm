<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_supervisor_assignments', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('leaderEmployeeId')->index();
            $table->unsignedBigInteger('subordinateEmployeeId')->index();
            $table->string('status', 20)->default('active')->index();
            $table->date('effectiveFrom')->index();
            $table->date('effectiveTo')->nullable()->index();
            $table->text('note')->nullable();
            $table->unsignedBigInteger('crBy')->nullable();
            $table->unsignedBigInteger('appBy')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique([
                'leaderEmployeeId',
                'subordinateEmployeeId',
                'effectiveFrom',
            ], 'uq_att_sup_assignment');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_supervisor_assignments');
    }
};