<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BazarRequest extends FormRequest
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
//            'bDate' => 'date|max:55',
//            'totalAmount' => 'required',
//            'discount' => 'required',
//            'othersAmount' => 'required',
//            'note' => 'required|string|max:500',
//            'status' => 'string|max:55',
        ];
    }
}
