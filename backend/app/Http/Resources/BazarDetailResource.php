<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class BazarDetailResource extends JsonResource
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
            'note' => $this->note,
            'sectorId' => $this->sectorId,
            'bDate' => $this->bDate,
            'discount' => $this->discount,
            'othersAmount' => $this->othersAmount,
            'totalAmount' => $this->totalAmount,
            'bazarDetails' => json_decode($this->bazarDetails),
        ];
    }
}
