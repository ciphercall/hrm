<?php

namespace App\Services\Sales;

/**
 * Result of one outbound call to the sales application.
 *
 * A failure carries the upstream status code (or 502 for a transport error) so
 * the proxy can answer with something meaningful instead of a generic 500.
 */
class SalesApiResponse
{
    private function __construct(
        public readonly bool $ok,
        public readonly array $body,
        public readonly ?string $message,
        public readonly ?int $status,
    ) {
    }

    public static function success(array $body): self
    {
        return new self(true, $body, null, null);
    }

    public static function failure(string $message, int $status = 502, ?array $body = null): self
    {
        return new self(false, $body ?? [], $message, $status);
    }

    /**
     * The upstream `data` key, or an empty array when it is absent.
     */
    public function data(): array
    {
        $data = $this->body['data'] ?? [];

        return is_array($data) ? $data : [];
    }

    public function meta(): array
    {
        $meta = $this->body['meta'] ?? [];

        return is_array($meta) ? $meta : [];
    }
}
