<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LoanPayment extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded=['id'];

    public function employee(){
        return $this->belongsTo(Employee::class,'employeeId');
    }
    public function loan(){
        return $this->belongsTo(Loan::class,'loanId');
    }

    public function createdBy() {
      return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
      return $this->hasOne(User::class, 'id', 'appBy');
    }
}