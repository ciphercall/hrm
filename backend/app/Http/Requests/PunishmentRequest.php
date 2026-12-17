<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PunishmentRequest extends FormRequest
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
            'punishmentType' => 'required',
            'punishmentAmount' => 'nullable',
            'date' => 'date|max:55',
            'offense' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
     ];
    }
}
