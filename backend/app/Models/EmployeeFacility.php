<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmployeeFacility extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    protected $casts = [
        'isSalesPerson' => 'boolean',
        'isFromFarm' => 'boolean',
    ];

    // Commented out to avoid cycle
    public function employee(){
        // return $this->hasOne(Employee::class,'id', 'employeeId');
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function company(){
        return $this->hasOne(Company::class,'id', 'companyId');
    }
    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }

    public function createdBy() {
      return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
      return $this->hasOne(User::class, 'id', 'appBy');
    }

    public function department(){
        return $this->hasOne(Department::class,'id', 'departmentId');
    }
    public function designation(){
        return $this->hasOne(Designation::class,'id','designationId');
    }
    public function shift(){
        return $this->hasOne(Shift::class,'id','shiftId');

    }

    //
    public function increments()
{
    return $this->hasMany(\App\Models\Increment::class, 'employeeId', 'employeeId');
}

    /**
     * Active ZKTeco enrollment: at least one non-disabled zkteco_device_users row for this facility's employee.
     */
    public function scopeWhereZktecoDeviceRegistered(Builder $query): Builder
    {
        $deviceTable = (new ZktecoDeviceUser)->getTable();
        $facilityTable = $query->getModel()->getTable();

        return $query->whereExists(function ($sub) use ($deviceTable, $facilityTable) {
            $sub->selectRaw('1')
                ->from("{$deviceTable} as z")
                ->whereColumn('z.employeeId', "{$facilityTable}.employeeId")
                ->whereNotNull('z.employeeId')
                ->where('z.disabled', false);
        });
    }

}