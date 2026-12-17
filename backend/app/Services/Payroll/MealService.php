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

class MealService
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
    $empMealCountMap = $this->payrollCountMeals($meals,$sectorId);
    $empMealCountMapp = $this->countMeals($meals);

    $employeeIds = $this->getEmpIdsFromMealMap($empMealCountMap);
    // dd($employeeIds);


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

    $employeeIds = $this->getEmpIdsFromMealMap($empMealCountMap);
    $cookMealCost = $this->calculateCookMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId);
    return $cookMealCost;
    }
    private function payrollCountMealsRRR($mealsCollection, $sectorId)
    {
        $empMealMap = [];

        $EmpList = EmployeeFacility::where('sectorId', $sectorId)
        // ->where('sectorId', $sectorId)
        ->pluck('employeeId')
        ->toArray();
        // Create a set of employee IDs that are found in the meals collection
        $employeesInMeals = [];
    // dd($mealsCollection);

        foreach ($mealsCollection as $meal) {
            $mealDetail = json_decode($meal->mealDetails, true);

            foreach ($mealDetail as $record) {
                $empIdInt = $record['employeeId'];
                $employeesInMeals[] = $empIdInt; // Add employee ID to the set
                $insider = !isset($record['outside']);

                // Only count meals if the employee is an insider and in the approved list
                if ($insider && in_array($empIdInt, $EmpList)) {
                    if (!isset($empMealMap[$empIdInt])) {
                        $empMealMap[$empIdInt] = 0;
                    }

                    $empMealMap[$empIdInt] += $record['breakfast'] ?? 0;
                    $empMealMap[$empIdInt] += $record['lunch'] ?? 0;
                    $empMealMap[$empIdInt] += $record['dinner'] ?? 0;
                }
            }
        }

        // Set the meal count to 0 for all employees in the approved list who are not in the meals
        foreach ($EmpList as $empId) {
            if (!in_array($empId, $employeesInMeals)) {
                $empMealMap[$empId] = 0;
            }
        }
        // dd('Final Meal Map:', $empMealMap); // Final output before returning

        return $empMealMap;
    }
    private function payrollCountMealsOOOO($mealsCollection, $sectorId)
    {
        $empMealMap = [];

        // Fetch employees from EmployeeFacility
        $EmpList = EmployeeFacility::where('sectorId', $sectorId)
            ->pluck('employeeId')
            ->toArray();


        // Create a set of employee IDs that are found in the meals collection
        $employeesInMeals = [];

        foreach ($mealsCollection as $meal) {
            $mealDetails = json_decode($meal->mealDetails, true);

            // dd('Decoded Meal Details:', $mealDetails); // Inspect decoded meal details

            foreach ($mealDetails as $record) {
                $empIdInt = intval($record['employeeId'] ?? 0);
                $employeesInMeals[] = $empIdInt;

                $insider = !isset($record['outside']);

                // Check if employee is in the approved list
                if ($insider && in_array($empIdInt, $EmpList)) {
                    if (!isset($empMealMap[$empIdInt])) {
                        $empMealMap[$empIdInt] = [
                            'breakfast' => 0,
                            'lunch' => 0,
                            'dinner' => 0
                        ];
                    }

                    // Add meal counts (ensure they are integers)
                    $empMealMap[$empIdInt]['breakfast'] += intval($record['breakfast'] ?? 0);
                    $empMealMap[$empIdInt]['lunch'] += intval($record['lunch'] ?? 0);
                    $empMealMap[$empIdInt]['dinner'] += intval($record['dinner'] ?? 0);

                    // dd('Meal Count After Update:', $empMealMap); // Track meal count per iteration
                }
            }
        }

        // dd('Employees in Meals:', $employeesInMeals); // Inspect employees involved in meals

        // Set the meal count to 0 for employees not in meals
        foreach ($EmpList as $empId) {
            if (!isset($empMealMap[$empId])) {
                $empMealMap[$empId] = [
                    'breakfast' => 0,
                    'lunch' => 0,
                    'dinner' => 0
                ];
            }
        }

        // dd('Final Meal Map:', $empMealMap); // Final output before returning

        return $empMealMap;
    }

    private function payrollCountMeals($mealsCollection, $sectorId)
    {
        $empMealMap = [];

        // Fetch employees from EmployeeFacility
        $EmpList = EmployeeFacility::where('sectorId', $sectorId)
            ->pluck('employeeId')
            ->toArray();

        // Create a structure to hold employee meal counts by date
        $mealsByDate = [];

        foreach ($mealsCollection as $meal) {
            $mealDetail = json_decode($meal->mealDetails, true);

            foreach ($mealDetail as $record) {
                $empIdInt = intval($record['employeeId']);
                $mealDate = $record['mealDate'] ?? 'unknown_date';

                if (!in_array($empIdInt, $EmpList)) {
                    continue;
                }

                // Initialize if not set
                if (!isset($mealsByDate[$mealDate][$empIdInt])) {
                    $mealsByDate[$mealDate][$empIdInt] = [
                        'breakfast' => 0,
                        'lunch' => 0,
                        'dinner' => 0
                    ];
                }

                // Count meals
                $mealsByDate[$mealDate][$empIdInt]['breakfast'] += intval($record['breakfast'] ?? 0);
                $mealsByDate[$mealDate][$empIdInt]['lunch'] += intval($record['lunch'] ?? 0);
                $mealsByDate[$mealDate][$empIdInt]['dinner'] += intval($record['dinner'] ?? 0);
            }
        }

        // Calculate total meals per employee
        $totalMealsByEmployee = [];

        foreach ($mealsByDate as $date => $employees) {
            foreach ($employees as $empId => $meals) {
                if (!isset($totalMealsByEmployee[$empId])) {
                    $totalMealsByEmployee[$empId] = 0;  // Initialize with 0
                }

                // Sum up all meals
                $totalMealsByEmployee[$empId] += $meals['breakfast'] + $meals['lunch'] + $meals['dinner'];
            }
        }

        // dd($totalMealsByEmployee);  // Show final output for testing

        return $totalMealsByEmployee;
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

    private function getEmpIdsFromMealMap($mealMap)
    {
        $empIds = [];

        foreach ($mealMap as $key => $value) {
            $empIds[] = $key;
        }

        return $empIds;
    }

    private function getAverageMealCost29_9($month, $sectorId)
    {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');
        $mealSvc = new \App\Services\MealService();

        // Ensure sectorId is always treated as an array for whereIn
        $sectorIds = is_array($sectorId) ? $sectorId : [$sectorId];

        // Fetch meals data for the given month and sector(s)
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->whereIn('sectorId', $sectorIds) // Ensure whereIn receives an array
            ->get();

        // Count the total meals including insiders and outsiders
        $totalMealsCount = $this->countMealstotal($meals);
        $totalOutsideMealsCount = $this->countOutsideMealstotal($meals);
        $bothtotal = $totalMealsCount + $totalOutsideMealsCount;

        // Get sector's total meal cost of the month
        $totalBazarCost = $this->getConsumerMealCosttotal($sectorId, $month);

        // Check if total meals count is zero to avoid division by zero errors
        if ($bothtotal == 0 || $totalBazarCost == 0) {
            // Handle the zero scenario appropriately, e.g., return 0 or a specific message
            return 0; // Or another value that makes sense for your application
        }

        // Calculate the average meal cost
        return round($totalBazarCost / $bothtotal, 2);
    }

    private function getAverageMealCost($month, $sectorId)
    {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');

        // Ensure sectorId is always treated as an array for whereIn
        $sectorIds = is_array($sectorId) ? $sectorId : [$sectorId];

        // Fetch meals data for the given month and sector(s)
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->whereIn('sectorId', $sectorIds) // Ensure whereIn receives an array
            ->get();

        // Count the total meals including insiders and outsiders
        $totalMealsCount = $this->countMealstotal($meals);
        $totalOutsideMealsCount = $this->countOutsideMealstotal($meals);
        $bothtotal = $totalMealsCount + $totalOutsideMealsCount;

        // Get sector's total meal cost of the month
        $totalBazarCost = $this->getConsumerMealCosttotal($sectorId, $month);

        // Check if total meals count or total bazar cost is zero to avoid division by zero errors
        if ($bothtotal == 0 || $totalBazarCost == 0) {
            // Handle the zero scenario appropriately, e.g., return 0 or a specific message
            return 0; // Or another value that makes sense for your application
        }

        // Calculate the average meal cost
        return round($totalBazarCost / $bothtotal, 2);
    }

    private function getConsumerMealCosttotal($consumerId, $month)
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
            $guestMealUnitCost = 80;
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
    private function countOutsideMealstotal($mealsCollection)
    {

        $totalMeals = 0;

        foreach ($mealsCollection as $meal) {
            $mealDetail = json_decode($meal->mealDetails, true);

            foreach ($mealDetail as $record) {
                $insider = isset($record['outside']);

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
    private function getConsumerMealCost($consumerId, $month, $consumerMealCount)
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

        // calculate bazar cost of the provider with the provierId
        $totalMealCost = DB::table('bazars')
            ->where('sectorId', $providerId)
            ->where('status', 'approved')
            ->whereBetween('bDate', [$start, $end])
            ->select(DB::raw('SUM(totalAmount) as total'))
            ->value('total');

        // guest meal unit cost and other meal unit cost
        $guestMealUnitCost = 80;
        $otherMealUnitCost = 35;
        $guestTotalCost = $guestMealUnitCost * $guestMeals;
        $otherTotalCost = $otherMealUnitCost * $otherMeals;

        $totalMealsCost = $totalMealCost - $guestTotalCost - $otherTotalCost;
        $providerAvgCost = intval($empMeals) <= 0 ? 0 : $totalMealsCost / $empMeals;
        // dd($otherTotalCost);

        // multiply by parameter and return
        // No need to deduct guest and other cost as they were deducted in the provider
        return round($providerAvgCost * $consumerMealCount, 2);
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
    $cookcost = $this->calculateCookTotal($month, $sectorId);
    $avgCostMap = $this->getAllSectorAvgCost($month);

    // Use the combined average cost from cook cost if available
    $combinedCost = $cookcost['avgallCost'] ?? 0;

    // Fetch employees with their facilities and map their designations
    $employees = Employee::with(['facility'])
        ->whereIn('id', $employeeIds)
        ->get();

    $empDesignationMap = [];
    foreach ($employees as $employee) {
        $empDesignationMap[$employee->id] = strtolower($employee->facility->designation->name ?? '');
    }

    // Define cook designations
    $COOK = ['sr. cook', 'cook', 'sr.cook'];

    $flagMap = [];

    // Categorize employees as Cook or Non-Cook and calculate their meal counts
    foreach ($empMealCountMap as $empId => $mealCount) {
        // Check if the employee ID exists in the designation map
        if (!isset($empDesignationMap[$empId])) {
            continue; // Skip the current iteration if the key is not found
        }

        // Check if the employee's designation is in the cook designations list
        $isCook = in_array($empDesignationMap[$empId], $COOK);

        // Populate the flagMap with the employee's cook status and meal count
        $flagMap[$empId] = [
            'isCook' => $isCook,
            'mealCount' => $mealCount,
        ];
    }

    // Redistribute Cook's Meal Count without using it in cost calculation
    foreach ($flagMap as $empId => $data) {
        if ($data['isCook']) {
            // Redistribute the cook's meal count, but it won't affect the cost calculation
            $flagMap[$empId]['mealCount'] = $data['mealCount'] / 2;
        }
    }

    // Directly use the combined cost without considering total meals
    $finalAverageCost = $combinedCost;

    $mealCostEmpMap = [];
    $debugData = []; // Array to collect data for all employees

    // Calculate Meal Costs for Each Employee
    foreach ($flagMap as $empId => $data) {
        $cost = $data['mealCount'] * $finalAverageCost;

        // Calculate other sectors cost using empId from $empMealCountMap
        $otherSectorsCost = $this->trackEmployeeInOtherSectors($sectorId, $empId, $month, $avgCostMap);

        // Debug to ensure correct empId is passed
        // dd([
        //     'empId' => $empId,
        //     'otherSectorsCost' => $otherSectorsCost,
        // ]);

        // Collect data for debugging
        $debugData[] = [
            'empId' => $empId,
            'mealCount' => $data['mealCount'],
            'isCook' => $data['isCook'],
            'initial_cost' => $cost,
            'otherSectorsCost' => $otherSectorsCost,
        ];

        $cost += $otherSectorsCost;
        $mealCostEmpMap[$empId] = round($cost);
    }

    // Display all collected data after processing all employees
    // dd($mealCostEmpMap); // Final debug before returning results

    return $mealCostEmpMap;
}

private function otherSectorMealCostCountTotal($empId,$sectorId, $month,$employeeIds,$empMealCountMap,$avgMealCost)
{
    $start = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
    $end = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

    $meals = Meal::query()
        ->whereBetween('mDate', [$start, $end])
        ->where('status', ['approved', 'Approved'])
        ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $empId . '"' . '%')
        ->where('sectorId', '!=', $sectorId)
        ->orderBy('mDate', 'asc')
        ->get();

    $sectorMeals = [];
    $totalOtherSectorMeals = 0;
    $totalCost = 0; // To accumulate the sum of cost values for sector IDs

    foreach ($meals as $meal) {
        $details = json_decode($meal->mealDetails, true);

        foreach ($details as $detail) {
            if (intval($detail['employeeId']) == $empId) {
                $sectorName = Sector::find($meal->sectorId)->name ?? 'Unknown Sector';
                $totalMeals = $detail['breakfast'] + $detail['lunch'] + $detail['dinner'];

                // Accumulate meal counts for each sector by name
                if (isset($sectorMeals[$sectorName])) {
                    $sectorMeals[$sectorName] += $totalMeals;
                } else {
                    $sectorMeals[$sectorName] = $totalMeals;
                }

                // Calculate the total cost for the current sector by its ID
                $otherSectorsCookCost = $this-> OtherSectorsCookMealTotal($meal->sectorId, $employeeIds,$empMealCountMap, $month, $avgMealCost);
                $totalavaragecost=$avgMealCost + $otherSectorsCookCost;
                $sectorCost = $totalMeals *$totalavaragecost;

                // Accumulate costs with sector ID as the key
                if (isset($sectorMeals[$meal->sectorId])) {
                    $sectorMeals[$meal->sectorId] += $sectorCost;
                } else {
                    $sectorMeals[$meal->sectorId] = $sectorCost;
                }

                // $totalOtherSectorMeals += $totalMeals;
            }
        }
    }

    // Sum only the values with numeric keys, representing sector IDs
    foreach ($sectorMeals as $key => $value) {
        if (is_numeric($key)) {
            $totalCost += $value;
        }
    }

    // Output the final results for inspection
  //   dd([
  //       'totalMeals' => $totalOtherSectorMeals,
  //       'sectorMeals' => $sectorMeals,
  //       'totalCost' => $totalCost,
  //   ]);

    return [
        'sectorMeals' => $sectorMeals,
        'totalCost' => $totalCost,
    ];
}
private function OtherSectorsCookMealTotal($sectorId, $employeeIds,$empMealCountMap, $month, $avgMealCost)
{
    $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
    $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

    $mealSvc = new \App\Services\MealService();
    $outsiderCount = $mealSvc->countOutsiderMealsforpayroll($sectorId, $startDate, $endDate);

    // Fetch employees with their facilities and map their designations
    $employees = Employee::with(['facility'])
        ->whereIn('id', $employeeIds)
        ->get();

    $empDesignationMap = [];
    foreach ($employees as $employee) {
        $empDesignationMap[$employee->id] = strtolower($employee->facility->designation->name ?? '');
    }

    // Define cook designations
    $COOK = ['sr. cook', 'cook', 'sr.cook'];

    $flagMap = [];
    $totalNonCookMealCount = 0;
    $totalCookMealCount = 0;

    // Categorize employees as Cook or Non-Cook and calculate their meal counts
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

    // Avoid division by zero by ensuring totalMeals is greater than 0
    $totalMeals = $totalNonCookMealCount + $totalCookMealCount + $outsiderCount;
    if ($totalMeals > 0) {
        $adjustedAvgCostWithCooks = ($totalCookMealCount / 2 * $avgMealCost) / $totalMeals;
    } else {
        $adjustedAvgCostWithCooks = 0;
    }
    return $adjustedAvgCostWithCooks;
}
private function trackEmployeeInOtherSectors($sectorId, $employeeId, $month, $avgCostMap)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Fetch meals excluding the current sector and check for the employee ID
    $meals = Meal::query()
        ->whereBetween('mDate', [$start, $end])
        ->where('sectorId', '!=', $sectorId)
        ->where('status', 'approved')
        ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
        ->get();

    $countsMap = [];

    foreach ($meals as $meal) {
        $secId = $meal->sectorId;
        $details = json_decode($meal->mealDetails, true);

        $target = null;
        foreach ($details as $detail) {
            if (intval($detail['employeeId']) == $employeeId) {
                $target = $detail;
                break; // Stop searching once the target is found
            }
        }

        if (!$target) {
            continue;
        }

        $sum = ($target['breakfast'] ?? 0) + ($target['lunch'] ?? 0) + ($target['dinner'] ?? 0);

        if (!isset($countsMap[$secId])) {
            $countsMap[$secId] = $sum;
        } else {
            $countsMap[$secId] += $sum;
        }
    }

    $resCost = 0;
    // $cookcost=0;
    // Calculate the total meal cost from other sectors including cook meal costs
    foreach ($countsMap as $secId => $count) {
        $secAvgCost = $avgCostMap[$secId] ?? 0; // Default to 0 if cost is not found

        // Fetch cook cost for the sector
        $cookcost = $this->calculateCookTotal($month, $secId);
        // dd($avgallCost);

        // Combine secAvgCost with avgCookCost
        $combinedCost = $secAvgCost + ($cookcost['avgCookCost'] ?? 0); // Add cook cost if available
        // $combinedCost =($cookcost['avgallCost'] ?? 0); // Add cook cost if available

        // Calculate the partial cost using the combined cost
        $partial_resCost = round($combinedCost * $count, 2);
        $resCost += $partial_resCost;

        // Debugging point: View each calculation step
        // dd([
        //     'secId' => $secId,
        //     'count' => $count,
        //     'secAvgCost' => $secAvgCost,
        //     'combinedCost' => $combinedCost, // New combined cost
        //     'partial_resCost' => $partial_resCost, // Updated calculation
        //     'cookcost' => $cookcost,
        // ]);
    }

    // Final debug before return
    return $resCost;
}


private function trackEmployeeInOtherSectorsMMM($sectorId, $employeeId, $month, $avgCostMap)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Fetch meals excluding the current sector and check for the employee ID
    $meals = Meal::query()
        ->whereBetween('mDate', [$start, $end])
        ->where('sectorId', '!=', $sectorId)
        ->where('status', 'approved')
        ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
        ->get();

    $countsMap = [];

    foreach ($meals as $meal) {
        $secId = $meal->sectorId;
        $details = json_decode($meal->mealDetails, true);

        // Linear search for finding the employee's meal details
        $target = null;
        foreach ($details as $detail) {
            if (intval($detail['employeeId']) == $employeeId) {
                $target = $detail;
                break; // Stop searching once the target is found
            }
        }

        // Continue if target is not found
        if (!$target) {
            continue;
        }

        $sum = ($target['breakfast'] ?? 0) + ($target['lunch'] ?? 0) + ($target['dinner'] ?? 0);

        if (!isset($countsMap[$secId])) {
            $countsMap[$secId] = $sum;
        } else {
            $countsMap[$secId] += $sum;
        }
    }

    $resCost = 0;

    // Calculate the total meal cost from other sectors
    foreach ($countsMap as $secId => $count) {
        $secAvgCost = $avgCostMap[$secId] ?? 0; // Default to 0 if cost is not found
        $resCost += round($secAvgCost * $count, 2);
    }

    return $resCost;
}

    private function calculateCookMealCost($empMealCountMap, $avgMealCost, $employeeIds, $month, $sectorId)
    {
        $avgCostMap = $this->getAllSectorAvgCost($month);

        $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
        $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

        $mealSvc = new \App\Services\MealService();
        $outsiderCount = $mealSvc->countOutsiderMeals($sectorId, $startDate, $endDate);

        $employees = Employee::with(['facility'])
            ->whereIn('id', $employeeIds)
            ->get();


        $empDesignationMap = [];
            foreach ($employees as $employee) {
                $empDesignationMap[$employee->id] = strtolower($employee->facility->designation->name ?? '');
            }

            // Define cook designations
            $COOK = ['sr. cook', 'cook', 'sr.cook'];

            $flagMap = [];
            $totalNonCookMealCount = 0;
            $totalCookMealCount = 0;

            // Categorize employees as Cook or Non-Cook and calculate their meal counts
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

            // Avoid division by zero by ensuring totalMeals is greater than 0
            $totalMeals = $totalNonCookMealCount + $totalCookMealCount + $outsiderCount;
            if ($totalMeals > 0) {
                $adjustedAvgCostWithCooks = ($totalCookMealCount / 2 * $avgMealCost) / $totalMeals;
            } else {
                $adjustedAvgCostWithCooks = 0;
            }
        // dd($adjustedAvgCostWithCooks);

            $finalAverageCost = $adjustedAvgCostWithCooks + $avgMealCost;

        return [
            'totalCookMealCount' => $totalCookMealCount,
            'avgallCost' => $finalAverageCost,
            'avgCookCost' => $adjustedAvgCostWithCooks,
        ];

    }


    private function getAllSectorAvgCost($month)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');
    $sectorIds = Sector::pluck('id')->toArray();
    $avgCostMap = [];

    // Define the group of sector IDs that should be treated as one
    $groupedSectorIds = [7, 6, 10, 11];

    // Calculate the average meal cost for the grouped sectors once
    $groupedAvgCost = $this->getAverageMealCost($month, $groupedSectorIds);

    // Assign the grouped average cost to each sector in the group
    foreach ($sectorIds as $sectorId) {
        if (in_array($sectorId, $groupedSectorIds)) {
            // Set the same average for all grouped sectors
            $avgCostMap[$sectorId] = $groupedAvgCost;
        } else {
            // Calculate the average meal cost for the individual sector
            $avgMealCost = $this->getAverageMealCost($month, $sectorId);
            $avgCostMap[$sectorId] = $avgMealCost;
        }
    }

    return $avgCostMap;
}

}
