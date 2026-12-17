<?php

namespace App\Services\Payroll;

use App\Models\Bazar;
use App\Models\Employee;
use App\Models\Meal;
use App\Models\EmployeeFacility;
use App\Models\MealProviderConsumerMap;
use App\Models\Sector;
use Carbon\Carbon;

use Illuminate\Support\Facades\DB;

class MealServicedemo
{
    public function test()
    {
        return 'test';
    }

//     public function calculateTotal($month, $sectorId)
//     {
//         $date = Carbon::parse($month);
//         $start = $date->startOfMonth()->format('Y-m-d');
//         $end = $date->endOfMonth()->format('Y-m-d');

//         $meals = Meal::query()
//             ->whereBetween('mDate', [$start, $end])
//             ->where('status', 'approved')
//             ->where('sectorId', $sectorId)
//             ->get();

//         $empMealCountMap = $this->countMeals($meals);

//         $employeeIds = $this->getEmpIdsFromMealMap($empMealCountMap);

//         $avgMealCost = $this->getAverageMealCost($month, $sectorId);
// // dd($avgMealCost);
//         $employeeMealCost = $this->calculateMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId);

//         return $employeeMealCost;
//     }
public function calculateTotal($month, $sectorId)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Define the group of sector IDs that should be treated as one
    $groupedSectorIds = [7, 6, 10, 11];

    // Check if the sectorId is part of the group
    if (in_array($sectorId, $groupedSectorIds)) {
        // Query for all grouped sectors
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->whereIn('sectorId', $groupedSectorIds)
            ->get();

        // Calculate the average meal cost for all grouped sectors
        $avgMealCost = $this->getAverageMealCost($month, $groupedSectorIds);
    } else {
        // Query for an individual sector
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->where('sectorId', $sectorId)
            ->get();

        // Calculate the average meal cost for the individual sector
        $avgMealCost = $this->getAverageMealCost($month, $sectorId);
    }

