<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BazarDetail extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function bazar(){
        return $this->hasOne(Bazar::class,'id', 'bazarId');
    }
    
    public function item(){
        return $this->hasOne(BazarItem::class,'id', 'itemId');
    }

}
