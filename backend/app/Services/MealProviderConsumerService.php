<?php 
namespace App\Services;

use App\Models\MealProviderConsumerMap;
use App\Models\Sector;

class MealProviderConsumerService {
  public function createOnStore($isMealProvider, $providerId, $sectorId) {
    $record = null; 

    // if isMealProvider then create record with sectorId
    if($isMealProvider) {
      $record = new MealProviderConsumerMap(); 
      $record->providerId = $sectorId; 
      $record->consumerId = $sectorId; 
    } else {
      $record = new MealProviderConsumerMap(); 
      $record->providerId = $providerId; 
      $record->consumerId = $sectorId; 
    }

    $record->save(); 
    return $record; 
  }

  public function createOrUpdateOnUpdate($isMealProvider, $providerId, $sectorId) {
    // First of all read the record 
    $record = MealProviderConsumerMap::query()
      ->where('consumerId', $sectorId)
      ->first();

    // if isMealProvider then create record with sectorId
    if($isMealProvider) {
      if($record) {
        $record->providerId = $sectorId;
      } else {
        $record = new MealProviderConsumerMap(); 
        $record->providerId = $sectorId; 
        $record->consumerId = $sectorId; 
      }
    } else {
      if($record) {
        $record->providerId = $providerId; 
      } else {
        $record = new MealProviderConsumerMap(); 
        $record->providerId = $providerId; 
        $record->consumerId = $sectorId; 
      }
    }

    $record->save(); 
    return $record; 
  }

  public function getProvidersOptionsList() {
    // First query all the sectors where isMealProvider = 1 
    $providers = Sector::query()
      ->where('isMealProvider', 1)
      ->get(); 

    // then for each sector, query the mapRecords with the associated sector object 
    foreach ($providers as $provider) {
      $providerId = $provider->id; 
      $mapRecords = MealProviderConsumerMap::with(['consumer'])
        ->where('providerId', $providerId)
        ->get(); 

      $consumerNames = []; 

      // for each mapRecord concatenante the sector names, finally concat the consumer names with the messName of each provider 
      foreach ($mapRecords as $record) {
        $consumerName = $record->consumer->name; 
        $consumerNames[] = $consumerName; 
      }

      // dd($consumerNames); 

      $concatConsumerNames = implode(', ', $consumerNames); 
      $provider->messName = $provider->messName . " - " . $concatConsumerNames; 
    }

    return $providers; 
  }
}
