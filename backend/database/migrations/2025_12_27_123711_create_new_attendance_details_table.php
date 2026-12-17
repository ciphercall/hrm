<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('new_attendance_details', function (Blueprint $table) {
            $table->id();

            // link to batch
            $table->unsignedBigInteger('newAttendanceId')->index();


            $table->unsignedBigInteger('sectorId')->nullable()->index();
            $table->unsignedBigInteger('employeeId')->index();

            $table->date('attDate');

            // Leave mapping (when attendanceType=Leave)
            $table->unsignedBigInteger('newLeaveTypeId')->nullable();

            // final decision
            $table->string('attendanceType')
                  ->nullable();

            // in/out (store datetime so midnight shift ok)
            $table->dateTime('inTime')->nullable();
            $table->dateTime('outTime')->nullable();

            // minutes fields (fast calc)
            $table->unsignedInteger('workMinutes')->default(0);
            $table->unsignedInteger('lateMinutes')->default(0);
            $table->unsignedInteger('earlyLeaveMinutes')->default(0);
            $table->unsignedInteger('overtimeMinutes')->default(0);

            // holiday linkage (optional)
            $table->unsignedBigInteger('holidayId')->nullable();

            // source: biometric/manual/self/api
            $table->enum('source', ['biometric','manual','self','api'])->default('biometric');

            // optional meta
            $table->string('meditation', 40)->nullable();
            $table->longText('note')->nullable();

            // reference (where it came from)
            $table->string('refTable', 40)->nullable();   // new_attendance_logs / new_attendance_requests / attendances
            $table->unsignedBigInteger('refId')->nullable();

            // row status (optional): header approved থাকলেও individual track রাখতে পারেন
            $table->string('status', 32)->default('approved')->index(); // approved/pending

            $table->softDeletes();
            $table->timestamps();

            // prevent duplicates
            // one employee one day one shift
            $table->unique(['employeeId','attDate'], 'uq_attdetail_emp_date_shift');

            // also prevent same employee duplicate inside same batch
            $table->unique(['newAttendanceId','employeeId'], 'uq_attdetail_batch_emp');

            $table->index(['attDate','sectorId'], 'idx_attdetail_date_sector');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_attendance_details');
    }
};
