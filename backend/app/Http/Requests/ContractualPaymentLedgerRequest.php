<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ContractualPaymentLedgerRequest extends FormRequest
{
  /**
   * Determine if the user is authorized to make this request.
   *
   * @return bool
   */
  public function authorize()
  {
    return true; // Adjust authorization logic as needed
  }

  /**
   * Get the validation rules that apply to the request.
   *
   * @return array
   */
  public function rules()
  {
    return [
      'billingDate' => 'required|date|max:255',
      'workStartDate' => 'nullable|date|max:255',
      'workEndDate' => 'nullable|date|max:255',
      'totalPayment' => 'nullable|numeric',
      'totalMealCost' => 'nullable|numeric',
      'totalOthersPayable' => 'nullable|numeric',
      'totalOthersReceivable' => 'nullable|numeric',
      'totalNetPayable' => 'nullable|numeric',
      // Assuming softDeletes and timestamps are managed automatically by Laravel and don't require explicit validation
    ];
  }
}
