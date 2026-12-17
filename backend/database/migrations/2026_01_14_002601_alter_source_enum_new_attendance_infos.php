<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
  public function up(): void
  {
    DB::statement("
      ALTER TABLE `new_attendance_infos`
      MODIFY `source` ENUM('biometric','manual','self','api','transfer')
      NOT NULL DEFAULT 'biometric'
    ");
  }

  public function down(): void
  {
    DB::statement("
      ALTER TABLE `new_attendance_infos`
      MODIFY `source` ENUM('biometric','manual','self','api')
      NOT NULL DEFAULT 'biometric'
    ");
  }
};
