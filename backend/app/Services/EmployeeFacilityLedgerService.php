<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\Company;
use App\Models\Sector;
use App\Models\Designation;
use App\Models\Department;
use App\Models\EmployeeFacilityLedger;
use App\Models\Shift;
use Carbon\Carbon;

class EmployeeFacilityLedgerService
{
  public function processLedger($facilityLedgers)
  {
    $LIST_INDEX = $this->getLists();

    $resultList = [];

    foreach ($facilityLedgers as $ledger) {
      $facilityDetails = json_decode($ledger->facilityDetails, true);

      $ledgerId = $facilityDetails['id'];

      $companyId = (string)$facilityDetails['companyId'];
      $companyName = isset($companyId) && isset($LIST_INDEX['companies'][$companyId]) ? $LIST_INDEX['companies'][$companyId] : null;

      $sectorId = (string)$facilityDetails['sectorId'];
      $sectorName = isset($sectorId) && isset($LIST_INDEX['sectors'][$sectorId]) ? $LIST_INDEX['sectors'][$sectorId] : null;

      $designationId = (string)$facilityDetails['designationId'];
      $designationName = isset($designationId) && isset($LIST_INDEX['designations'][$designationId]) ? $LIST_INDEX['designations'][$designationId] : null;

      $departmentId = (string)$facilityDetails['departmentId'];
      $departmentName = isset($departmentId) && isset($LIST_INDEX['departments'][$departmentId]) ? $LIST_INDEX['departments'][$departmentId] : null;

      $shiftId = (string)$facilityDetails['shiftId'];
      $shiftName = isset($shiftId) && isset($LIST_INDEX['shifts'][$shiftId]) ? $LIST_INDEX['shifts'][$shiftId] : null;


      $employeeId = $ledger->employeeId;
      // Get the Employee name with the id
      $employee = Employee::where('id', $employeeId)->select('first_name', 'last_name', 'emp_id')->first();
      $employeeNameID = $employee ? $employee->first_name . ' ' . $employee->last_name . ' (' .$employee->emp_id.')' : '';

      // Combine the facilityDetails with the names and add populate the resultList array
      $retrievedData = [
        'companyName' => $companyName,
        'sectorName' => $sectorName,
        'designationName' => $designationName,
        'departmentName' => $departmentName,
        'shiftName' => $shiftName,
        'employee' => $employee
      ];

      $newDetails = array_merge($retrievedData, $facilityDetails);
      $ledger->facilityDetails = $newDetails;
      $ledger->employeeNameID = $employeeNameID;
      $resultList[] = $ledger;
    }

    // return a new list with the processed information in it
    return $resultList;
  }

  private function getLists()
  {
    $lists = [
      'companies' => [],
      'sectors' => [],
      'designations' => [],
      'departments' => [],
      'shifts' => []
    ];

    // Assuming you have models for each entity
    $lists['companies'] = Company::pluck('nameEn', 'id')->toArray();
    $lists['sectors'] = Sector::pluck('name', 'id')->toArray();
    $lists['designations'] = Designation::pluck('name', 'id')->toArray();
    $lists['departments'] = Department::pluck('name', 'id')->toArray();
    $lists['shifts'] = Shift::pluck('shiftName', 'id')->toArray();

    return $lists;
  }

  public function filterQuery($startDate, $endDate, $employeeId)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->addDay()->format('Y-m-d');
    // build query here with the parameters
    $query = EmployeeFacilityLedger::query();

    $startDate = $startDate ? $startDate : $oneYearAgo;
    $endDate = $endDate ? Carbon::parse($endDate)->addDay()->format('Y-m-d') : $today;

    $query->whereBetween('created_at', [$startDate, $endDate]);

    // How can sectorId work here?
    // !is_null($sectorId) ? $query->where('sectorId', $sectorId) : null;

    $employeeId ? $query->where('employeeId', $employeeId) : null;

    return $query;
  }
}
