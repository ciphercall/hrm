<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ContractPaymentDetails extends Model
{
  protected $fillable = ['conWorkerId', 'ledgerId', 'workingDays', 'amount', 'mealAmount', 'othersPayable', 'othersReceivable', 'netPayable']; 
  use HasFactory;

  public function paymentHead()
  {
    return $this->belongsTo(ContractualPaymentLedger::class, 'ledgerId');
  }

  public function worker()
  {
    return $this->belongsTo(ContractualWorker::class, 'conWorkerId');
  }
}
