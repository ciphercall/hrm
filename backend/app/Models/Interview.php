<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Interview extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function company(){
        return $this->hasOne(Company::class,'id', 'companyId');
    }
    public function sector()
    {
        return $this->belongsTo(Sector::class,'sectorId');
    }
    public function designation()
    {
        return $this->belongsTo(Designation::class,'designationId');
    }
    public function candidate(){
        return $this->hasOne(Candidate::class,'id', 'candidateCode');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }


}