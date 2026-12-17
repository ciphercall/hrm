<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AddSectorCodeToSectorsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('sectors', function (Blueprint $table) {
            $table->unsignedInteger('sectorCode')->nullable()->unique()->after('id');
            $table->index('sectorCode');
        });

        // Backfill: existing sectors get sectorCode = id (HRM is the source of truth).
        DB::statement('UPDATE sectors SET sectorCode = id WHERE sectorCode IS NULL');
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('sectors', function (Blueprint $table) {
            $table->dropUnique(['sectorCode']);
            $table->dropIndex(['sectorCode']);
            $table->dropColumn('sectorCode');
        });
    }
}