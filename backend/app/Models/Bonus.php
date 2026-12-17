<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Bonus extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    protected $fillable = [
        'employeeId',
        'sectorId',
        'gross_salary',
        'basic_salary',
        'bonus_date',
        'bonus_name',
        'bonus_type',
        'bonus_category',
        'amount',
        'status',
        'crby',
        'appby',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class, 'sectorId');
    }
    public function createdBy() {
      return $this->hasOne(User::class, 'id', 'crby');
    }

    public function approvedBy() {
      return $this->hasOne(User::class, 'id', 'appby');
    }
       public function employeeFacility()
        {
            return $this->belongsTo(EmployeeFacility::class, 'employeeId');
        }
    
}
