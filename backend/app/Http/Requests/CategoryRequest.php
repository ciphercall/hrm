<?php

namespace App\Http\Requests;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

class CategoryRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        $slug = $this->request->get("slug");
        return [
            'name'         => 'required|string|max:255',
            'slug'         => 'required|string|unique:categories,slug,'. $this->category,
            'parent_id'    => 'nullable|exists:categories,id',
            'description'  => 'nullable|string',
            'status'       => 'nullable|in:active,inactive', 
        ];
    }
}
