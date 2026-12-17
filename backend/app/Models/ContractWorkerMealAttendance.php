<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContractWorkerMealAttendance extends Model
{
  use HasFactory, SoftDeletes;
  protected $guarded = ['id'];


  public function sector()
  {
    return $this->hasOne(Sector::class, 'id', 'sectorId');
  }
  public function createdBy()
  {
    return $this->hasOne(User::class, 'id', 'crBy');
  }

  public function approvedBy()
  {
    return $this->hasOne(User::class, 'id', 'appBy');
  }

  public function mealAttendanceDetails() {
    return $this->hasMany(ContractWorkerAttendanceMealDetails::class, 'mealAttendanceId');
  }
}
