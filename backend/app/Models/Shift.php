<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Model;

class Shift extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function department(){
        return $this->hasOne(Department::class,'id','departmentId');
    }

    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }
}
