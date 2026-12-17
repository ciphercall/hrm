<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('new_attendance_requests', function (Blueprint $table) {
            $table->string('deviceType', 30)->default('android')->after('requestType')->index();
            $table->string('deviceIdentifier', 120)->nullable()->after('deviceType');
            $table->unsignedBigInteger('supervisorEmployeeId')->nullable()->after('deviceIdentifier')->index();
            $table->string('supervisorStatus', 30)->default('pending')->after('status')->index();
            $table->unsignedBigInteger('supervisorApprovedBy')->nullable()->after('supervisorStatus')->index();
            $table->timestamp('supervisorActionAt')->nullable()->after('supervisorApprovedBy');
            $table->text('supervisorRemarks')->nullable()->after('supervisorActionAt');
            $table->string('hrStatus', 30)->default('pending')->after('supervisorRemarks')->index();
            $table->unsignedBigInteger('hrApprovedBy')->nullable()->after('hrStatus')->index();
            $table->timestamp('hrActionAt')->nullable()->after('hrApprovedBy');
            $table->text('hrRemarks')->nullable()->after('hrActionAt');
            $table->unsignedBigInteger('attendanceLogInId')->nullable()->after('hrRemarks')->index();
            $table->unsignedBigInteger('attendanceLogOutId')->nullable()->after('attendanceLogInId')->index();
        });
    }

    public function down(): void
    {
        Schema::table('new_attendance_requests', function (Blueprint $table) {
            $table->dropColumn([
                'deviceType',
                'deviceIdentifier',
                'supervisorEmployeeId',
                'supervisorStatus',
                'supervisorApprovedBy',
                'supervisorActionAt',
                'supervisorRemarks',
                'hrStatus',
                'hrApprovedBy',
                'hrActionAt',
                'hrRemarks',
                'attendanceLogInId',
                'attendanceLogOutId',
            ]);
        });
    }
};