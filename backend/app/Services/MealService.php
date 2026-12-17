<?php

namespace App\Services;

use App\Models\Bazar;
use App\Models\EmployeeFacility;
use App\Models\Meal;
use App\Models\MealProviderConsumerMap;
use App\Models\Sector;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
class MealService
{
  public function countMeals($sectorId, $start, $end, $month)
  {
      // Adjust the start and end dates based on the month, if provided
      if ($month) {
          $date = Carbon::parse($month);
          $start = $date->startOfMonth()->format('Y-m-d');
          $end = $date->endOfMonth()->format('Y-m-d');
      }

      // Define the grouped sector IDs based on the sectorId
      if ($sectorId == 10) {
          $groupedSectorIds = [7, 6, 10, 11];
      } else {
          $groupedSectorIds = [$sectorId];
      }

      // Initialize meal counts
      $mealCount = 0;
      $guestMealCount = 0;
      $otherMealsCount = 0;
      $insiderCount = 0;

      // Cost constants
      $GUEST_MEAL_COST = 80;
      $OTHER_MEAL_COST = 35;

      // Query for the relevant sectors
      $meals = Meal::query()
          ->whereBetween('mDate', [$start, $end])
          ->where('status', 'approved')
          ->whereIn('sectorId', $groupedSectorIds)
          ->get();

      // Iterate over meals to calculate counts
      foreach ($meals as $meal) {
          $arr = json_decode($meal->mealDetails, true);

          if (!$arr) $arr = [];

          foreach ($arr as $item) {
              $employeeId = $item['employeeId'];

              // Check the facility based on employee and sector
              $facility = EmployeeFacility::query()
                  ->where('employeeId', $employeeId)
                  ->first();

              // Ensure the facility belongs to the correct sector and is not an outsider
              if ($facility && in_array($facility->sectorId, $groupedSectorIds) && (!isset($item['outside']) || $item['outside'] != 1)) {
                  $insiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
              }
          }
      }

      // Calculate meal counts
      foreach ($meals as $meal) {
          $mealCount += $meal->bTotal + $meal->lTotal + $meal->dTotal;
          $guestMealCount += $meal->guestBTotal + $meal->guestLTotal + $meal->guestDTotal;
          $otherMealsCount += $meal->otherMealsCount;
      }

      // Calculate costs
      $guestMealCost = $guestMealCount * $GUEST_MEAL_COST;
      $otherMealsCost = round($otherMealsCount * $OTHER_MEAL_COST, 2);
      // Return the meal counts and costs
      return [
          'mealCount' => $insiderCount,  // Insider meal count
          'guestCount' => $guestMealCount,
          'otherMealsCount' => $otherMealsCount,
          'guestCost' => $guestMealCost,
          'otherMealsCost' => $otherMealsCost
      ];
  }


  public function countMealsCost($groupedSectorIds, $start, $end, $month)
  {
      // Adjust the start and end dates based on the month, if provided
      if ($month) {
          $date = Carbon::parse($month);
          $start = $date->startOfMonth()->format('Y-m-d');
          $end = $date->endOfMonth()->format('Y-m-d');
      }

      $mealCount = 0;
      $guestMealCount = 0;
      $otherMealsCount = 0;
      $insiderCount = 0;

      // Cost constants
      $GUEST_MEAL_COST = 80;
      $OTHER_MEAL_COST = 35;

      // Query for the relevant sectors
      $meals = Meal::query()
          ->whereBetween('mDate', [$start, $end])
          ->where('status', 'approved')
          ->whereIn('sectorId', $groupedSectorIds)
          ->get();

      // Iterate over meals to calculate counts
      foreach ($meals as $meal) {
          $arr = json_decode($meal->mealDetails, true);

          if (!$arr) $arr = [];

          foreach ($arr as $item) {
              $employeeId = $item['employeeId'];

              // Check the facility based on employee and sector
              $facility = EmployeeFacility::query()
                  ->where('employeeId', $employeeId)
                  ->first();

              // Ensure the facility belongs to the correct sector and is not an outsider
              if ($facility && in_array($facility->sectorId, $groupedSectorIds) && (!isset($item['outside']) || $item['outside'] != 1)) {
                  $insiderCount += $item['breakfast'] + $item['lunch'] + $item['dinner'];
              }
          }
      }

      // Calculate meal counts
      foreach ($meals as $meal) {
          $mealCount += $meal->bTotal + $meal->lTotal + $meal->dTotal;
          $guestMealCount += $meal->guestBTotal + $meal->guestLTotal + $meal->guestDTotal;
          $otherMealsCount += $meal->otherMealsCount;
      }

      // Calculate costs
      $guestMealCost = $guestMealCount * $GUEST_MEAL_COST;
      $otherMealsCost = round($otherMealsCount * $OTHER_MEAL_COST, 2);

      // Return the meal counts and costs
      return [
          'mealCount' => $insiderCount,  // Insider meal count
          'guestCount' => $guestMealCount,
          'otherMealsCount' => $otherMealsCount,
          'guestCost' => $guestMealCost,
          'otherMealsCost' => $otherMealsCost
      ];
  }

