<?php

namespace App\Http\Resources;

use App\Models\EmployeeFacility;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeResource extends JsonResource
{
    protected $withFac = false;

    public function __construct($resource, $withFac = false)
    {
        parent::__construct($resource);
        $this->withFac = $withFac;
    }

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
            'emp_id' => $this->emp_id,
            //   'candidate' => [
            //     'id' => $this->candidate->id,
            //     'candidateCode' => $this->candidate->candidateCode,
            //     'firstName' => $this->candidate->firstName,
            //     'lastName' => $this->candidate->lastName
            //   ],
            'candidate'  => $this->candidate ? [
                'id' => $this->candidate->id,
                'candidateCode' => $this->candidate->candidateCode,
                'firstName' => $this->candidate->firstName,
                'lastName' => $this->candidate->lastName
            ] : null,


            // 'candidate' => new CandidateResource($this->candidate),

            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'facility' => $this->withFac ? new EmployeeFacilityResource($this->whenLoaded('facility')) : null,
            'doj' => $this->doj,
            'image' => $this->image ? config('app.url') . "/" . config('imagepath.employee') . $this->image : asset('images/blank-image.png'),
            'email' => $this->email,
            'fathersName' => $this->fathersName,
            'mothersName' => $this->mothersName,
            'educationType' => $this->educationType,
            'educationalDetails' => $this->educationalDetails,
            'phone_number' => $this->phone_number,
            'officeNumber' => $this->officeNumber,
            'family_number' => $this->family_number,
            'nid' => $this->nid,
            'passport' => $this->passport,
            'dob' => $this->dob,
            'gender' => $this->gender,
            'marital_status' => $this->marital_status,
            'blood_group' => $this->blood_group,
            'current_address' => $this->current_address,
            'permanent_address' => $this->permanent_address,
            'createdBy' => $this->createBy->name ?? null,
            'appBy' => $this->approvedBy->name ?? null,
            'status' => $this->status,
        ];
    }
}
