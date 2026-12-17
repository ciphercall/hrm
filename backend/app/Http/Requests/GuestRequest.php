<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GuestRequest extends FormRequest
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
            'guestName' => 'required|string|max:255',
            'guestPhoneNumber' => 'required|string|max:14',
            'guestType' => 'required|string|max:55',
            'guestMeal' => 'required|string|max:255',
            'comeFrom' => 'required|string|max:55',
            'comeDate' => 'date|max:55',
            'goDate' => 'date|max:55',
            'guestDetails' => 'nullable|string|max:500',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
          ];

   }
}
