<?php

namespace App\Services;

use App\Models\Bazar;
use App\Models\EmployeeFacility;
use App\Models\Meal;
use App\Models\MealProviderConsumerMap;
use App\Models\Sector;
use Carbon\Carbon;

class MealServiceUP
{
  public function countMealsddd($sectorId, $start, $end, $month)
  {
    if ($month) {
      $date = Carbon::parse($month);
      $start = $date->startOfMonth()->format('Y-m-d');
      $end = $date->endOfMonth()->format('Y-m-d');
    }

    $sectorIds = MealProviderConsumerMap::query()
      ->where('providerId', $sectorId)
      ->pluck('consumerId')
      ->toArray();
    $meals = Meal::query()
      ->whereIn('sectorId', $sectorIds)
      ->whereIn('status', ['Approved', 'approved'])
      ->whereBetween('mDate', [$start, $end])
      ->get();

    $mealCount = 0;
    $guestMealCount = 0;
    $otherMealsCount = 0;

    $GUEST_MEAL_COST = 80;
    $OTHER_MEAL_COST = 35;


    $insiderCount = 0;




    foreach($meals as $meal) {
        $arr = json_decode($meal->mealDetails, true);

        if (!$arr) $arr = [];

        foreach($arr as $item) {
            $employeeId = $item['employeeId'];

            // Check the facility based on employee and sector
            $facility = EmployeeFacility::query()
                ->where('employeeId', $employeeId)
                ->first();

            // Ensure the facility belongs to the specified sector and is not an outsider
            if ($facility && $facility->sectorId == $sectorId && (!isset($item['outside']) || $item['outside'] != 1)) {
                $insiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
            }
        }
    }

    foreach ($meals as $meal) {
      $mealCount += $meal->bTotal + $meal->lTotal + $meal->dTotal;
      $guestMealCount += $meal->guestBTotal + $meal->guestLTotal + $meal->guestDTotal;
      $otherMealsCount += $meal->otherMealsCount;
    }

    $guestMealCost = $guestMealCount * $GUEST_MEAL_COST;
    $otherMealsCost = round($otherMealsCount * $OTHER_MEAL_COST, 2); // hardcoded value

    return [
      'mealCount' => $insiderCount,
      'guestCount' => $guestMealCount,
      'otherMealsCount' => $otherMealsCount,
      'guestCost' => $guestMealCost,
      'otherMealsCost' => $otherMealsCost
    ];
  }
//   public function countMeals($sectorId, $start, $end, $month)
//   {
//       // Adjust the start and end dates based on the month, if provided
//       if ($month) {
//           $date = Carbon::parse($month);
//           $start = $date->startOfMonth()->format('Y-m-d');
//           $end = $date->endOfMonth()->format('Y-m-d');
//       }

//       // Define the grouped sector IDs based on the sectorId
//       if ($sectorId == 10) {
//           $groupedSectorIds = [7, 6, 10, 11];
//       } else {
//           $groupedSectorIds = [$sectorId];
//       }

//       // Initialize meal counts
//       $mealCount = 0;
//       $guestMealCount = 0;
//       $otherMealsCount = 0;
//       $insiderCount = 0;

//       // Cost constants
//       $GUEST_MEAL_COST = 80;
//       $OTHER_MEAL_COST = 35;

//       // Query for the relevant sectors
//       $meals = Meal::query()
//           ->whereBetween('mDate', [$start, $end])
//           ->where('status', 'approved')
//           ->whereIn('sectorId', $groupedSectorIds)
//           ->get();

//       // Iterate over meals to calculate counts
//       foreach ($meals as $meal) {
//           $arr = json_decode($meal->mealDetails, true);

//           if (!$arr) $arr = [];

//           foreach ($arr as $item) {
//               $employeeId = $item['employeeId'];

//               // Check the facility based on employee and sector
//               $facility = EmployeeFacility::query()
//                   ->where('employeeId', $employeeId)
//                   ->first();

//               // Ensure the facility belongs to the correct sector and is not an outsider
//               if ($facility && in_array($facility->sectorId, $groupedSectorIds) && (!isset($item['outside']) || $item['outside'] != 1)) {
//                   $insiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
//               }
//           }
//       }

//       // Calculate meal counts
//       foreach ($meals as $meal) {
//           $mealCount += $meal->bTotal + $meal->lTotal + $meal->dTotal;
//           $guestMealCount += $meal->guestBTotal + $meal->guestLTotal + $meal->guestDTotal;
//           $otherMealsCount += $meal->otherMealsCount;
//       }

//       // Calculate costs
//       $guestMealCost = $guestMealCount * $GUEST_MEAL_COST;
//       $otherMealsCost = round($otherMealsCount * $OTHER_MEAL_COST, 2);

//       // Return the meal counts and costs
//       return [
//           'mealCount' => $insiderCount,  // Insider meal count
//           'guestCount' => $guestMealCount,
//           'otherMealsCount' => $otherMealsCount,
//           'guestCost' => $guestMealCost,
//           'otherMealsCost' => $otherMealsCost
//       ];
//   }


