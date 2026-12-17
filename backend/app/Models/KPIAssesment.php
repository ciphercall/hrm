<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class KPIAssesment extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'kpi_assesments';

    protected $guarded = ['id'];


    public function sector()
    {
        return $this->belongsTo(Sector::class,'sectorId');
    }

    public function department(){
        return $this->hasOne(Department::class,'id', 'departmentId');
      }

}