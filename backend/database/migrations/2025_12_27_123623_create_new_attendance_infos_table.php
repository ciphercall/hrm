<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('new_attendance_infos', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('oldAttendanceId')->nullable()->unique();
            $table->unsignedBigInteger('companyId')->nullable();
            $table->unsignedBigInteger('sectorId')->nullable()->index();
            $table->unsignedBigInteger('shiftId')->nullable();

            $table->date('attDate')->nullable()->index();

            // summary cache (optional but fast for UI)
            $table->unsignedSmallInteger('presentCount')->default(0);
            $table->unsignedSmallInteger('absentCount')->default(0);
            $table->unsignedSmallInteger('leaveCount')->default(0);
            $table->unsignedSmallInteger('holidayCount')->default(0);

            $table->enum('source', ['biometric','manual','self','api'])->default('manual');

            $table->unsignedBigInteger('crBy')->nullable();
            $table->unsignedBigInteger('appBy')->nullable();

            $table->string('status', 32)->default('pending')->index(); // pending/approved/rejected
            $table->timestamp('approved_at')->nullable();

            $table->softDeletes();
            $table->timestamps();

            // one batch per sector+shift+date
            $table->unique(['sectorId','shiftId','attDate'], 'uq_attinfo_sector_shift_date');
            $table->index(['attDate','status'], 'idx_attinfo_date_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_attendance_infos');
    }
};