  public function getBazarCostSummary($groupedSectorIds, $start, $end, $month)
  {
    $bazars = Bazar::query()
      ->where('sectorId', $groupedSectorIds)
      ->whereBetween('bDate', [$start, $end])
      ->where('status', 'approved')
      ->get();

    $bazarCost = 0;

    foreach($bazars as $bazar) {
      $bazarCost += $bazar->totalAmount;
    }

    return $bazarCost;
  }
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

        // Step 1: Fetch meals
        $query = Meal::query()
            ->where('sectorId', $sectorId)
            ->whereBetween('mDate', [$start, $end])
            ->whereIn('status', ['approved', 'Approved'])
            ->orderBy('mDate', 'asc');

        // Limit for safe debug
        // $query->limit(100);

        $meals = $query->get();

        // Debug Step 1: Meals loaded
        // dd([
        //     'step' => 'Fetched meals',
        //     'count' => $meals->count(),
        //     'sample' => $meals->take(1)->toArray(),
        // ]);

        $employeesMap = [];


        foreach ($meals as $meal) {
            $date = $meal->mDate;
            $details = json_decode($meal->mealDetails, true);
            if (!$details) continue;

            foreach ($details as $detail) {
                $employeeId = (string) $detail['employeeId'];
                $empName = $detail['empName'] ?? 'N/A';
                $empId = (string) ($detail['empId'] ?? null);

                $breakfast = (int) $detail['breakfast'];
                $lunch = (int) $detail['lunch'];
                $dinner = (int) $detail['dinner'];
                $totalMeals = $breakfast + $lunch + $dinner;

                // Call function (this may be slow in loop if data is large)
                // $otherSectorMeals = $this->otherSectorMealCount($employeeId, $sectorId, $start, $end);

                $insider = EmployeeFacility::query()
                    ->where('employeeId', $employeeId)
                    ->where('sectorId', $sectorId)
                    ->exists();


                // Optional: store in employeesMap if needed
                if (!isset($employeesMap[$employeeId])) {
                    $employeesMap[$employeeId] = [
                        'employeeId' => $employeeId,
                        'empName' => $empName,
                        'empId' => $empId,
                        'counts' => [
                            $date => $totalMeals
                        ],
                        // 'otherSectorMeals' => $otherSectorMeals,
                        'outsider' => !$insider
                    ];
                } else {
                    $employeesMap[$employeeId]['counts'][$date] = $totalMeals;
                }
            }
        }

        return $employeesMap;

    } catch (\Exception $e) {
        // An empty catch here made a malformed mealDetails row (or a DB error)
        // look like "no meals for this month" and silently zeroed the cost
        // report. Let the caller's error path report it.
        \Log::error('meal.employee_map_failed', ['message' => $e->getMessage()]);
        throw $e;
    }
}
  //////////////////meal cost summary//////////////////////////////
