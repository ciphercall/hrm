<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class AttendanceSupervisorAssignment extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'sectorId',
        'leaderEmployeeId',
        'subordinateEmployeeId',
        'status',
        'effectiveFrom',
        'effectiveTo',
        'note',
        'crBy',
        'appBy',
    ];

    protected $casts = [
        'effectiveFrom' => 'date',
        'effectiveTo' => 'date',
    ];

    public function leaderEmployee()
    {
        return $this->belongsTo(Employee::class, 'leaderEmployeeId');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class, 'sectorId');
    }

    public function subordinateEmployee()
    {
        return $this->belongsTo(Employee::class, 'subordinateEmployeeId');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'crBy');
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'appBy');
    }

    public function scopeActive($query)
    {
        return $query
            ->where('status', 'active')
            ->whereDate('effectiveFrom', '<=', now()->toDateString())
            ->where(function ($nested) {
                $nested
                    ->whereNull('effectiveTo')
                    ->orWhereDate('effectiveTo', '>=', now()->toDateString());
            });
    }
}