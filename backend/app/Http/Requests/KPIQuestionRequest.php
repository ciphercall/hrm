<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class KPIQuestionRequest extends FormRequest
{
    public function authorize()
    {
        // You can add authorization logic here.
        return true;
    }

    public function rules()
    {
        return [
            'question' => 'required|string',
            'forWorker' => 'required|boolean',
            'forOfficer' => 'required|boolean',
        ];
    }
}
