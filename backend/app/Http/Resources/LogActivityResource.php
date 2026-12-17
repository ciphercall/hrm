<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Resources\Json\JsonResource;

class LogActivityResource extends JsonResource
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
            'subject' => $this->subject,
            'user_id' => $this->user_id,
            'user_name' => $this->user_id ? optional(User::find($this->user_id))->name : null,
            'url' => $this->url,
            'method' => $this->method,
            'ip' => $this->ip,
            'agent' => $this->agent,
            'created_at' => $this->created_at->format('d M Y h:i:s a'),
            'updated_at' => $this->updated_at->format('d M Y h:i:s a'),
        ];
    }
}
