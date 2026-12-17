<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserActivity extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    // ⭐ RELATION WITH USER (Must Add)
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
