<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeaveAdjustment extends Model
{
    use SoftDeletes;
    protected $table = 'new_leave_adjustments';
    protected $guarded = ['id'];

    protected $fillable = [
        'employeeId','newLeaveYearId','newLeaveTypeId','adjustmentDays','reason','adjustedBy',
        'crBy','appBy','status'
      ];
    protected $casts = [
        'adjustmentDays' => 'decimal:2',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function newLeaveYear()
    {
        return $this->belongsTo(NewLeaveYear::class, 'newLeaveYearId');
    }

    public function newLeaveType()
    {
        return $this->belongsTo(NewLeaveType::class, 'newLeaveTypeId');
    }

    public function adjustedUser()
    {
        return $this->belongsTo(User::class, 'adjustedBy');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'crBy');
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'appBy');
    }
}