<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeaveYear extends Model
{
  use SoftDeletes;

  protected $table = 'new_leave_years';

  protected $fillable = [
    'companyId','year','startDate','endDate','crBy','appBy','status'
  ];

  protected $casts = [
    'year' => 'int',
    'startDate' => 'date:Y-m-d',
    'endDate'   => 'date:Y-m-d',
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
