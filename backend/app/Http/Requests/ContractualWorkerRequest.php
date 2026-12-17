<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ContractualWorkerRequest extends FormRequest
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
      'name' => 'required|string|max:255',
      'mobile' => 'nullable|string|max:14',
      'address' => 'required|string|max:255',
      'workerType' => 'nullable|string|max:255',
      'paymentCycle' => 'nullable|string|max:255',
      'paymentAmount' => 'nullable',
      'joinDate' => 'date|max:55',
      'note' => 'nullable|string|max:500',
      'status' => 'nullable|string|max:55',

    ];
  }
}
