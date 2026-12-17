<?php

namespace App\Http\Controllers\Api\Integration;

use App\Http\Controllers\Controller;
use App\Services\ZKTeco\ZktecoPinResolverService;
use Illuminate\Http\JsonResponse;

class ZktecoPinResolverController extends Controller
{
    public function __construct(private ZktecoPinResolverService $resolver) {}

    public function resolvePin(string $pin): JsonResponse
    {
        $profile = $this->resolver->resolveProfileFromPin($pin);

        if ($profile === null) {
            return response()->json([
                'message' => 'No employee found for the given ZKTeco PIN.',
                'data' => null,
            ], 404);
        }

        return response()->json([
            'message' => 'Employee profile resolved successfully.',
            'data' => $profile,
        ]);
    }
}
