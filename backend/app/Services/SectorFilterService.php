<?php

namespace App\Services;

use App\Models\UserManagesSectors;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
class SectorFilterService
{
    public function applySectorFilter(Model $model, $query)
    {
        $userid = Auth::id();
        $userHasSectors = UserManagesSectors::where('userId', $userid)->get();

        foreach ($userHasSectors as $sector) {
            $query->where('sectorId', $sector->sectorId);
        }

        return $query;
    }

}
