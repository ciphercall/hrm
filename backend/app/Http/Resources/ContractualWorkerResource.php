<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ContractualWorkerResource extends JsonResource
{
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
            'conWorkerId' => $this->conWorkerId,
            'name' => $this->name,
            'mobile' => $this->mobile,
            'address' => $this->address,
            'workerType' => $this->workerType,
            'paymentCycle' => $this->paymentCycle,
            'paymentAmount' => $this->paymentAmount,
            'joinDate' => $this->joinDate,
            'referBy' => $this->referBy,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,
        ];
     }
}