    // Map and calculate meal costs
    $empMealCountMap = $this->countMeals($meals);
    $employeeIds = $this->getEmpIdsFromMealMap($empMealCountMap);
    $employeeMealCost = $this->calculateMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId);
    return $employeeMealCost;
}
public function calculateCookTotal($month, $sectorId)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Define the group of sector IDs that should be treated as one
    $groupedSectorIds = [7, 6, 10, 11];

    // Check if the sectorId is part of the group
    if (in_array($sectorId, $groupedSectorIds)) {
        // Query for all grouped sectors
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->whereIn('sectorId', $groupedSectorIds)
            ->get();

        // Calculate the average meal cost for all grouped sectors
        $avgMealCost = $this->getAverageMealCost($month, $groupedSectorIds);
    } else {
        // Query for an individual sector
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->where('sectorId', $sectorId)
            ->get();

        // Calculate the average meal cost for the individual sector
        $avgMealCost = $this->getAverageMealCost($month, $sectorId);
    }

    // Map and calculate meal costs
    $empMealCountMap = $this->countMeals($meals);
    // dd($empMealCountMap);

    $employeeIds = $this->getEmpIdsFromMealMap($empMealCountMap);
    $cookMealCost = $this->calculateCookMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId);
    return $cookMealCost;
}
    private function countMeals($mealsCollection)
    {
        $empMealMap = [];

        foreach ($mealsCollection as $meal) {
            $mealDetail = json_decode($meal->mealDetails, true);

            foreach ($mealDetail as $record) {
                $empIdInt = $record['employeeId'];
                $insider = !isset($record['outside']);

                // if the employee is an insider then include them in the map
                if ($insider) {
                    if (!isset($empMealMap[$empIdInt])) {
                        $empMealMap[$empIdInt] = 0;
                    }

                    $empMealMap[$empIdInt] += $record['breakfast'] ?? 0;
                    $empMealMap[$empIdInt] += $record['lunch'] ?? 0;
                    $empMealMap[$empIdInt] += $record['dinner'] ?? 0;
                }
            }
        }

        return $empMealMap;
    }
    private function countMealstotal($mealsCollection)
    {
        // $empMealMap = [];
        // $totalMeals = 0;

        // foreach ($mealsCollection as $meal) {
        //     $mealDetail = json_decode($meal->mealDetails, true);

        //     foreach ($mealDetail as $record) {
        //         $empIdInt = $record['employeeId'];
        //         $insider = !isset($record['outside']);

        //         // if the employee is an insider then include them in the map
        //         if ($insider) {
        //             if (!isset($empMealMap[$empIdInt])) {
        //                 $empMealMap[$empIdInt] = 0;
        //             }

        //             $breakfast = $record['breakfast'] ?? 0;
        //             $lunch = $record['lunch'] ?? 0;
        //             $dinner = $record['dinner'] ?? 0;

        //             $empMealMap[$empIdInt] += $breakfast + $lunch + $dinner;
        //             $totalMeals += $breakfast + $lunch + $dinner;
        //         }
        //     }
        // }

        // return [
        //     'empMealMap' => $empMealMap,
        //     'totalMeals' => $totalMeals
        // ];
        $totalMeals = 0;

        foreach ($mealsCollection as $meal) {
            $mealDetail = json_decode($meal->mealDetails, true);

            foreach ($mealDetail as $record) {
                $insider = !isset($record['outside']);

                // Count meals only for insiders
                if ($insider) {
                    $breakfast = $record['breakfast'] ?? 0;
                    $lunch = $record['lunch'] ?? 0;
                    $dinner = $record['dinner'] ?? 0;

                    // Add to total meals count
                    $totalMeals += $breakfast + $lunch + $dinner;
                }
            }
        }

        return $totalMeals;
    }

    private function getEmpIdsFromMealMap($mealMap)
    {
        $empIds = [];

        foreach ($mealMap as $key => $value) {
            $empIds[] = $key;
        }

        return $empIds;
    }

    private function getAverageMealCostttttttttt($month, $sectorId)
    {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');
        $mealSvc = new \App\Services\MealService();
            // Define the group of sector IDs that should be treated as one
    $groupedSectorIds = [7, 6, 10, 11];

    // Check if the sectorId is part of the group
    if (in_array($sectorId, $groupedSectorIds)) {
        // Query for all grouped sectors
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->whereIn('sectorId', $groupedSectorIds)
            ->get();

        // Calculate the average meal cost for all grouped sectors
    } else {
        // Query for an individual sector
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->where('sectorId', $sectorId)
            ->get();

        // Calculate the average meal cost for the individual sector
    }

        // $totalMealsCount = DB::table('meals')
        //     ->where('sectorId', $sectorId)
        //     ->where('status', 'approved')
        //     ->whereBetween('mDate', [$start, $end])
        //     ->select(DB::raw('SUM(lTotal + bTotal + dTotal) as total'))
        //     ->value('total');
        $empMealCountMap = $this->countMealstotal($meals);
        $outsiderCount = $mealSvc->countOutsiderMeals($sectorId, $start, $end);
        $totalMealsCount= $empMealCountMap+ $outsiderCount;
        $empMealCountMap = $this->calculateCookMealCount($meals);

        // get sector's total meal cost of the month
        $totalMealCost = $this->getConsumerMealCost($sectorId, $month, $totalMealsCount);

        if ($totalMealCost == 0)
            return 0;
        return round($totalMealCost / $totalMealsCount, 2);
        // dd($totalMealsCount);
    }
    private function getAverageMealCost($month, $sectorId)
    {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');
        $mealSvc = new \App\Services\MealService();

        // Define the group of sector IDs that should be treated as one
        $groupedSectorIds = [7, 6, 10, 11];

        if (in_array($sectorId, $groupedSectorIds)) {
            // Query for all grouped sectors regardless of the individual sectorId provided
            $meals = Meal::query()
                ->whereBetween('mDate', [$start, $end])
                ->where('status', 'approved')
                ->whereIn('sectorId', $groupedSectorIds)
                ->get();

            // Count the total meals including insiders for grouped sectors
            $empMealCountMap = $this->countMealstotal($meals);

            // Count cook meals in the grouped sectors
            $employeeIds = $this->getEmpIdsFromMealMap($this->countMeals($meals));
            $cookMealData = $this->calculateCookMealCount($meals, $employeeIds, $groupedSectorIds);

            // Count outsider meals for all grouped sectors
            $outsiderCount = $mealSvc->countOutsiderMeals($groupedSectorIds, $start, $end);

            // Combine insider and outsider meal counts
            $totalMealsCount = $empMealCountMap + $outsiderCount;

            // Aggregate the total bazar cost for the grouped sectors
            $totalBazarCost = $this->getConsumerMealCost($groupedSectorIds, $month);
        } else {
            // Query for an individual sector
            $meals = Meal::query()
                ->whereBetween('mDate', [$start, $end])
                ->where('status', 'approved')
                ->where('sectorId', $sectorId)
                ->get();

            // Count the total meals including insiders
            $empMealCountMap = $this->countMealstotal($meals);

            // Count outsider meals for the individual sector
            $outsiderCount = $mealSvc->countOutsiderMeals($sectorId, $start, $end);

            // Count cook meals in the specified sector
            $employeeIds = $this->getEmpIdsFromMealMap($this->countMeals($meals));
            $cookMealData = $this->calculateCookMealCount($meals, $employeeIds, $sectorId);

            // Combine insider and outsider meal counts
            $totalMealsCount = $empMealCountMap + $outsiderCount;

            // Get the total bazar cost for the individual sector
            $totalBazarCost = $this->getConsumerMealCost($sectorId, $month);
        }

        // Calculate the average meal cost
        if ($totalBazarCost == 0 || $totalMealsCount == 0) {
            return 0;
        }

        // Calculate the average meal cost without cooks
        $withoutCookAvg = round($totalBazarCost / $totalMealsCount, 2);

        // Calculate the total cook amount and average cost adjustment
        // $cookMealCount = $cookMealData['totalCookMealCount'];
        // $cookAmount = ($cookMealCount * $withoutCookAvg) / 2;
        // $totalCookAvg = $cookAmount / max($totalMealsCount, 1); // Avoid division by zero

        // Final adjusted average cost including cooks
        // $finalAvg = $withoutCookAvg + $totalCookAvg;
        // return round($finalAvg, 2);
    }


    private function calculateCookMealCount($mealsCollection, $employeeIds, $sectorId)
    {
        // Define the group of sector IDs that should be treated as one
        $groupedSectorIds = [7, 6, 10, 11];

        // Determine if the sectorId is part of the grouped sectors
        $querySectorIds = in_array($sectorId, $groupedSectorIds) ? $groupedSectorIds : [$sectorId];
        dd($employeeIds);

        // Fetch employees with their facilities and designations, filtered by sector IDs and employee IDs
        $employees = Employee::select('employees.id', 'designations.name as designation_name', 'employee_facilities.sectorId')
            ->join('employee_facilities', 'employee_facilities.employeeId', '=', 'employees.id')
            ->join('designations', 'employee_facilities.designationId', '=', 'designations.id')
            ->whereIn('employees.id', $employeeIds)
            ->whereIn('employee_facilities.sectorId', $querySectorIds)
            ->whereNull('employees.deleted_at') // Ensure soft delete is respected
            ->whereNull('employee_facilities.deleted_at') // Ensure soft delete is respected
            ->get();

        // Debug the fetched employees data

        // Map employees to their designations if the facility sector matches
        $empDesignationMap = $employees->mapWithKeys(function ($employee) {
            return [$employee->id => strtolower($employee->designation_name ?? '')];
        })->toArray();

        // Define cook designations
        $COOK = ['sr. cook', 'cook', 'sr.cook'];

        $cookMealCount = 0;

        // Iterate over the meals collection to calculate the total meals for cooks
        foreach ($mealsCollection as $meal) {
            $mealDetails = json_decode($meal->mealDetails, true) ?? [];

            foreach ($mealDetails as $record) {
                $empIdInt = $record['employeeId'] ?? null;
                $insider = !isset($record['outside']);

                // Check if the employee is a cook and an insider
                if ($insider && isset($empDesignationMap[$empIdInt]) && in_array($empDesignationMap[$empIdInt], $COOK)) {
                    // Add to cook meal count
                    $cookMealCount += ($record['breakfast'] ?? 0) + ($record['lunch'] ?? 0) + ($record['dinner'] ?? 0);
                }
            }
        }

        // Return the cook meal count
        return [
            'totalCookMealCount' => $cookMealCount,
        ];
    }






    private function getConsumerMealCost($consumerId, $month)
    {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');

        // get providerId
        $record = MealProviderConsumerMap::query()->where('consumerId', $consumerId)->first();
        $providerId = $record ? $record->providerId : null;

        // get all the consumers with the providerId
        $consumerIds = MealProviderConsumerMap::where('providerId', $providerId)
            ->pluck('consumerId')->toArray();

        // count all the meals of all the consumers with guest and other meals
        $consumerMeals = Meal::whereIn('sectorId', $consumerIds)
            ->where('status', 'approved')
            ->whereBetween('mDate', [$start, $end])
            ->get();

        $empMeals = 0;
        $guestMeals = 0;
        $otherMeals = 0;

        foreach ($consumerMeals as $meal) {
            $empMeals += $meal->bTotal + $meal->lTotal + $meal->dTotal;
            $guestMeals += $meal->guestBTotal + $meal->guestLTotal + $meal->guestDTotal;
            $otherMeals += $meal->otherMealsCount;
        }
            // Ensure that the total is retrieved as a numeric value, not a collection
            $totalMealCost = DB::table('bazars')
                ->where('sectorId', $providerId)
                ->where('status', 'approved')
                ->whereBetween('bDate', [$start, $end])
                ->select(DB::raw('SUM(totalAmount) as total'))
                ->value('total') ?? 0; // Default to 0 if null

            // Ensure the variable is treated as a number
            $totalMealCost = (float) $totalMealCost;
            // Guest and other meal costs
            $guestMealUnitCost = 60;
            $otherMealUnitCost = 35;
            $guestTotalCost = $guestMealUnitCost * $guestMeals;
            $otherTotalCost = $otherMealUnitCost * $otherMeals;

            // Calculate the total meal cost for employees, ensuring all values are numeric
            $totalMealsCost = $totalMealCost - ($guestTotalCost + $otherTotalCost);

            // Avoid division by zero by checking $empMeals
            // $providerAvgCost = $empMeals <= 0 ? 0 : $totalMealsCost / $empMeals;

            // Multiply by consumer meal count and return rounded result
            return round($totalMealsCost);
            // return round($providerAvgCost * $consumerMealCount, 2);

    }

    // calculate individual employee meal cost
