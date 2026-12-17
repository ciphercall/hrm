<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Circular extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function department(){
        return $this->hasOne(Department::class,'id','departmentId');
    }

    public function designation(){
        return $this->hasOne(Designation::class,'id','designationId');
    }
    public function employee(){
        return $this->hasOne(Employee::class,'id','circularAssignBy');
    }
    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
      }
    public function candidate() {
        return $this->hasMany(Candidate::class, 'circularId');
    }

}
