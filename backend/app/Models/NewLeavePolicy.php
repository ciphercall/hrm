<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeavePolicy extends Model
{
  use SoftDeletes;

  protected $table = 'new_leave_policies';

  protected $fillable = [
    'newLeaveTypeId','scopeType','sectorId','designationId','departmentId','companyId','employeeId',
    'accrualMethod','monthlyDays','yearlyDays','probationMonths',
    'prorataOnJoin','yearlyProrataAfterProbation',
    'compoffDaysPerHolidayWork','compoffExpiryDays',
    'active','effectiveFrom','effectiveTo',
    'monthlyForOfficer','monthlyForWorker','monthlyForSupervisor',
    'crBy','appBy','status'
  ];

  protected $casts = [
    'monthlyDays' => 'decimal:2',
    'yearlyDays'  => 'decimal:2',
    'compoffDaysPerHolidayWork' => 'decimal:2',

    'probationMonths' => 'int',
    'compoffExpiryDays' => 'int',

    'prorataOnJoin' => 'boolean',
    'yearlyProrataAfterProbation' => 'boolean',
    'active' => 'boolean',

    'effectiveFrom' => 'date:Y-m-d',
    'effectiveTo'   => 'date:Y-m-d',
  ];

    public function newLeaveType(){
        return $this->belongsTo(NewLeaveType::class, 'newLeaveTypeId');
    }
    public function sector()
    {
        return $this->belongsTo(Sector::class,'sectorId');
    }
    public function designation()
    {
        return $this->belongsTo(Designation::class,'designationId');
    }
    public function department()
    {
        return $this->belongsTo(Department::class,'departmentId');
    }
    public function company()
    {
        return $this->belongsTo(Company::class,'companyId');
    }
    public function employee(){
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}