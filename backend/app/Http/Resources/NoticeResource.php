<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NoticeResource extends JsonResource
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
            'noticeId' => $this->noticeId,
            'department' => [
                'id' => $this->department->id ?? null,
                'name' => $this->department->name ?? null,
            ],
            'nTitle' => $this->nTitle,
            'nType' => $this->nType,
            'image' =>config('app.url')."/". config('imagepath.notice').$this->image,
            'postDate' => $this->postDate,
            'endDate' => $this->endDate,
            'content' => $this->content,
            'crBy' => $this->createdBy->name,
            'status' => $this->status,
        ];
     }
}