//     private function calculateMealCosttt($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId)
//     {
//         $avgCostMap = $this->getAllSectorAvgCost($month);
//         $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
//         $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');
//         $mealSvc = new \App\Services\MealService();
//         $outsiderCount = $mealSvc->countOutsiderMealsforpayroll($sectorId, $startDate, $endDate);
//         $employees = Employee::with(['facility'])
//             ->whereIn('id', $employeeIds)
//             ->get();

//         $empDesignationMap = [];

//         foreach ($employees as $employee) {
//             $empDesignationMap[$employee->id] = strtolower($employee?->facility?->designation?->name);
//         }

//         $COOK = ['sr. cook', 'cook', 'sr.cook'];

//         $flagMap = [];
//         $totalNonCookMealCount = 0;
//         $totalCookMealCount = 0;

//         foreach ($empMealCountMap as $empId => $mealCount) {
//             $isCook = in_array($empDesignationMap[$empId], $COOK);

//             if (!$isCook) {
//                 $totalNonCookMealCount += $mealCount;
//             }elseif($isCook){
//                 $totalCookMealCount += $mealCount;
//             }

//             $flagMap[$empId] = [
//                 'isCook' => $isCook,
//                 'mealCount' => $mealCount
//             ];
//         }

//         $carry = 0; // Number of meals deducted from cooks and to be distributed among others
//         // $count = 0;
//         foreach ($flagMap as $empId => $data) {
//             if ($data['isCook']) {
//                 $count = $data['mealCount'] / 2;
//                 $carry += $count;
//                 $flagMap[$empId]['mealCount'] = $count;
//             }
//         }
//         $avcostwithCook=($totalCookMealCount/2 * $avgMealCost)/($totalNonCookMealCount+$totalCookMealCount+$outsiderCount);
// $finalavarage=$avcostwithCook+$avgMealCost;
// // dd($finalavarage);

