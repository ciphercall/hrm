<?php
namespace App\Services\ContractWorker;

use App\Models\ContractWorkerAttendanceMealDetails;
use App\Models\Sector;


class WorkerTrack
{
    public function getTrack($dateFrom, $dateTo, $workerId)
    {
        // Eager load the related mealAttendance table
        $records = ContractWorkerAttendanceMealDetails::with(['mealAttendance' => function ($query) {
            // $query->where('status', 'approved');
        }])
        ->where('conWorkerId', $workerId)
        ->whereBetween('cwDate', [$dateFrom, $dateTo])
        ->orderBy('cwDate', 'ASC')
        ->get();

        // Map through records and add sectorId and sectorName
        return $records->map(function ($record) {
            // Check if mealAttendance exists before trying to access its properties
            $mealAttendance = $record->mealAttendance;

            return [
                'id' => $record->id,
                'conWorkerId' => $record->conWorkerId,
                'mealAttendanceId' => $record->mealAttendanceId,
                'breakfast' => $record->breakfast,
                'lunch' => $record->lunch,
                'dinner' => $record->dinner,
                'workerType' => $record->workerType,
                'workAttendance' => $record->workAttendance,
                'cwDate' => $record->cwDate,
                'paymentStatus' => $mealAttendance ? $mealAttendance->paymentStatus : null, // Safely check for mealAttendance
                'status' => $mealAttendance ? $mealAttendance->status : null, // Safely check for mealAttendance

                'sectorId' => $mealAttendance ? $mealAttendance->sectorId : null, // Safely check for mealAttendance
                'sectorName' => $mealAttendance ? $this->getSectorName($mealAttendance->sectorId) : null, // Safely check for mealAttendance
                'created_at' => $record->created_at,
                'updated_at' => $record->updated_at,
            ];
        });
    }

    protected function getSectorName($sectorId)
    {
        if ($sectorId) {
            $sector = Sector::where('id', $sectorId)->where('status', 'approved')->first();
            return $sector ? $sector->name : null; // Return sector name if available
        }

        return null;
    }
}
