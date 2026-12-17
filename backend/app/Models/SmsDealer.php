<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SmsDealer extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected $casts = [
        'sourceId' => 'integer',
        'zoneId' => 'integer',
        'districtId' => 'integer',
        'syncedAt' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    public function displayLabel(): string
    {
        $name = trim((string) ($this->tradeName ?: $this->tradeNameBn));

        return $name === '' ? 'Dealer #'.$this->id : $name;
    }
}