  public function getBazarCost($sectorId, $start, $end, $month)
  {
    $bazars = Bazar::query()
      ->where('sectorId', $sectorId)
      ->whereBetween('bDate', [$start, $end])
      ->where('status', 'approved')
      ->get();

    $bazarCost = 0;

    foreach($bazars as $bazar) {
      $bazarCost += $bazar->totalAmount;
    }

    return $bazarCost;
  }


public function getMealBreakdownByEmployee($month, $sectorId)
{
    try {
        $date = Carbon::parse($month);
        $start = $date->startOfMonth()->format('Y-m-d');
        $end = $date->endOfMonth()->format('Y-m-d');

        // Query the meals
        $query = Meal::query()
            ->where('sectorId', $sectorId)
            ->whereBetween('mDate', [$start, $end])
            ->whereIn('status', ['approved', 'Approved'])
            ->orderBy('mDate', 'asc');

        $meals = $query->get();
////////////////////////////////////////////////
$mealSvc = new \App\Services\MealServiceUP();
$cookmealSvc = new \App\Services\Payroll\MealServiceUP();

$bazarCostTotal = $mealSvc->getBazarCost($sectorId, $start, $end, $month);
$mealCounts = $mealSvc->countMeals($sectorId, $start, $end, $month);

$cookMealCounts = $cookmealSvc->calculateCookTotal($month, $sectorId);


$outsiderCount = $mealSvc->countOutsiderMeals($sectorId, $start, $end);

// Calculate total employee meal count (insiders + outsiders)
$totalEmployeeMealCount = $mealCounts['mealCount'] + $outsiderCount;

// Calculate net bazar cost and average cost per meal
$netBazarCost = $bazarCostTotal - $mealCounts['guestCost'] - $mealCounts['otherMealsCost'];
$avgCost =$totalEmployeeMealCount > 0 ? $netBazarCost / $totalEmployeeMealCount : 0;

// Prevent division by zero and calculate total cook amount
$totalCook = $cookMealCounts['totalCookMealCount'] / 2;
$totalCookAmount = $totalEmployeeMealCount > 0
    ? ($totalCook * round($avgCost, 2)) / $totalEmployeeMealCount
    : 0;

// Calculate overall average cost
$overallAverageCost = $avgCost + $totalCookAmount;

//////////////////////////////////////////////
        // Extract the unique employees into a map
        $employeesMap = [];

        foreach ($meals as $meal) {
            $date = $meal->mDate;
            $details = json_decode($meal->mealDetails, true);
            if (!$details) $details = [];

            foreach ($details as $detail) {
                $employeeId = $detail['employeeId'];

                // Get other sector meal count data
                $otherSectorMeals = $this->otherSectorMealCount($employeeId, $sectorId, $start, $end);
                // $allOtherSectorMeals[$employeeId] = $otherSectorMeals;

                $insider = EmployeeFacility::query()
                    ->where('employeeId', $employeeId)
                    ->where('sectorId', $sectorId)
                    ->exists();

                $dailyTotal = $detail['breakfast'] + $detail['lunch'] + $detail['dinner'];
                if (!isset($employeesMap[$employeeId])) {
                    $temp = [
                        'employeeId' => $employeeId,
                        'empName' => $detail['empName'],
                        'empId' => $detail['empId'],
                        'counts' => [
                            $date => $dailyTotal
                        ],
                        'totalMeals' => $dailyTotal, // Initialize total meal count
                        'otherSectorMeals' => $otherSectorMeals, // Include sector-wise meal totals
                        'outsider' => !$insider,
                        'avgCost' => round($overallAverageCost, 2)
                    ];

                    $employeesMap[$employeeId] = $temp;
                } else {
                    // Existing employee, update the data
                    $employeesMap[$employeeId]['counts'][$date] = $dailyTotal;
                    $employeesMap[$employeeId]['totalMeals'] += $dailyTotal; // Update total meal count

                    // If needed, update otherSectorMeals here if it changes over multiple days
                }
            }
        }
// dd( $allOtherSectorMeals);
        return $employeesMap;
    } catch (\Exception $e) {
        throw $e;
    }
}


private function otherSectorMealCount($employeeId, $sectorId, $start, $end)
{
    $meals = Meal::query()
        ->whereBetween('mDate', [$start, $end])
        ->where('status', ['approved', 'Approved'])
        ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
        ->where('sectorId', '!=', $sectorId)
        ->orderBy('mDate', 'asc')
        ->get();

    $sectorMeals = [];
    $totalOtherSectorMeals = 0;

    foreach ($meals as $meal) {
        $details = json_decode($meal->mealDetails, true);

        foreach ($details as $detail) {
            if (intval($detail['employeeId']) == $employeeId) {
                $sectorName = Sector::find($meal->sectorId)->name ?? 'Unknown Sector';
                $totalMeals = $detail['breakfast'] + $detail['lunch'] + $detail['dinner'];

                if (isset($sectorMeals[$sectorName])) {
                    $sectorMeals[$sectorName] += $totalMeals;
                } else {
                    $sectorMeals[$sectorName] = $totalMeals;
                }

                $totalOtherSectorMeals += $totalMeals;
            }
        }
    }

    return [
        'totalMeals' => $totalOtherSectorMeals,
        'sectorMeals' => $sectorMeals
    ];
}


//   public function employeeMealTrack($employeeId, $start, $end)
//   {
//     try {
//       // Query meals with the LIKE expression5
//       $meals = Meal::query()
//         ->whereBetween('mDate', [$start, $end])
//         ->where('status', ['approved', 'Approved'])
//         ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
//         ->orderBy('mDate', 'asc')
//         ->get();

//       $dateCount = [];

//       foreach ($meals as $meal) {
//         $sectorId = $meal->sectorId;
//         $sector = Sector::query()
//           ->where('id', $sectorId)
//           ->first();

//         $details = json_decode($meal->mealDetails, true);

//         // Linear search for finding the employee
//         $target = null;
//         foreach ($details as $detail) {
//           if (intval($detail['employeeId']) == $employeeId) {
//             $target = $detail;
//           }
//         }

//         $sum = $target['breakfast'] + $target['lunch'] + $target['dinner'];

//         $temp = [
//           'sectorId' => $sectorId,
//           'sectorName' => $sector->name,
//           'mealCount' => $sum,
//           'date' => $meal->mDate
//         ];

//         $dateCount[] = $temp;
//       }

//       return $dateCount;
//     } catch (\Exception $e) {
//       throw $e;
//     }
//   }
public function employeeMealTrack($employeeId, $start, $end)
{
    try {
        // Query meals with the LIKE expression
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')  // Assuming status is either "approved" or "Approved"
            ->where('mealDetails', 'LIKE', '%"employeeId":"' . $employeeId . '"%')
            ->orderBy('mDate', 'asc')
            ->get();

        $dateCount = [];

        foreach ($meals as $meal) {
            $sectorId = $meal->sectorId;
            $sector = Sector::find($sectorId);

            $details = json_decode($meal->mealDetails, true);

            // Linear search for finding the employee
            $target = null;
            foreach ($details as $detail) {
                if (intval($detail['employeeId']) == $employeeId) {
                    $target = $detail;
                    break;  // Exit loop once the target employee is found
                }
            }

            if ($target) {
                $sum = $target['breakfast'] + $target['lunch'] + $target['dinner'];

                $dateCount[] = [
                    'sectorId' => $sectorId,
                    'sectorName' => $sector->name,
                    'mealCount' => $sum,
                    'date' => $meal->mDate
                ];
            }
        }

        return $dateCount;
    } catch (\Exception $e) {
        // Log the exception message
        \Log::error('Error in employeeMealTrack: ' . $e->getMessage());
        throw $e;
    }
}

