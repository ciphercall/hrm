<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContractWorkerAttendanceMealDetails extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    // A contract worker attendance meal detail belongs to one contractual worker
    public function contractualWorker()
    {
        return $this->belongsTo(ContractualWorker::class, 'conWorkerId');
    }

    // A contract worker attendance meal detail belongs to one meal attendance
    public function mealAttendance()
    {
        return $this->belongsTo(ContractWorkerMealAttendance::class, 'mealAttendanceId');
    }
}

