<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Employee;

class EmployeesTableSeeder extends Seeder
{
    public function run()
    {
        // Using the factory to create 500 entries
        Employee::factory(100)->create();
    }
}

