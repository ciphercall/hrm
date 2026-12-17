<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SectorRequest extends FormRequest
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
            'sectorCode' => [
                'nullable',
                'integer',
                Rule::unique('sectors', 'sectorCode')->ignore($this->route('sector')),
            ],
            'name' => 'required|string|max:255',
            'description' => 'required|string|max:500',
            'isFarm' => 'nullable',
            'isMealProvider' => 'nullable',
            'messName' => 'nullable',
            'isSalesPoint' => 'nullable',
            'status' => 'nullable|string|max:255',

        ];
    }
}