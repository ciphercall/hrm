<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class KPIQuestion extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'kpi_questions';
    protected $guarded = ['id'];
  public function departmentId(){
    return $this->hasOne(Department::class,'id', 'department');
  }

}
