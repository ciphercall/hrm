<?php
namespace Database\Factories;

use App\Models\Employee;
use Illuminate\Database\Eloquent\Factories\Factory;

class EmployeeFactory extends Factory
{
    protected $model = Employee::class;
    private static $empIdCounter = 1;
    public function definition()
    {
        $empId = 'emp-' . self::$empIdCounter++;
        return [
            'emp_id' =>  $empId,
            'first_name' => $this->faker->firstName,
            'last_name' => $this->faker->lastName,

            'doj' => $this->faker->date,
            'image' => $this->faker->imageUrl(),
            'email' => $this->faker->unique()->safeEmail,
            'phone_number' => $this->faker->phoneNumber,
            'family_number' => $this->faker->phoneNumber,
            'nid' => $this->faker->ean13,
            'passport' => $this->faker->ean13,
            'dob' => $this->faker->date,
            'gender' => $this->faker->randomElement(['male', 'female']),
            'marital_status' => $this->faker->randomElement(['single', 'married']),
            'blood_group' => $this->faker->randomElement(['A+', 'B+', 'AB+', 'O+', 'A-', 'B-', 'AB-', 'O-']),
            'permanent_address' => $this->faker->address,
            'current_address' => $this->faker->address,
            'bank_details' => $this->faker->bankAccountNumber,
            'status' =>  'approved',
        ];
    }
}