<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateNewEmployeeDocumentsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('new_employee_documents', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->nullable()->index();
            $table->enum('docType', ['nid', 'passport','appointment','contract','photo','others'])->default('nid')->index();
            $table->string('docNo')->nullable();
            $table->date('issueDate')->nullable()->index();
            $table->date('expiryDate')->nullable()->index();
            $table->string('filePath', 1024)->nullable();
            $table->softDeletes();
            $table->timestamps();
            $table->unique(['employeeId','docType','docNo'], 'uniq_emp_doctype_docno');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('new_employee_documents');
    }
}
