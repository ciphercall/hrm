<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SmsMessageResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'batchId' => $this->batchId,
            'recipientType' => $this->recipientType,
            'recipientId' => $this->recipientId,
            'recipientName' => $this->recipientName,
            'recipientPhone' => $this->recipientPhone,
            'message' => $this->message,
            'segments' => (int) $this->segments,
            'status' => $this->status,
            'providerStatus' => $this->providerStatus,
            'providerMessage' => $this->providerMessage(),
            'errorMessage' => $this->errorMessage,
            'attempts' => (int) $this->attempts,
            'sentAt' => $this->sentAt?->format('Y-m-d H:i:s'),
            'sentBy' => $this->whenLoaded('sender', fn () => $this->sender?->name),
            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }

    private function providerMessage(): ?string
    {
        $response = trim((string) $this->providerResponse);

        return $response === '' ? null : mb_substr($response, 0, 500);
    }
}
