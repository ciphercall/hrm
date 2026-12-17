<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SmsSendRequest extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'message' => 'required|string|max:918',
            'recipients' => 'required|array|min:1|max:200',
            'recipients.*.type' => 'required|in:dealer,vendor,employee',
            'recipients.*.id' => 'required|integer',
        ];
    }
}
