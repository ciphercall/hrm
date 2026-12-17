<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddAppbyCrbyToAttendancesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // These columns exist in the live database but were never added by a
        // migration — the body was commented out, and view_attendance_details
        // selects a.crBy, so `migrate:fresh` could not build the schema and
        // every RefreshDatabase test in this repo errored out. Guarded so it is
        // a no-op on databases that already have them.
        Schema::table('attendances', function (Blueprint $table) {
            if (! Schema::hasColumn('attendances', 'appBy')) {
                $table->string('appBy')->nullable()->default(null);
            }

            if (! Schema::hasColumn('attendances', 'crBy')) {
                $table->string('crBy')->nullable()->default(null);
            }
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('attendances', function (Blueprint $table) {
            // Left in place: the view and existing rows depend on these columns,
            // and they predate this migration on every live database.
        });
    }
}