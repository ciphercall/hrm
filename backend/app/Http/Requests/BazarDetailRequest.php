<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BazarDetailRequest extends FormRequest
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
            'sectorId' => 'required',
            'discount' => 'required',
            'othersAmount' => 'required',
            'totalAmount' => 'required',
            'bDate' => 'required',
            'note' => 'required|string|max:500',
          ];
    }
}