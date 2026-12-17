<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SmsMessage extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'recipientId' => 'integer',
        'segments' => 'integer',
        'providerStatus' => 'integer',
        'attempts' => 'integer',
        'sentBy' => 'integer',
        'sentAt' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function sender()
    {
        return $this->belongsTo(User::class, 'sentBy');
    }
}
