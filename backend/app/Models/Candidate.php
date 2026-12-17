<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Candidate extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function circular(){
        return $this->hasOne(Circular::class,'id', 'circularId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
      }

    public function interviewer() {
        return $this->hasOne(Interview::class, 'candidateCode');
    }
}
