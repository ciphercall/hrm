<?php

namespace App\Services\Payroll;

use App\Http\Resources\PayrollResource;
use App\Models\Payroll;
use App\Models\Sector;
use App\Models\EmployeeFacility;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class PayrollReadService
{

//   public function payrollSummary()
//   {
//     // $sums = DB::table('payrolls')
//     //   ->groupBy('sectorId', 'month')
//     //   ->select(
//     //     'sectorId',
//     //     'month',
//       $sums = DB::table('payrolls')
//         ->join('sectors', 'payrolls.sectorId', '=', 'sectors.id')
//         ->groupBy('payrolls.sectorId', 'sectors.name', 'payrolls.month')
//         ->select(
//         'payrolls.sectorId',
//         'sectors.name as sectorName',
//         'payrolls.month',
//         DB::raw('SUM(houses) as total_houses'),
//         DB::raw('SUM(basics) as total_basics'),
//         DB::raw('SUM(medicals) as total_medicals'),
//         DB::raw('SUM(foods) as total_foods'),
//         DB::raw('SUM(sGross) as total_sGross'),
//         DB::raw('SUM(absenceDeduction) as total_absenceDeduction'),
//         DB::raw('SUM(providentFund) as total_providentFund'),
//         DB::raw('SUM(serviceBill) as total_serviceBill'),
//         DB::raw('SUM(loan) as total_loan'),
//         DB::raw('SUM(tax) as total_tax'),
//         DB::raw('SUM(punishment) as total_punishment'),
//         DB::raw('SUM(mess) as total_mess'),
//         DB::raw('SUM(messDeposit) as total_messDeposit'),
//         DB::raw('SUM(others) as total_others'),
//         DB::raw('SUM(adjustment) as total_adjustment'),
//         DB::raw('SUM(othersPayable) as total_othersPayable'),
//         DB::raw('SUM(netSalary) as total_netSalary'),
//         DB::raw('SUM(netPay) as total_netPay'),
//         DB::raw('SUM(netReceivable) as total_netReceivable')
//       )
//       ->get();

//     return $sums;
//   }
use SectorFilter; // Use the SectorFilter trait

public function payrollSummaryOLD($month, $sectorId)
{
    // Initialize the query with necessary joins and groupings
    $query = DB::table('payrolls')
        ->join('sectors', 'payrolls.sectorId', '=', 'sectors.id')
        ->groupBy('payrolls.sectorId', 'sectors.name', 'payrolls.month')
        ->select(
            'payrolls.sectorId',
            'sectors.name as sectorName',
            'payrolls.month',
            DB::raw('SUM(houses) as total_houses'),
            DB::raw('SUM(basics) as total_basics'),
            DB::raw('SUM(medicals) as total_medicals'),
            DB::raw('SUM(foods) as total_foods'),
            DB::raw('SUM(sGross) as total_sGross'),
            DB::raw('SUM(absenceDeduction) as total_absenceDeduction'),
            DB::raw('SUM(providentFund) as total_providentFund'),
            DB::raw('SUM(serviceBill) as total_serviceBill'),
            DB::raw('SUM(loan) as total_loan'),
            DB::raw('SUM(tax) as total_tax'),
            DB::raw('SUM(punishment) as total_punishment'),
            DB::raw('SUM(mess) as total_mess'),
            DB::raw('SUM(messDeposit) as total_messDeposit'),
            DB::raw('SUM(others) as total_others'),
            DB::raw('SUM(adjustment) as total_adjustment'),
            DB::raw('SUM(othersPayable) as total_othersPayable'),
            DB::raw('SUM(netSalary) as total_netSalary'),
            DB::raw('SUM(netPay) as total_netPay'),
            DB::raw('SUM(netReceivable) as total_netReceivable')
        );

    // Apply sector filter
    $query = $this->applySectorFilter($query, 'payrolls.sectorId');

    // Apply filters if provided
    if ($month) {
        $query->where('payrolls.month', $month);
    }

    if ($sectorId) {
        $query->where('payrolls.sectorId', $sectorId);
    }

    // Execute the query and get the results
    $sums = $query->get();

    return $sums;
}

public function payrollSummary00($month = null, $sectorId = null, $year = null)
{
    $query = DB::table('payrolls')
        ->join('sectors', 'payrolls.sectorId', '=', 'sectors.id')
        ->groupBy('payrolls.sectorId', 'sectors.name', 'payrolls.month')
        ->select(
            'payrolls.sectorId',
            'sectors.name as sectorName',
            'payrolls.month',
            DB::raw('SUM(houses) as total_houses'),
            DB::raw('SUM(basics) as total_basics'),
            DB::raw('SUM(medicals) as total_medicals'),
            DB::raw('SUM(foods) as total_foods'),
            DB::raw('SUM(sGross) as total_sGross'),
            DB::raw('SUM(absenceDeduction) as total_absenceDeduction'),
            DB::raw('SUM(providentFund) as total_providentFund'),
            DB::raw('SUM(serviceBill) as total_serviceBill'),
            DB::raw('SUM(loan) as total_loan'),
            DB::raw('SUM(tax) as total_tax'),
            DB::raw('SUM(punishment) as total_punishment'),
            DB::raw('SUM(mess) as total_mess'),
            DB::raw('SUM(messDeposit) as total_messDeposit'),
            DB::raw('SUM(others) as total_others'),
            DB::raw('SUM(adjustment) as total_adjustment'),
            DB::raw('SUM(othersPayable) as total_othersPayable'),
            DB::raw('SUM(netSalary) as total_netSalary'),
            DB::raw('SUM(netPay) as total_netPay'),
            DB::raw('SUM(netReceivable) as total_netReceivable')
        );

    // ✅ keep your existing scope filter
    $query = $this->applySectorFilter($query, 'payrolls.sectorId');

    // ✅ keep sectorId filter
    if (!empty($sectorId)) {
        $query->where('payrolls.sectorId', (int)$sectorId);
    }

    // ✅ If month given: return that month (previous years allowed)
    if (!empty($month)) {
        $monthStr = trim((string)$month);

        // normalize "YYYY-M" -> "YYYY-MM"
        if (preg_match('/^\d{4}-\d{1,2}$/', $monthStr)) {
            $monthStr = Carbon::createFromFormat('Y-n', $monthStr)->format('Y-m');
        }

        $query->where('payrolls.month', $monthStr);
    }
    // ✅ If only year given: full year
    elseif (!empty($year)) {
        $y = (int)$year;
        $query->whereBetween('payrolls.month', [
            Carbon::create($y, 1, 1)->format('Y-m'),
            Carbon::create($y, 12, 1)->format('Y-m'),
        ]);
    }
    // ✅ Default: last 12 months (current month included)
    else {
        $end   = now()->startOfMonth();
        $start = $end->copy()->subMonths(14);

        $query->whereBetween('payrolls.month', [
            $start->format('Y-m'),
            $end->format('Y-m'),
        ]);
    }

    // ✅ ORDER like screenshot: sector grouped + month sorted correctly (handles 2024-7, 2025-2 etc)
    $driver = DB::connection()->getDriverName();

    $query->orderBy('sectors.name', 'asc');

    if ($driver === 'mysql') {
        // month stored like "2024-7" or "2024-10" => use %c for non-zero padded month
        $query->orderByRaw("STR_TO_DATE(CONCAT(payrolls.month,'-01'), '%Y-%c-%d') ASC");
    } elseif ($driver === 'pgsql') {
        // Postgres: accepts non-padded month using FMMM
        $query->orderByRaw("to_date(payrolls.month || '-01', 'YYYY-FMMM-DD') ASC");
    } else {
        // fallback
        $query->orderBy('payrolls.month', 'asc');
    }

    $rows = $query->get();

    // ✅ Add serial like screenshot (SL)
    $rows->transform(function ($r, $i) {
        $r->sl = $i + 1;
        return $r;
    });

    return $rows;
}

public function payrollSummary290326($month = null, $sectorId = null, $year = null)
{
    // MySQL/MariaDB month parse expression (handles 2026-1 and 2026-01)
    $monthDateExpr = "STR_TO_DATE(CONCAT(payrolls.month,'-01'), '%Y-%c-%d')";
    $monthNormExpr = "DATE_FORMAT($monthDateExpr, '%Y-%m')";

    $query = DB::table('payrolls')
        ->join('sectors', 'payrolls.sectorId', '=', 'sectors.id')
        ->selectRaw("
            payrolls.sectorId,
            sectors.name as sectorName,
            $monthNormExpr as month,
            SUM(houses) as total_houses,
            SUM(basics) as total_basics,
            SUM(medicals) as total_medicals,
            SUM(foods) as total_foods,
            SUM(sGross) as total_sGross,
            SUM(absenceDeduction) as total_absenceDeduction,
            SUM(providentFund) as total_providentFund,
            SUM(serviceBill) as total_serviceBill,
            SUM(loan) as total_loan,
            SUM(tax) as total_tax,
            SUM(punishment) as total_punishment,
            SUM(mess) as total_mess,
            SUM(messDeposit) as total_messDeposit,
            SUM(others) as total_others,
            SUM(adjustment) as total_adjustment,
            SUM(othersPayable) as total_othersPayable,
            SUM(netSalary) as total_netSalary,
            SUM(netPay) as total_netPay,
            SUM(netReceivable) as total_netReceivable
        ");

    // your existing scope filter
    $query = $this->applySectorFilter($query, 'payrolls.sectorId');

    if (!empty($sectorId)) {
        $query->where('payrolls.sectorId', (int)$sectorId);
    }

    // month filter
    if (!empty($month)) {
        $monthStr = trim((string)$month);

        // if month sent like "1" and year exists => "2026-1"
        if (preg_match('/^\d{1,2}$/', $monthStr) && !empty($year)) {
            $monthStr = ((int)$year) . '-' . ((int)$monthStr);
        }

        // supports 2026-1 / 2026-01
        if (preg_match('/^\d{4}-\d{1,2}$/', $monthStr)) {
            $target = Carbon::createFromFormat('Y-n', $monthStr)->format('Y-m-01');
            $query->whereRaw("$monthDateExpr = ?", [$target]);
        } else {
            // fallback exact
            $query->where('payrolls.month', $monthStr);
        }
    }
    // year filter
    elseif (!empty($year)) {
        $y = (int)$year;
        $query->whereRaw("$monthDateExpr BETWEEN ? AND ?", [
            Carbon::create($y, 1, 1)->format('Y-m-d'),
            Carbon::create($y, 12, 1)->format('Y-m-d'),
        ]);
    }
    // default: last 15 months
    else {
        $end   = now()->startOfMonth();
        $start = $end->copy()->subMonths(13); // 15 months total

        $query->whereRaw("$monthDateExpr BETWEEN ? AND ?", [
            $start->format('Y-m-d'),
            $end->format('Y-m-d'),
        ]);
    }

    $query->groupBy('payrolls.sectorId', 'sectors.name', DB::raw($monthNormExpr))
          ->orderBy('sectors.name', 'asc')
          ->orderByRaw("$monthDateExpr ASC");

    $rows = $query->get();

    $rows->transform(function ($r, $i) {
        $r->sl = $i + 1;
        return $r;
    });

    return $rows;
}


public function payrollSummary($month = null, $sectorId = null, $year = null)
{
    $monthNormExpr = "CONCAT(
        SUBSTRING_INDEX(payrolls.month, '-', 1),
        '-',
        LPAD(SUBSTRING_INDEX(payrolls.month, '-', -1), 2, '0')
    )";

    $query = DB::table('payrolls')
        ->join('sectors', 'payrolls.sectorId', '=', 'sectors.id')
        ->selectRaw("
            payrolls.sectorId,
            sectors.name as sectorName,
            $monthNormExpr as month,
            SUM(houses) as total_houses,
            SUM(basics) as total_basics,
            SUM(medicals) as total_medicals,
            SUM(foods) as total_foods,
            SUM(sGross) as total_sGross,
            SUM(absenceDeduction) as total_absenceDeduction,
            SUM(providentFund) as total_providentFund,
            SUM(serviceBill) as total_serviceBill,
            SUM(loan) as total_loan,
            SUM(tax) as total_tax,
            SUM(punishment) as total_punishment,
            SUM(mess) as total_mess,
            SUM(messDeposit) as total_messDeposit,
            SUM(others) as total_others,
            SUM(adjustment) as total_adjustment,
            SUM(othersPayable) as total_othersPayable,
            SUM(netSalary) as total_netSalary,
            SUM(netPay) as total_netPay,
            SUM(netReceivable) as total_netReceivable
        ");

    $query = $this->applySectorFilter($query, 'payrolls.sectorId');

    if (!empty($sectorId)) {
        $query->where('payrolls.sectorId', (int)$sectorId);
    }

    if (!empty($month) && !empty($year)) {
        $targetMonth = sprintf('%04d-%02d', (int)$year, (int)$month);
        $query->whereRaw("$monthNormExpr = ?", [$targetMonth]);
    } elseif (!empty($year)) {
        $query->whereRaw("SUBSTRING_INDEX(payrolls.month, '-', 1) = ?", [(string)(int)$year]);
    } elseif (!empty($month)) {
        $query->whereRaw("LPAD(SUBSTRING_INDEX(payrolls.month, '-', -1), 2, '0') = ?", [
            sprintf('%02d', (int)$month)
        ]);
    } else {
        // optional default last 15 months
        $end   = now()->format('Y-m');
        $start = now()->subMonths(13)->format('Y-m');

        $query->whereRaw("$monthNormExpr BETWEEN ? AND ?", [$start, $end]);
    }

    $query->groupBy('payrolls.sectorId', 'sectors.name', DB::raw($monthNormExpr))
          ->orderBy('sectors.name', 'asc')
          ->orderByRaw("$monthNormExpr ASC");

    $rows = $query->get();

    $rows->transform(function ($r, $i) {
        $r->sl = $i + 1;
        return $r;
    });

    return $rows;
}
public function getPayrollsWith($month = null, $sectorId = null)
{
    $query = Payroll::with(['employee', 'employee.employeeFacility']);

    if ($month !== null && $month !== '') {
        $month = trim((string)$month);

        // supports: 2026-1 OR 2026-01
        if (preg_match('/^(\d{4})-(\d{1,2})$/', $month, $m)) {
            $y = (int)$m[1];
            $n = (int)$m[2];

            $padded   = sprintf('%04d-%02d', $y, $n); // 2026-01
            $unpadded = sprintf('%04d-%d',  $y, $n);  // 2026-1

            $query->where(function ($q) use ($padded, $unpadded) {
                $q->where('month', $padded)
                  ->orWhere('month', $unpadded);
            });
        } else {
            // fallback
            $query->where('month', $month);
        }
    }

    if ($sectorId !== null && $sectorId !== '') {
        $query->where('sectorId', (int)$sectorId);
    }

    $list = $query->get();

    return PayrollResource::collection($list);
}
public function getPayrollsWithOLD($month, $sectorId)
{
    $query = Payroll::with(['employee', 'employee.employeeFacility']);

    if ($month) {
        $query->where('month', $month);
    }

    if ($sectorId) {
        $query->where('sectorId', $sectorId);
    }

    $list = $query->get();

    return PayrollResource::collection($list);
}


}