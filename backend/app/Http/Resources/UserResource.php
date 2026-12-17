<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'employeeName' => isset($this->employee) ? $this->employee->first_name . ' ' . $this->employee->last_name . ' (' . $this->employee->emp_id . ')' : '',
            'employeeId' => isset($this->employee) ? $this->employee->id : null,
            'isSuperAdmin' => $this->isSuperAdmin,
            'isAdmin' => $this->isAdmin,
            'email_verified_at' => $this->email_verified_at,
            'isBanned' => $this->isBanned,
            'status' => $this->status,
            'mobileAppAccess' => $this->mobileAppAccess === null ? 1 : (int) $this->mobileAppAccess,
            // ADD THIS
            'zoneId' => $this->zoneId ?? [],
            'employeeCount' => $this->employeeCount,
            'roles' => $this->roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'userId' => $this->id,
                    'roleId' => $role->roleId,
                    'roleName' => $role->role->roleName ?? 'null',
                ];
            }),
            'sectors' => $this->sectors->map(function ($sector) {
                return [
                    'id' => $sector->id,
                    'userId' => $this->id,
                    'sectorId' => $sector->sectorId,
                    'name' => $sector->sector->name ?? 'null',
                ];
            }),
        ];
    }
}
