<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('log_activities') || DB::getDriverName() !== 'mysql') {
            return;
        }

        // Guest activity rows are stored with a NULL user_id; a column that drifted
        // to NOT NULL would reject them and lose the audit trail.
        DB::statement('ALTER TABLE log_activities MODIFY user_id INT NULL');
    }

    public function down(): void
    {
        // Restoring NOT NULL would fail once guest rows exist.
    }
};
