<?php

namespace App\Traits;

use App\Models\EmployeeFacility;
use App\Models\guestHasSectors;
use App\Models\User;
use App\Models\UserManagesSectors;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

trait SectorFilter
{
    /**
     * IntegrationAuth marks a whitelisted, token-less master-data read with this
     * request attribute. It is the only reliable signal: a JWT-authenticated
     * request leaves the default guard empty (the token guard keeps its own
     * instance), so auth()->check() cannot distinguish the two.
     */
    protected function isTokenlessIntegrationRead(): bool
    {
        return (bool) request()->attributes->get('integration_public_read', false);
    }

    protected function applySectorFilter($query, $colName = 'sectorId')
    {
        // Tokenless master-data reads are marked by IntegrationAuth. There is no
        // operator to scope them to, so they return unscoped — the same contract
        // the other tokenless routes honour. Every other caller (session or JWT)
        // is untouched: the JWT guard populates its own instance, so keying off
        // auth()->check() here would drop sector scoping for the SPA.
        if ($this->isTokenlessIntegrationRead() || ! auth()->check()) {
            return $query;
        }

        $userid = auth()->user()->id;
        $userHasSectors = UserManagesSectors::where('userId', $userid)->get();

        $canPass = $this->adminFilter($userid); 
        if($canPass) return $query; 

        $sectorIds = [];

        foreach ($userHasSectors as $item) {
            $sectorIds[] = $item->sectorId;
        }
        return $query->whereIn($colName, $sectorIds);
    }

    private function adminFilter($userid) {
      $user = User::find($userid); 

      if($user->isAdmin || $user->isSuperAdmin) return true; 
      else return false; 
    }

    protected function sectorGuestsFilter($query) {
      $userId = auth()->id(); 
      $canPass = $this->adminFilter($userId); 
      if($canPass) return $query; 

      // get the sectorIds from UserManagesSectors table 
      $sectorIds = UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray(); 
      // Select all the guestIds from the guestHasSectors table where sectorId in sectorIds 
      $guestIds = guestHasSectors::whereIn('sectorId', $sectorIds)->pluck('guestId')->toArray(); 
      $query = count($guestIds) == 0 ? $query : $query->whereIn('id', $guestIds); 
      return $query; 
    }

    protected function sectorLeaveFilter($query) {
      $userId = auth()->id(); 
      $canPass = $this->adminFilter($userId); 
      if($canPass) return $query; 

      $sectorIds = UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray(); 
      $employeeIds = EmployeeFacility::whereIn('sectorId', $sectorIds)->pluck('employeeId')->toArray(); 

      $query = count($employeeIds) == 0 ? $query : $query->whereIn('employeeId', $employeeIds); 
      return $query; 
    }

    protected function additionalSectorFilter($query, $sectorId) {
      if ($this->isTokenlessIntegrationRead() || ! auth()->check()) {
        return $query->where('sectorId', $sectorId);
      }

      $userid = auth()->user()->id;
      $canPass = $this->adminFilter($userid); 

      if($canPass) return $query->where('sectorId', $sectorId); 
      
      $userHasSectors = UserManagesSectors::query()
        ->where('userId', $userid)
        ->pluck('sectorId')
        ->toArray();

      return in_array($sectorId, $userHasSectors) ? $query->where('sectorId', $sectorId) : $query; 
    }
}
