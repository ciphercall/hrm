<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notice extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function department(){
        return $this->hasOne(Department::class,'id','departmentId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

}