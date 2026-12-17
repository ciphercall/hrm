<?php

namespace App\Http\Resources;

use App\Models\ContractPaymentDetails;
use Illuminate\Http\Resources\Json\JsonResource;

class ContractualPaymentLedgerResource extends JsonResource
{
  protected $withDetails = false;

  public function __construct($resource, $withDetails = false)
  {
    parent::__construct($resource);
    $this->withDetails = $withDetails;
  }
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
   */
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      'billingDate' => $this->billingDate,
      'workStartDate' => $this->workStartDate,
      'workEndDate' => $this->workEndDate,
      'workerType' => $this->workerType,
      'totalPayment' => $this->totalPayment,
      'totalMealCost' => $this->totalMealCost,
      'totalOthersPayable' => $this->totalOthersPayable,
      'totalOthersReceivable' => $this->totalOthersReceivable,
      'totalNetPayable' => $this->totalNetPayable,
      'status' => $this->status,
      'sectors' => $this->sectors, 
      'details' => $this->withDetails ? new ContractPaymentDetailsResource($this->whenLoaded('paymentDetails')) : null 
    ];
  }
}
