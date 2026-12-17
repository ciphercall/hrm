<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class MealDetailResource extends JsonResource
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
            'meal' => new MealResource($this->meal),
            'employee' => new EmployeeResource($this->employee),
            'bMeal' => $this->bMeal,
            'lMeal' => $this->lMeal,
            'dMeal' => $this->dMeal,
            'mdDate' => $this->mdDate,
            'note' => $this->note,
        ];
  }
}