  public function countOutsiderMeals($sectorId, $start, $end) {
    $meals = Meal::query()
      ->where('sectorId', $sectorId)
      ->whereIn('status', ['Approved', 'approved'])
      ->whereBetween('mDate', [$start, $end])
      ->get();

    $outsiderCount = 0;

    foreach($meals as $meal) {
      $arr = json_decode($meal->mealDetails, true);

      if(!$arr) $arr = [];

      foreach($arr as $item) {

        if (isset($item['outside']) && $item['outside'] == 1) {
            $outsiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
        }
      }
    }

    return $outsiderCount;
  }
  public function countOutsiderMealsforpayroll($sectorId, $start, $end) {
    $meals = Meal::query()
        ->where('sectorId', $sectorId)
        ->whereIn('status', ['Approved', 'approved'])
        ->whereBetween('mDate', [$start, $end])
        ->get();

    $outsiderCount = 0;

    foreach($meals as $meal) {
        $arr = json_decode($meal->mealDetails, true);

        if(!$arr) $arr = [];

        foreach($arr as $item) {
            // Check if the "outside" key is set and equals "1"
            if (isset($item['outside']) && $item['outside'] == 1) {
                $outsiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
            }
        }
    }

    return $outsiderCount; // return the calculated outsider count
}
}
