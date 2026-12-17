<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Attendance extends Model
{
    use HasFactory;
    protected $guarded = ['id'];
    public function shift()
    {
        return $this->belongsTo(Shift::class,'shiftId');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class,'sectorId');
    }
    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }

}
