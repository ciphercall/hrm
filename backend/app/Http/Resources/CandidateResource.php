<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class CandidateResource extends JsonResource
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
            'candidateCode' => $this->candidateCode,
            // 'circular' => new CircularResource($this->circular),
            'circular' => [
                'id' => $this->circular->id ?? null,
                'cId' => $this->circular->cId ?? null,
                'cName' => $this->circular->cName ?? null,
              ],
            'firstName' => $this->firstName,
            'lastName' => $this->lastName,
            'email' => $this->email,
            'phoneNumber' => $this->phoneNumber,
            'fathersName' => $this->fathersName,
            'mothersName' => $this->mothersName,
            'familyNumber' => $this->familyNumber,
            'image' =>config('app.url')."/". config('imagepath.candidate').$this->image,
            'birthDate' => $this->birthDate,
            'gender' => $this->gender,
            'presentAddress' => $this->presentAddress,
            'permanentAddress' => $this->permanentAddress,
            'bloodGroup' => $this->bloodGroup,
            'nid' => $this->nid,
            'maritalStatus' => $this->maritalStatus,
            'expectedSalary' => $this->expectedSalary,
            'education' => $this->education,
            'experience' => $this->experience,
            'cvFile' =>  config('app.url')  . '/' . 'file/' . $this->cvFile,
            'crBy' => $this->createdBy->name,
            'status' => $this->status,
        ];
    }


}
