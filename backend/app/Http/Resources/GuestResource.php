<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class GuestResource extends JsonResource
{
  protected $withSectors = false;

  public function __construct($resource, $withSectors = false)
  {
    parent::__construct($resource);
    $this->withSectors = $withSectors;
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
      'guestId' => $this->guestId,
      'guestName' => $this->guestName,
      'guestPhoneNumber' => $this->guestPhoneNumber,
      'guestType' => $this->guestType,
      'guestMeal' => $this->guestMeal,
      'sectors' => $this->whenLoaded('sectors'),
      'comeFrom' => $this->comeFrom,
      'comeDate' => $this->comeDate,
      'goDate' => $this->goDate,
      'crBy' => $this->createdBy->name,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'guestDetails' => $this->guestDetails,
      'note' => $this->note,
      'status' => $this->status,
    ];
  }
}
