<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContractualPaymentLedger extends Model
{
  use HasFactory, SoftDeletes;
  protected $guarded = ['id'];

  public function paymentDetails()
  {
    return $this->hasMany(ContractPaymentDetails::class, 'ledgerId');
  }

  public function sectors()
  {
    return $this->belongsToMany(Sector::class, 'payment_ledger_has_sector', 'ledgerId', 'sectorId')->as('customNames'); 
  }
}
