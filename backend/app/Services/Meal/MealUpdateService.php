<?php

namespace App\Services\Meal;

use App\Models\Employee;
use App\Models\Meal;

class MealUpdateService {
  public function trackWithRange($from, $to, $employeeId, $sectorId) {
    $meals = Meal::query()
      ->whereBetween('mDate', [$from, $to])
      ->where('sectorId', $sectorId)
      ->where('status', 'approved')
      ->orderBy('mDate', 'ASC')
      ->get();

    $collection = [];

    foreach ($meals as $meal) {
      $mealDataArr = json_decode($meal->mealDetails, true);
      if(!$mealDataArr) $mealDataArr = [];

      // dd($mealDataArr);

      $breakfast = 0;
      $lunch = 0;
      $dinner = 0;

      foreach ($mealDataArr as $individualMealInfo) {
        if ($individualMealInfo['employeeId'] == $employeeId) {
          $breakfast = intval($individualMealInfo['breakfast']);
          $lunch = intval($individualMealInfo['lunch']);
          $dinner = intval($individualMealInfo['dinner']);
        }
      }

      $temp = [
        'mealId' => $meal->id,
        'date' => $meal->mDate,
        'breakfast' => $breakfast,
        'lunch' => $lunch,
        'dinner' => $dinner
      ];

      $collection[] = $temp;
    }

    return $collection;
  }

//   public function updateMeal($payload, $employeeId) {
//     // payload: Array<{ mealId, breakfast, lunch, dinner }>

//     $employee = Employee::find($employeeId);

//     $empName = $employee->first_name . " " . $employee->last_name .  "(".$employee->emp_id.")";
//     $empId = $employee->emp_id;

//     foreach($payload as $item) {
//       $mealId = $item['mealId'];
//       $breakfast = $item['breakfast'];
//       $lunch = $item['lunch'];
//       $dinner = $item['dinner'];

//       // Get meal record
//       $meal = Meal::find($mealId);
//       $mealDetailsJSON = json_decode($meal->mealDetails, true);

//       // loop over it
//       $didUpdate = false;
//       foreach ($mealDetailsJSON as $index => $mealInfo) {
//         if ($mealInfo['employeeId'] == $employeeId) {
//           $mealDetailsJSON[$index]['breakfast'] = $breakfast;
//           $mealDetailsJSON[$index]['lunch'] = $lunch;
//           $mealDetailsJSON[$index]['dinner'] = $dinner;
//           $didUpdate = true;
//         }
//       }

//       if(!$didUpdate) {
//         $mealDetailsJSON[] = [
//           'empId' => $empId,
//           'empName' => $empName,
//           'employeeId' => $employeeId,
//           'breakfast' => $breakfast,
//           'lunch' => $lunch,
//           'dinner' => $dinner,
//           'note' => ''
//         ];
//       }

//       $sum = 0;
//       foreach($mealDetailsJSON as $mealInfo) {
//         $sum += intval($mealInfo['breakfast'])
//         + intval($mealInfo['lunch'])
//         + intval($mealInfo['dinner']);
//       }

//       $meal->mealDetails = json_encode($mealDetailsJSON);
//       $meal->save();
//     }
//   }
public function updateMeal($payload, $employeeId) {
    // payload: Array<{ mealId, breakfast, lunch, dinner }>
    $employee = Employee::find($employeeId);
    if (!$employee) {
        // Handle case where employee is not found
        throw new \Exception('Employee not found');
    }
    $empId = $employee->emp_id;

    $empName = $employee->first_name . " " . $employee->last_name . " (" . $empId . ")";

    foreach ($payload as $item) {
        $mealId = $item['mealId'];
        $breakfast = $item['breakfast'];
        $lunch = $item['lunch'];
        $dinner = $item['dinner'];

        // Get meal record
        $meal = Meal::find($mealId);
        if (!$meal) {
            // Handle case where meal is not found
            continue;
        }

        $mealDetailsJSON = json_decode($meal->mealDetails, true);
        $didUpdate = false;

        // Update existing employee meal details
        foreach ($mealDetailsJSON as &$mealInfo) {
            if ($mealInfo['employeeId'] == $employeeId) {
                $mealInfo['empName'] = $empName;

                $mealInfo['breakfast'] = $breakfast;
                $mealInfo['lunch'] = $lunch;
                $mealInfo['dinner'] = $dinner;
                $didUpdate = true;
                break; // Break the loop once the update is done
            }
        }

        // Add new employee meal details if not found
        if (!$didUpdate) {
            $mealDetailsJSON[] = [
                'empId' => $empId,
                'empName' => $empName,
                'employeeId' => $employeeId,
                'breakfast' => $breakfast,
                'lunch' => $lunch,
                'dinner' => $dinner,
                'note' => ''
            ];
        }

        // Calculate the total meals count
        $sum = array_reduce($mealDetailsJSON, function ($carry, $mealInfo) {
            return $carry + intval($mealInfo['breakfast']) + intval($mealInfo['lunch']) + intval($mealInfo['dinner']);
        }, 0);

        // Update meal details
        $meal->mealDetails = json_encode($mealDetailsJSON);
        $meal->save();
    }
}

}

