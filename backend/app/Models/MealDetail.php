<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MealDetail extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function meal(){
        return $this->hasOne(Meal::class,'id', 'mealId');
    }
    public function employee(){
        return $this->hasOne(Employee::class,'id', 'employeeId');
    }
}
