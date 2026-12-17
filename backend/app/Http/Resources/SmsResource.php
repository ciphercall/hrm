<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SmsResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return[
            'id' => $this->id,
            'apiKey' => $this->apiKey,
            'senderId' => $this->senderId,
            'language' => $this->language,
            'type' => $this->type,
            'url' => $this->url,
            'headerTxtEn' => $this->headerTxtEn,
            'headerTxtBn' => $this->headerTxtBn,
            'footerTxtEn' => $this->footerTxtEn,
            'footerTxtBn' => $this->footerTxtBn,
        ];
    }
}