//////////////////////////////////////////////////////////////////

  public function getMealCostByEmployee($month, $sectorId)
  {
    set_time_limit(400);

      try {
          // Debug input values
        //   dd($month, $sectorId);

          $date = Carbon::parse($month);
          $start = $date->startOfMonth()->format('Y-m-d');
          $end = $date->endOfMonth()->format('Y-m-d');

        // Step 1: Fetch all meals from current month & sector
    $meals = Meal::query()
    ->whereBetween('mDate', [$start, $end])
    ->where('sectorId', $sectorId)
    ->where('status', 'approved')
    ->select('mealDetails', 'mDate')
    ->get();

// Step 2: Flatten all employeeIds in this dataset
$allEmployeeIds = [];
foreach ($meals as $meal) {
    $details = json_decode($meal->mealDetails, true);
    if (!is_array($details)) continue;
    foreach ($details as $d) {
        $allEmployeeIds[] = (string)$d['employeeId'];
    }
}

$allEmployeeIds = array_unique($allEmployeeIds);

// Step 3: Bulk load insider map (for faster lookup)
$insiderMap = EmployeeFacility::query()
    ->whereIn('employeeId', $allEmployeeIds)
    ->where('sectorId', $sectorId)
    ->pluck('employeeId')
    ->flip(); // Makes lookup fast using isset()

// Step 4: Optional - pre-load other sector meals in one pass
$otherSectorMealsMap = [];
foreach ($allEmployeeIds as $empId) {
    $otherMeals = $this->otherSectorMealCostCount($empId, $sectorId, $start, $end);
    $otherSectorMealsMap[$empId] = $otherMeals;
}

// Step 5: Build result
$employeesMap = [];

foreach ($meals as $meal) {
    $date = $meal->mDate;
    $details = json_decode($meal->mealDetails, true);

    if (!is_array($details)) continue;

    foreach ($details as $detail) {
        $employeeId = (string)$detail['employeeId'];
        $b = (int)($detail['breakfast'] ?? 0);
        $l = (int)($detail['lunch'] ?? 0);
        $d = (int)($detail['dinner'] ?? 0);
        $dailyTotal = $b + $l + $d;

        if (!isset($employeesMap[$employeeId])) {
            $employeesMap[$employeeId] = [
                'employeeId' => $employeeId,
                'empName' => $detail['empName'],
                'empId' => $detail['empId'],
                'counts' => [$date => $dailyTotal],
                'totalMeals' => $dailyTotal,
                'otherSectorMeals' => $otherSectorMealsMap[$employeeId] ?? ['employeeId' => $employeeId, 'totalMeals' => 0],
                'outsider' => !isset($insiderMap[$employeeId]),
            ];
        } else {
            $employeesMap[$employeeId]['counts'][$date] = $dailyTotal;
            $employeesMap[$employeeId]['totalMeals'] += $dailyTotal;
        }
    }
}

// Add cost only once
$cookMealService = new \App\Services\Payroll\MealService();
$avgCost = round($cookMealService->calculateCookTotal($month, $sectorId)['avgallCost'], 2);

foreach ($employeesMap as &$emp) {
    $emp['avgCost'] = $avgCost;
}

return $employeesMap;
      } catch (\Exception $e) {
          // Log or debug the exception
        //   dd($e->getMessage());
          throw $e;
      }
  }

  public function otherSectorMealCostCount99999($employeeId, $sectorId, $start, $end)
  {
     $meals = Meal::query()
     ->whereBetween('mDate', [$start, $end])
     ->where('status', ['approved', 'Approved'])
     ->where('mealDetails', 'LIKE', '%"employeeId":' . '"' . $employeeId . '"' . '%')
     ->where('sectorId', '!=', $sectorId)
     ->orderBy('mDate', 'asc')
     ->get();

 $totalCount = 0;
 $unitId = null;
 foreach ($meals as $meal) {
     $details = json_decode($meal->mealDetails, true);

     $target = null;
     foreach ($details as $detail) {
         if (intval($detail['employeeId']) == $employeeId) {
             $target = $detail;
             $target['sectorId'] = $meal->sectorId; // Add sectorId to the target

             $unitId = $meal->unitId; // Capture the unitId from the meal


         }
     }

     if ($target) {
         $sum = $target['breakfast'] + $target['lunch'] + $target['dinner'];
         $totalCount += $sum;
     }
 }

 return [
     'employeeId' => $employeeId,
     'unitId' => $unitId,
     'totalMeals' => $totalCount
 ];
  }


  public function otherSectorMealCostCount($employeeId, $sectorId, $start, $end)
  {
    $totalCount = 0;

    Meal::query()
        ->select('mealDetails')
        ->whereBetween('mDate', [$start, $end])
        ->where('sectorId', '!=', $sectorId)
        ->whereIn('status', ['approved', 'Approved'])
        ->where('mealDetails', 'LIKE', '%"employeeId":"' . $employeeId . '"%')
        ->chunk(200, function ($meals) use (&$totalCount, $employeeId) {
            foreach ($meals as $meal) {
                $details = json_decode($meal->mealDetails, true);
                if (!is_array($details)) continue;

                foreach ($details as $detail) {
                    if ((string)$detail['employeeId'] === (string)$employeeId) {
                        $b = isset($detail['breakfast']) ? (int)$detail['breakfast'] : 0;
                        $l = isset($detail['lunch']) ? (int)$detail['lunch'] : 0;
                        $d = isset($detail['dinner']) ? (int)$detail['dinner'] : 0;
                        $totalCount += ($b + $l + $d);
                        break;
                    }
                }
            }
        });

    return [
        'employeeId' => $employeeId,
        'totalMeals' => $totalCount,
    ];
  }



  private function otherSectorMealCostCountTotal($employeeId, $sectorId, $start, $end)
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
      $totalCost = 0; // To accumulate the sum of cost values for sector IDs

      foreach ($meals as $meal) {
          $details = json_decode($meal->mealDetails, true);

          foreach ($details as $detail) {
              if (intval($detail['employeeId']) == $employeeId) {
                  $sectorName = Sector::find($meal->sectorId)->name ?? 'Unknown Sector';
                  $totalMeals = $detail['breakfast'] + $detail['lunch'] + $detail['dinner'];

                  // Accumulate meal counts for each sector by name
                  if (isset($sectorMeals[$sectorName])) {
                      $sectorMeals[$sectorName] += $totalMeals;
                  } else {
                      $sectorMeals[$sectorName] = $totalMeals;
                  }

                  // Calculate the total cost for the current sector by its ID
                  $sectorCost = $totalMeals * 10;

                  // Accumulate costs with sector ID as the key
                  if (isset($sectorMeals[$meal->sectorId])) {
                      $sectorMeals[$meal->sectorId] += $sectorCost;
                  } else {
                      $sectorMeals[$meal->sectorId] = $sectorCost;
                  }

                  $totalOtherSectorMeals += $totalMeals;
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
          'totalMeals' => $totalOtherSectorMeals,
          'sectorMeals' => $sectorMeals,
          'totalCost' => $totalCost,
      ];
  }


  public function otherSectorMealCount($employeeId, $sectorId, $start, $end)
  {
      // Step 1: Show incoming parameters
    //   dd([
    //       'step' => 'Input parameters',
    //       'employeeId' => $employeeId,
    //       'sectorId' => $sectorId,
    //       'startDate' => $start,
    //       'endDate' => $end
    //   ]);

      // Step 2: Fetch other sector meals
      $meals = Meal::query()
          ->whereBetween('mDate', [$start, $end])
          ->whereIn('status', ['approved', 'Approved'])
          ->where('mealDetails', 'LIKE', '%"employeeId":"' . $employeeId . '"%')
          ->where('sectorId', '!=', $sectorId)
          ->orderBy('mDate', 'asc')
          ->get();

    //   dd([
    //       'step' => 'Fetched meals from other sectors',
    //       'totalMealsFound' => $meals->count(),
    //       'sampleMeal' => $meals->first()?->toArray(),
    //   ]);

    //   $totalCount = 0;
    //   $matchedMeals = [];

    //   foreach ($meals as $meal) {
    //       $details = json_decode($meal->mealDetails, true);
    //       $target = null;

    //       foreach ($details as $detail) {
    //           if ((string) $detail['employeeId'] === (string) $employeeId) {
    //               $target = $detail;

    //               $sum = (int) $target['breakfast'] + (int) $target['lunch'] + (int) $target['dinner'];
    //               $totalCount += $sum;

    //               $matchedMeals[] = [
    //                   'mealId' => $meal->id,
    //                   'date' => $meal->mDate,
    //                   'breakfast' => $target['breakfast'],
    //                   'lunch' => $target['lunch'],
    //                   'dinner' => $target['dinner'],
    //                   'sum' => $sum
    //               ];
    //           }
    //       }
    //   }
    $totalCount = 0;
    $matchedMeals = [];

    foreach ($meals as $meal) {
        $details = json_decode($meal->mealDetails, true);
        if (!$details || !is_array($details)) continue;

        foreach ($details as $detail) {
            // Normalize employeeId as string for comparison
            if ((string) $detail['employeeId'] === (string) $employeeId) {
                // Normalize all meal counts to integers
                $breakfast = (int) $detail['breakfast'];
                $lunch     = (int) $detail['lunch'];
                $dinner    = (int) $detail['dinner'];
                $sum       = $breakfast + $lunch + $dinner;

                $totalCount += $sum;

                $matchedMeals[] = [
                    'mealId'    => $meal->id,
                    'date'      => $meal->mDate,
                    'employeeId' => (string) $detail['employeeId'], // normalized as string
                    'empId'     => (string) $detail['empId'] ?? null,
                    'empName'   => $detail['empName'] ?? '',
                    'breakfast' => $breakfast,
                    'lunch'     => $lunch,
                    'dinner'    => $dinner,
                    'sum'       => $sum,
                ];
            }
        }
    }

      // Final DD output

      return $totalCount;
  }

//   public function employeeMealTrack($employeeId, $start, $end)
//   {
//     try {
//       // Query meals with the LIKE expression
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
public function countOutsiderMealsCost($groupedSectorIds, $start, $end) {
    $meals = Meal::query()
      ->where('sectorId', $groupedSectorIds)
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
  public function countOutsiderMeals($sectorId, $start, $end) {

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
        // $avgMealCost = $this->getAverageMealCost($month, $groupedSectorIds);
        $outsiderCount = $this->countOutsideMealstotal($meals);

    } else {
        // Query for an individual sector
        $meals = Meal::query()
            ->whereBetween('mDate', [$start, $end])
            ->where('status', 'approved')
            ->where('sectorId', $sectorId)
            ->get();
     $outsiderCount = $this->countOutsideMealstotal($meals);

        // Calculate the average meal cost for the individual sector
        // $avgMealCost = $this->getAverageMealCost($month, $sectorId);
    }
// dd( $outsiderCount);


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
