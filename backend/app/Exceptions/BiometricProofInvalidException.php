<?php

namespace App\Exceptions;

use RuntimeException;

class BiometricProofInvalidException extends RuntimeException
{
    public const CODE = 'biometric_proof_invalid';

    public function __construct(string $message = 'Biometric proof is invalid or expired.')
    {
        parent::__construct($message, 401);
    }
}
