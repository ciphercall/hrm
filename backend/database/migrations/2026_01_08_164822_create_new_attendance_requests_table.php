<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('new_attendance_requests', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('companyId')->nullable()->index();
            $table->unsignedBigInteger('sectorId')->nullable()->index();
            $table->unsignedBigInteger('shiftId')->nullable()->index();
            $table->unsignedBigInteger('employeeId')->nullable()->index();

            $table->date('attDate')->index();

            $table->enum('requestType', ['self_punch','manual_attendance','punch_correction'])->index();

            // requested times
            $table->dateTime('requestedInTime')->nullable();
            $table->dateTime('requestedOutTime')->nullable();

            // proof for self attendance
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->string('address')->nullable();
            $table->string('photoPath')->nullable();

            $table->longText('reason')->nullable();

            $table->enum('status', ['pending','approved','rejected'])->default('pending')->index();
            $table->unsignedBigInteger('crBy')->nullable();
            $table->unsignedBigInteger('appBy')->nullable();
            $table->timestamp('approved_at')->nullable()->index();

            $table->softDeletes();
            $table->timestamps();

            // one request per employee per day per type
            $table->unique(['employeeId','attDate','requestType'], 'uq_attreq_emp_date_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_attendance_requests');
    }
};
