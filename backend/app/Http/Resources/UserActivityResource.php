<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Resources\Json\JsonResource;

class UserActivityResource extends JsonResource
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
            'user_id' => $this->user_id,
           'user_name' => optional(User::find($this->user_id))->name ?? 'Unknown User',

            'module_name' => $this->module_name,
            'message' => $this->message,
            'module_details' => json_decode($this->module_details),
            'created_at' => $this->created_at->format('d M Y h:i:s a'),
            'updated_at' => $this->updated_at->format('d M Y h:i:s a'),
        ];
    }
}