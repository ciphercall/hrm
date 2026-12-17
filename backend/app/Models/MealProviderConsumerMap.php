<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MealProviderConsumerMap extends Model
{
    use HasFactory, SoftDeletes; 
    protected $table = 'meal_provider_consumer_maps';

    public function provider() {
      return $this->hasOne(Sector::class, 'id', 'providerId');
    }

    public function consumer() {
      return $this->hasOne(Sector::class, 'id', 'consumerId');
    }
}
