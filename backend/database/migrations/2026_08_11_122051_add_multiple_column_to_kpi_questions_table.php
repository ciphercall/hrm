<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMultipleColumnToKpiQuestionsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('kpi_questions', function (Blueprint $table) {
            $table->boolean('forSupervisor')->after('forOfficer')->nullable();
            $table->boolean('performanceForWorker')->after('forSupervisor')->nullable();
            $table->boolean('performanceForOfficer')->after('performanceForWorker')->nullable();
            $table->boolean('performanceForSupervisor')->after('performanceForOfficer')->nullable();
            $table->bigInteger('department')->after('performanceForSupervisor')->nullable();
            $table->integer('perQueMark')->after('department')->nullable();
            $table->string('kpiOrPerformanceQue')->after('perQueMark')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('kpi_questions', function (Blueprint $table) {
            $table->dropColumn('forSupervisor');
            $table->dropColumn('performanceForWorker');
            $table->dropColumn('performanceForOfficer');
            $table->dropColumn('performanceForSupervisor');
            $table->dropColumn('department');
            $table->dropColumn('perQueMark');
            $table->dropColumn('kpiOrPerformanceQue');
        });
    }
}