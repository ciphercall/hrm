<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeaveType extends Model
{
  use SoftDeletes;

  protected $table = 'new_leave_types';

  protected $fillable = [
    'companyId','code','leaveName',
    'isPaid','resetYearly','allowNegative',
    'description','crBy','appBy','status'
  ];

  protected $casts = [
    'isPaid'        => 'boolean',
    'resetYearly'   => 'boolean',
    'allowNegative' => 'boolean',
  ];

  public function company()
    {
        return $this->belongsTo(Company::class,'companyId');
    }
    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}
