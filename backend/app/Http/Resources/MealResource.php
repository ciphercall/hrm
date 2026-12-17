<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class MealResource extends JsonResource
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
            'mealId' => $this->mealId,
            'sectorId' => $this->sectorId ?? 'null',
            'sector' => new SectorResource($this->sector),

            'mDate' => $this->mDate,
            'bTotal' => $this->bTotal,
            'lTotal' => $this->lTotal,
            'dTotal' => $this->dTotal,
            'otherMealsCount' => $this->otherMealsCount,

            'guestBTotal' => $this->guestBTotal,
            'guestLTotal' => $this->guestLTotal,
            'guestDTotal' => $this->guestDTotal,

            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,
            'mealDetails' => json_decode($this->mealDetails),
            'guestMealDetails' => json_decode($this->guestMealDetails),
            'otherMealsDetails' => json_decode($this->otherMealsDetails),
        ];
   }
}