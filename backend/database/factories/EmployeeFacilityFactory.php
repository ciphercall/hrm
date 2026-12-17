<?php

namespace Database\Factories;

use App\Models\EmployeeFacility;
use Illuminate\Database\Eloquent\Factories\Factory;

class EmployeeFacilityFactory extends Factory
{
    protected $model = EmployeeFacility::class;
    private static $empIdCounter = 1;
    public function definition()
    {
        $empId =self::$empIdCounter++;
        return [
            'employeeId' => $empId,
            'employeeType' => $this->faker->randomElement(['Full Time', 'Part Time']),
            'sectorId' => $this->faker->randomElement([1, 2, 3, 5, ]),
            'designationId' => $this->faker->randomElement([1, 2, 3, 4]),
            'shiftId' =>  $this->faker->randomElement([1, 2, 3, 4, 5 ]),
            'fDate' => now(),
            'jDate' => now(),
            'mobileBill' => rand(0, 1) ? 'Yes' : 'No',
            'probationPeriod' => $this->faker->randomElement(['Yes', 'No']),
            'sGross' => rand(40000, 80000),
            'basics' => rand(20000, 40000),
            'houses' => rand(1000, 5000),
            'medicals' => rand(500, 2000),
            'foods' => rand(1000, 5000),
            'tLeave' => '7',
            'mess' => $this->faker->randomElement(['Yes', 'No']),
            'quarter' => $this->faker->randomElement(['Yes', 'No']),
            'serviceBill' =>  rand(1000, 5000),
            'loanF' => $this->faker->randomElement(['Yes', 'No']),
            'tax' => rand(1000, 5000),
            'others' => rand(500, 2000),
            'othersPayable' =>rand(500, 2000),
            'crBy' => '1',
            'appBy' => '1',
            'note' => 'Employee facilities details for Employee ' . $empId,
            'status' =>  'approved',
        ];
    }
}