//         $mealCostEmpMap = [];

//         foreach ($flagMap as $empId => $data) {
//             $cost = 0; // Cost of each employee in the iteration

//             if ($data['isCook']) {
//                 $cost = $data['mealCount'] * $finalavarage;
//             } else {
//                 // Proportional additional cost based on the number of meals
//                 $proportionalAdd = ($totalNonCookMealCount > 0)
//                     ? ($carry * $data['mealCount'] / $totalNonCookMealCount) * $finalavarage
//                     : 0;

//                 $cost = round($data['mealCount'] * $finalavarage, 2) + $proportionalAdd;
//             }

//             $otherSectorsCost = $this->trackEmployeeInOtherSectors($sectorId, $empId, $month, $avgCostMap);
//             $cost += $otherSectorsCost;

//             $mealCostEmpMap[$empId] = round($cost);
//         }
// dd($mealCostEmpMap);

//         return $mealCostEmpMap;
//     }


//////////////////////////////////////////////////
    // private function calculateMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId)
    // {
    //     $avgCostMap = $this->getAllSectorAvgCost($month);
    //     $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
    //     $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

    //     $mealSvc = new \App\Services\MealService();
    //     $outsiderCount = $mealSvc->countOutsiderMealsforpayroll($sectorId, $startDate, $endDate);

    //     $employees = Employee::with(['facility'])
    //         ->whereIn('id', $employeeIds)
    //         ->get();

    //     $empDesignationMap = [];
    //     foreach ($employees as $employee) {
    //         $empDesignationMap[$employee->id] = strtolower($employee->facility->designation->name ?? '');
    //     }

    //     $COOK = ['sr. cook', 'cook', 'sr.cook'];

    //     $flagMap = [];
    //     $totalNonCookMealCount = 0;
    //     $totalCookMealCount = 0;

    //     // Categorize employees as Cook or Non-Cook
    //     foreach ($empMealCountMap as $empId => $mealCount) {
    //         $isCook = in_array($empDesignationMap[$empId], $COOK);

    //         if ($isCook) {
    //             $totalCookMealCount += $mealCount;
    //         } else {
    //             $totalNonCookMealCount += $mealCount;
    //         }

    //         $flagMap[$empId] = [
    //             'isCook' => $isCook,
    //             'mealCount' => $mealCount
    //         ];
    //     }

    //     // Redistribute Cook's Meal Count
    //     $carry = 0;
    //     foreach ($flagMap as $empId => $data) {
    //         if ($data['isCook']) {
    //             $count = $data['mealCount'] / 2;
    //             $carry += $count;
    //             $flagMap[$empId]['mealCount'] = $count;
    //         }
    //     }

    //     // Calculate the adjusted average cost including cooks and outsiders
    //     $adjustedAvgCostWithCooks = ($totalCookMealCount / 2 * $avgMealCost) / ($totalNonCookMealCount + $totalCookMealCount + $outsiderCount);
    //     $finalAverageCost = $adjustedAvgCostWithCooks + $avgMealCost;

    //     $mealCostEmpMap = [];

    //     // Calculate Meal Costs for Each Employee
    //     foreach ($flagMap as $empId => $data) {
    //         $cost = 0;

    //         if ($data['isCook']) {
    //             $cost = $data['mealCount'] * $finalAverageCost;
    //         } else {
    //             // $proportionalAdd = ($totalNonCookMealCount > 0)
    //             //     ? ($carry * $data['mealCount'] / $totalNonCookMealCount) * $finalAverageCost
    //             //     : 0;

    //             $cost = round($data['mealCount'] * $finalAverageCost, 2);
    //         }

    //         $otherSectorsCost = $this->trackEmployeeInOtherSectors($sectorId, $empId, $month, $avgCostMap);
    //         $cost += $otherSectorsCost;

    //         $mealCostEmpMap[$empId] = round($cost);
    //     }


    //     return $mealCostEmpMap;
    // }
