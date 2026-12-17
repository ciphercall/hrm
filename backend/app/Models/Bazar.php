<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Bazar extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }
    public function item()
    {
        return $this->belongsTo(BazarItem::class, 'itemId', 'id');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}