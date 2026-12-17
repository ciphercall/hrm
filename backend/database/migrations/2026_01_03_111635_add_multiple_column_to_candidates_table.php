<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMultipleColumnToCandidatesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('candidates', function (Blueprint $table) {
            $table->string('fathersName')->after('phoneNumber')->nullable();
            $table->string('mothersName')->after('fathersName')->nullable();
            $table->string('familyNumber')->after('mothersName')->nullable();

        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('candidates', function (Blueprint $table) {
            $table->dropColumn('fathersName');
            $table->dropColumn('mothersName');
            $table->dropColumn('familyNumber');
        });
    }
}