/////////////////////////////////////////////////////
private function calculateMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId)
{
    $avgCostMap = $this->getAllSectorAvgCost($month);
    $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
    $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

    $mealSvc = new \App\Services\MealService();
    $outsiderCount = $mealSvc->countOutsiderMealsforpayroll($sectorId, $startDate, $endDate);

    $employees = Employee::with(['facility'])
        ->whereIn('id', $employeeIds)
        ->get();

    $empDesignationMap = [];
    foreach ($employees as $employee) {
        $empDesignationMap[$employee->id] = strtolower($employee->facility->designation->name ?? '');
    }

    $COOK = ['sr. cook', 'cook', 'sr.cook'];

    $flagMap = [];
    $totalNonCookMealCount = 0;
    $totalCookMealCount = 0;

    // Categorize employees as Cook or Non-Cook
    foreach ($empMealCountMap as $empId => $mealCount) {
        $isCook = in_array($empDesignationMap[$empId], $COOK);

        if ($isCook) {
            $totalCookMealCount += $mealCount;
        } else {
            $totalNonCookMealCount += $mealCount;
        }

        $flagMap[$empId] = [
            'isCook' => $isCook,
            'mealCount' => $mealCount
        ];
    }

    // Redistribute Cook's Meal Count
    $carry = 0;
    foreach ($flagMap as $empId => $data) {
        if ($data['isCook']) {
            $count = $data['mealCount'] / 2;
            $carry += $count;
            $flagMap[$empId]['mealCount'] = $count;
        }
    }

    // Avoid division by zero
    $totalMeals = $totalNonCookMealCount + $totalCookMealCount + $outsiderCount;
    if ($totalMeals > 0) {
        $adjustedAvgCostWithCooks = ($totalCookMealCount / 2 * $avgMealCost) / $totalMeals;
    } else {
        $adjustedAvgCostWithCooks = 0; // or some other fallback value
    }

    $finalAverageCost = $adjustedAvgCostWithCooks + $avgMealCost;

    $mealCostEmpMap = [];

    // Calculate Meal Costs for Each Employee
    foreach ($flagMap as $empId => $data) {
        $cost = 0;

        if ($data['isCook']) {
            $cost = $data['mealCount'] * $finalAverageCost;
        } else {
            $cost = round($data['mealCount'] * $finalAverageCost, 2);
        }

        $otherSectorsCost = $this->trackEmployeeInOtherSectors($sectorId, $empId, $month, $avgCostMap);
        $cost += $otherSectorsCost;

        $mealCostEmpMap[$empId] = round($cost);
    }

    return $mealCostEmpMap;
}

    private function trackEmployeeInOtherSectors($sectorId, $employeeId, $month, $avgMealCostMap)
    {

        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');

        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('sectorId', '!=', $sectorId)
            ->where('status', ['approved', 'Approved'])
            ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
            ->get();

        $countsMap = [];

        foreach ($meals as $meal) {
            $secId = $meal->sectorId;

            $details = json_decode($meal->mealDetails, true);

            // Linear search for finding the employee
            $target = null;
            foreach ($details as $detail) {
                if (intval($detail['employeeId']) == $employeeId) {
                    $target = $detail;
                }
            }

            $sum = $target['breakfast'] + $target['lunch'] + $target['dinner'];

            if (!isset($countsMap[$secId])) {
                $countsMap[$secId] = $sum;
            } else {
                $countsMap[$secId] += $sum;
            }
        }

        $resCost = 0;

        foreach ($countsMap as $sectorId => $count) {
            $secAvgCost = $avgMealCostMap[$sectorId];
            $resCost += round($secAvgCost * $count, 2);
        }

        return $resCost;
    }
    private function calculateCookMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId)
    {
        $avgCostMap = $this->getAllSectorAvgCost($month);

        $employees = Employee::with(['facility'])
            ->whereIn('id', $employeeIds)
            ->get();

        $empDesignationMap = [];

        foreach ($employees as $employee) {
            $empDesignationMap[$employee->id] = strtolower($employee?->facility?->designation?->name);
        }

        $COOK = ['sr. cook', 'cook', 'sr.cook'];

        $cookMealCount = 0;
        $cookCostMap = [];

        // Filter meal count only for COOK employees
        foreach ($empMealCountMap as $empId => $mealCount) {
            $isCook = in_array($empDesignationMap[$empId], $COOK);

            if ($isCook) {
                $cookMealCount += $mealCount;
                $cookCostMap[$empId] = $mealCount * $avgMealCost;
            }
        }

        // Calculate average cost for COOK employees
        $avgCookCost = $cookMealCount > 0 ? array_sum($cookCostMap) / $cookMealCount : 0;
        $totalCookAmmount=($cookMealCount* $avgCookCost)/2;
        // Return cook meal count and average cost
        return [
            'totalCookMealCount' => $cookMealCount,
            'avgCookCost' => $totalCookAmmount,
        ];

    }

    private function getAllSectorAvgCost($month)
    {
        // Select the ids of each sector from sectors table
        $sectorIds = [];
        $sectorIds = Sector::pluck('id')->toArray();

        $avgCostMap = [];
        // Foreach sector, query the counts and the bazar cost
        foreach ($sectorIds as $sectorId) {
            $avgMealCost = $this->getAverageMealCost($month, $sectorId);
            $avgCostMap[$sectorId] = $avgMealCost;
        }

        return $avgCostMap;
    }
}
