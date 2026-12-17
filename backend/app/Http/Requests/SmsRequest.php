<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SmsRequest extends FormRequest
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
            'apiKey' => 'string|max:255|',
            'senderId'  => 'required|string|max:255',
            'language'  => 'required|string|max:255',
            'type' => 'required|string|max:255',
            'url' =>  'required|string|max:255',
            'headerTxtEn'  => 'nullable|string|max:255',
            'headerTxtBn'  => 'nullable|string|max:255',
            'footerTxtEn'  => 'nullable|string|max:255',
            'footerTxtBn'  => 'nullable|string|max:255',

        ];


    }
}
