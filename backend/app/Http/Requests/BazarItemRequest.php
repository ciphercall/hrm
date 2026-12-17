<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BazarItemRequest extends FormRequest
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
            'itemName' => 'required|string|max:255',
            'unit' => 'required|string|max:255',
            'note' => 'nullable|string|max:500',
        ];
    }
}