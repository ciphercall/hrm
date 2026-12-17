<?php

namespace App\Services\Bonus;

use App\Http\Resources\BonusResource;
use App\Models\Bonus;
use App\Models\EmployeeFacility;
use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class BonusService
{
    public function test()
    {
        return 'test';
    }

    public function populateEmployeesOLD($sectorId, $durationType, $durationValue)
{
    try {
        // Calculate the start date based on duration type and value
        $startDate = Carbon::now()->sub($durationType, $durationValue)->startOfDay();

        // Fetch employees who have been working since or before the calculated start date
        $employees = EmployeeFacility::query()
            ->where('sectorId', $sectorId)
            ->where('jDate', '<=', $startDate) // Changed to '<=' to include employees who have been working for longer
            ->where('status', 'approved') // Filter by approved status
            ->get();

        return $employees;
    } catch (\Exception $e) {
        throw $e;
    }
}

public function populateEmployees($sectorId, $durationType, $durationValue, $referenceDate = null)
{
    try {
        // যদি referenceDate দেওয়া হয় তাহলে সেটিকে Carbon instance এ রূপান্তর করা হবে
        $referenceDate = $referenceDate ? Carbon::parse($referenceDate) : Carbon::now();

        // Start Date নির্ধারণ
        $startDate = $referenceDate->sub($durationType, $durationValue)->startOfDay();

        // কোয়েরি আপডেট করা হলো
        $employees = EmployeeFacility::query()
            ->where('sectorId', $sectorId)
            ->where('jDate', '<=', $startDate) // যোগদান তারিখ তুলনা
            ->where('status', 'approved')
            ->get();

        return $employees;
    } catch (\Exception $e) {
        throw $e;
    }
}
    /**
     * Store or update bonus data for employees.
     */
//     public function storeOrUpdateBonus($sectorId, $bonusType, $amount, $bonusName, $bonusDate, $employeeData)
// {
//     foreach ($employeeData as $employee) {
//         Bonus::updateOrCreate(
//             [
//                 'employeeId' => $employee['employeeId'],
//                 'sector' => $sectorId,
//             ],
//             [
//                 'bonus_type' => $bonusType,
//                 'amount' => $amount,
//                 'bonus_name' => $bonusName,
//                 'bonus_date' => $bonusDate,
//                 'gross_salary' => $employee['sGross'], // Save gross salary
//                 'basic_salary' => $employee['basics'], // Save basic salary
//                 'status' => 'pending',
//                 'crby' => auth()->id(),
//             ]
//         );
//     }

//     return 'Bonuses updated successfully.';
// }
public function storeOrUpdateBonus000000($sectorId, $bonusType, $amount, $bonusName,$bonusCategory, $bonusDate, $employeeData)
{
    foreach ($employeeData as $employee) {
        Bonus::updateOrCreate(
            [
                'employeeId' => $employee['employeeId'],
                'sectorId' => $sectorId,
            ],
            [
                'bonus_type' => $bonusType,
                'amount' => $employee['calculatedBonus'], // Store the calculated bonus
                'bonus_name' => $bonusName,
                'bonus_category' => $bonusCategory,
                'bonus_date' => $bonusDate,
                'gross_salary' => $employee['sGross'] ?? null, // Save gross salary if provided
                'basic_salary' => $employee['basics'] ?? null, // Save basic salary if provided
                'status' => 'pending',
                'crby' => auth()->id(),
            ]
        );
    }

    return 'Bonuses updated successfully.';
}



public function storeOrUpdateBonus(
    $sectorId,
    $bonusType,
    $amount,
    $bonusName,
    $bonusCategory,
    $bonusDate,
    $employeeData
) {
    foreach ($employeeData as $employee) {
        Bonus::updateOrCreate(
            [
                'employeeId' => $employee['employeeId'],
                'sectorId' => $sectorId,
                'bonus_date' => $bonusDate,
                'bonus_name' => $bonusName,
                'bonus_category' => $bonusCategory,
            ],
            [
                'bonus_type' => $bonusType,
                'amount' => $employee['calculatedBonus'],
                'bonus_name' => $bonusName,
                'bonus_category' => $bonusCategory,
                'bonus_date' => $bonusDate,
                'gross_salary' => $employee['sGross'] ?? null,
                'basic_salary' => $employee['basics'] ?? null,
                'status' => 'pending',
                'crby' => auth()->id(),
            ]
        );
    }

    return 'Bonuses updated successfully.';
}


public function getBonusSumView($bonus_date, $sectorId) {
    $query = Bonus::with(['employee','sector','employeeFacility']);

    if($bonus_date) {
      $query->where('bonus_date', $bonus_date);
    }

    if($sectorId) {
      $query->where('sectorId', $sectorId);
    }

    $list = $query->get();
    return BonusResource::collection($list);
  }


public function approveBonus($bonus_date, $sectorId, $status)
{

  $bonus = Bonus::where('bonus_date', $bonus_date)
    ->where('sectorId', $sectorId)
    ->get();

  foreach ($bonus as $bnu) {
    $bnu->status = $status;
    $bnu->appBy = auth()->id();
    $bnu->save();
  }

  return "Bonus approved";
}


}
