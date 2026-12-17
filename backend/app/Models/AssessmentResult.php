<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class AssessmentResult extends Model
{
  use HasFactory, SoftDeletes;
    protected $table = 'assessment_results';

    protected $guarded = ['id'];


    public function sector()
    {
        return $this->belongsTo(Sector::class,'sectorId');
    }
    public function assesment()
    {
        return $this->belongsTo(KPIAssesment::class,'assessmentId');
    }

    public function department()
    {
        return $this->belongsTo(
            Department::class,
            'departmentId'
        );
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'assesedBy');
      }
}