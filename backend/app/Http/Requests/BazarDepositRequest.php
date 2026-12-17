<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BazarDepositRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'depType' => 'required|string|max:255',
            'dAmount' => 'required',
            'depDate' => 'date|max:55',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
          ];
    }
}