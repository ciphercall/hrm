<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;


class Holiday extends Model
{
    use HasFactory;
    protected $guarded = ['id'];


    public function department(){
        return $this->hasOne(Department::class,'id','depHoliday');
    }
}
