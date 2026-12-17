<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Sector extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];
    protected $casts = [
        'sectorCode' => 'integer',
    ];


    public function bonuses()
    {
        return $this->hasMany(Bonus::class, 'sector');
    }
}