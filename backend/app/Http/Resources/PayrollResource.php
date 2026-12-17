<?php

namespace App\Http\Resources;
use DateTime;
use Illuminate\Http\Resources\Json\JsonResource;

class PayrollResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        $monthDateTime = new DateTime($this->month);
        $formattedMonth = $monthDateTime->format('F Y');
        return [
            'id' => $this->id,
            'employee' => new EmployeeResource($this->employee),
            'sector' => new SectorResource($this->sector),
            'month' => $formattedMonth,
            'basics' => $this->basics,
            'houses' => $this->houses,
            'medicals' => $this->medicals,
            'foods' => $this->foods,
            'sGross' => $this->sGross,
            'mess' => $this->mess,
            'absentDays' => $this->absentDays,
            'holidays' => $this->holidays,
            'leaves' => $this->leaves,
            'presentDays' => $this->presentDays,
            'absenceDeduction' => $this->absenceDeduction,
            'providentFund' => $this->providentFund,
            'punishment' => $this->punishment,
            'serviceBill' => $this->serviceBill,
            'tax' => $this->tax,
            'loan' => $this->loan,
            'messDeposit' => $this->messDeposit,
            'others' => $this->others,
            'othersPayable' => $this->othersPayable,
            'netSalary' => $this->netSalary,
            'netPay' => $this->netPay,
            'netReceivable' => $this->netReceivable,
            'adjustment' => $this->adjustment,
            'paymentMethod' => $this->paymentMethod,
            'advanceSalary' => $this->advanceSalary,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,
            'designation' => optional($this->employee->employeeFacility)->designation ?? 'N/A',
            'jDate' => optional($this->employee->employeeFacility)->jDate,

        ];
    }
}
