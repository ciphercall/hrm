<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\EmployeeFacility;
class EmployeeFacilityTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        EmployeeFacility::factory(100)->create();

    }
}
