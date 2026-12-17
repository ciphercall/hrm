<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewEmployeeDocument extends Model
{
  use SoftDeletes;

  protected $table = 'new_employee_documents';

  protected $fillable = [
    'employeeId','docType','docNo','issueDate','expiryDate','filePath'
  ];

  protected $casts = [
    'issueDate'  => 'date:Y-m-d',
    'expiryDate' => 'date:Y-m-d',
  ];

    public function employee(){
        return $this->belongsTo(Employee::class, 'employeeId');
    }
}