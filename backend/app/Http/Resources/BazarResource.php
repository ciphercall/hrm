<?php

namespace App\Http\Resources;

use App\Models\BazarItem;
use Illuminate\Http\Resources\Json\JsonResource;

class BazarResource extends JsonResource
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
            'bId' => $this->bId,
            // 'sectorId' => $this->sectorId,
            'sector' => new SectorResource($this->sector),
            'bDate' => $this->bDate,
            'totalAmount' => $this->totalAmount,
            'sumTotalAmount' => $this->sumTotalAmount,
            'discount' => $this->discount,
            'othersAmount' => $this->othersAmount,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,
            'bazarDetails' => json_decode($this->bazarDetails, true) ?? [],
            'bazarDetails' => collect(json_decode($this->bazarDetails, true))->map(function ($detail) {
                $item = BazarItem::find($detail['itemId']);
                return [
                    'itemId' => $detail['itemId'],
                    'itemName' => $item ? $item->itemName : null,
                    'bQty' => $detail['bQty'],
                    'unit' => $detail['unit'],
                    'unitPrice' => $detail['unitPrice'],
                    'note' => $detail['note'],
                ];
            }),
        ];


  }
}