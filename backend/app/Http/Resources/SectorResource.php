<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SectorResource extends JsonResource
{
  protected $mealProviderConsumerMap;

  public function __construct($resource, $mealProviderConsumerMap = null)
  {
    parent::__construct($resource);
    $this->mealProviderConsumerMap = $mealProviderConsumerMap;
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
      'sectorCode' => $this->sectorCode,
      'name' => $this->name,
      'description' => $this->description,
      'isFarm' => $this->isFarm,
      'isSalesPoint' => $this->isSalesPoint,
      'messName' => $this->messName,
      'isMealProvider' => $this->isMealProvider,
      'providerConsumerRecord' => $this->mealProviderConsumerMap,
      'status' => $this->status,
    ];
  }
}
