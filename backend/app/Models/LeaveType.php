<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LeaveType extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    protected $table = 'leave_types';

    protected $fillable = [
    'lName', 'isPaid','days','companyId','code',
     'resetYearly','allowNegative','crBy','appBy',
      'description','status'
    ];

    protected $casts = [
      'resetYearly'   => 'boolean',
      'allowNegative' => 'boolean',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class,'companyId');
    }
    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}
