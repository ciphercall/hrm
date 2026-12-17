<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SmsVendor extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected $casts = [
        'sourceId' => 'integer',
        'companyId' => 'integer',
        'syncedAt' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    public function displayLabel(): string
    {
        $name = trim((string) ($this->displayName ?: $this->legalName));

        return $name === '' ? 'Vendor #'.$this->id : $name;
    }
}
