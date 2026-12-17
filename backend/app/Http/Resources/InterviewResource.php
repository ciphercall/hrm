<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class InterviewResource extends JsonResource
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
            'interviewId' => $this->interviewId,
            // 'company' => new CompanyResource($this->company),
            // 'company' => $this->company ? [
            //     'companyId' => $this->company->id,
            //     'nameEn' => $this->company->nameEn,

            // ] : null,
            'company' => [
                'id' => $this->company->id ?? null,
                'nameEn' => $this->company->nameEn ?? null,
              ],
            'candidate' => [
                'id' => $this->candidate->id ?? null,
                'candidateCode' => $this->candidate->candidateCode ?? null,
                'firstName' => $this->candidate->firstName ?? null,
                'lastName' => $this->candidate->lastName ?? null,
              ],
              'sector' => [
                'id' => $this->sector->id ?? null,
                'name' => $this->sector->name ?? null,
              ],

              'designation' => [
                'id' => $this->designation->id ?? null,
                'name' => $this->designation->name ?? null,
                'depName' => $this->designation->department->name ?? null,
              ],

            'jobPosition' => $this->jobPosition,
            'interviewDate' => $this->interviewDate,
            'computerKnowledge' => $this->computerKnowledge,
            'workExperience' => $this->workExperience,
            'leadership' => $this->leadership,
            'maturity' => $this->maturity,
            'attitudeEnergy' => $this->attitudeEnergy,
            'expectedSalary' => $this->expectedSalary,
            'selectedSalary' => $this->selectedSalary,
            'facility' => $this->facility,
            'interviewer' => $this->interviewer,
            'vivaMarks' => $this->vivaMarks,
            'writtenMarks' => $this->writtenMarks,
            'mcqMarks' => $this->mcqMarks,
            'totalMarks' => $this->totalMarks,
            'recommendation' => $this->recommendation,
            'selection' => $this->selection,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,
        ];
    }
}