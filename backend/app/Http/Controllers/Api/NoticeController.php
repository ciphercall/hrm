<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NoticeRequest;
use App\Http\Resources\NoticeResource;
use App\Models\Notice;
use App\Traits\UploadAble;
use Illuminate\Http\Request;


class NoticeController extends Controller
{
    use UploadAble;

    public function index(Request $request)
    {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

      $noticeId = $request->noticeId ?? null;
      $departmentId = $request->departmentId ?? null;
      $nTitle = $request->nTitle ?? null;
      $nType = $request->nType ?? null;

      $startDate = $request->input('startDate', $oneYearAgo);
      $endDate = $request->input('endDate', $today);


      $status = $request->status ?? null;

      $query = Notice::query();

      // Filter by noticeId
      if ($noticeId) {
        $query->where('noticeId', 'LIKE', '%' . $noticeId . '%');
      }

      // Filter by nTitle
      if ($nTitle) {
        $query->orWhere('nTitle', 'LIKE', '%' . $nTitle . '%');
      }

      // Filter by departmentId
      if ($departmentId) {
        $query->where('departmentId', $departmentId);
      }

      // Filter by nType
      if ($nType) {
        $query->orWhere('nType', $nType);
      }


      // Filter by postDate range
      if ($startDate && $endDate) {
          $query->whereBetween('postDate', [$startDate, $endDate]);
      }

      // Filter by status
      if ($status) {
          $query->where('status', $status);
      }

      // Fetch notices with eager loading of related data
      if($query){
          $notices = $query->latest()->paginate(10);
      }else{
          $notices =  Notice::latest()->paginate(10);
      }

      // Check if any notices found
      if ($notices->isEmpty()) {
          return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
      }

      // Use the NoticeResource to transform the data
      $transformedNotices = NoticeResource::collection($notices);

      // Return paginated notices transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => $transformedNotices
      ], 200);
   }


    public function store(NoticeRequest $request)
    {
        try {

            $lastNotice = Notice::orderBy('id', 'desc')->first();
            if ($lastNotice) {
                $nextId = $lastNotice->id + 1;
            } else {
                $nextId = 1;
            }
            $notice = new Notice();
            $notice->noticeId = 'noti-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
            $notice->nTitle = $request->nTitle;
            $notice->departmentId = $request->departmentId;
            $notice->nType = $request->nType;
            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 900, 1200, config('imagepath.notice'));
                $notice->image = $filename;    //update new filename

            }
            $notice->postDate = $request->postDate;
            $notice->endDate = $request->endDate;
            $notice->content = $request->content;
            $notice->crBy = auth()->id();
            $notice->status = 'pending';


            $notice->save();
            // dd($notice);

            return response()->json([
                'message' => 'Notice created successfully',
                'data' => new NoticeResource($notice),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $notice = Notice::find($id);
        if (!$notice) {
            return response()->json(['message' => 'Notice not found'], 404);
        }
        return new NoticeResource($notice);
    }


    public function update(NoticeRequest $request, $id)
    {
        try {

            $notice = Notice::find($id);

            if (!$notice) {
                return $this->sendError('Notice not found.');
            }

            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 900, 1200, config('imagepath.notice'));
                $this->deleteOne(config('imagepath.notice'), $notice->image);
                $notice->update(['image' => $filename]);
            } else {
                $noticeimg = Notice::find($id);
                $notice->image = $noticeimg->image;
            }
            $notice->departmentId = $request->departmentId;
            $notice->nTitle = $request->nTitle;
            $notice->nType = $request->nType;
            $notice->postDate = $request->postDate;
            $notice->endDate = $request->endDate;
            $notice->content = $request->content;
            $notice->status = $request->status;

            $notice->update();

            return response()->json([
                'message' => 'Notice Updated successfully',
                'data' => new NoticeResource($notice),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request, $id)
    {
        $notice = Notice::find($id);
        $notice->status = $request->status;
        $notice->update();
        return response()->json([
            'message' => 'Notice Status change successfully',
        ], 200);
    }

    // public function destroy($id)
    // {
    //     $notice = Notice::find($id);
    //     if (!$notice) {
    //         return response()->json(['message' => 'Notice not found'], 404);
    //     }
    //     $notice->delete();
    //     return response()->json([
    //         'message' => 'Notice deleted successfully',
    //     ],200);
    // }
    public function destroy($id)
    {
        try {
            $notice = Notice::find($id);

            if (!$notice) {
                return response()->json(['message' => 'Notice not found'], 404);
            }

            if ($notice->image) {
                $this->deleteOne(config('imagepath.notice'), $notice->image);
            }
            $notice->delete();

            return response()->json([
                'message' => 'Notice deleted successfully',
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

public function getNoticeDashboard()
{
    $approvedNotice = Notice::where('status', 'approved')
        ->select('id','nTitle', 'postDate', 'content')
        ->latest()
        ->take(5)
        ->get();

    $formattedNotices = [];
    foreach ($approvedNotice as $notice) {
        $first10Words = implode(' ', array_slice(str_word_count($notice->content, 1), 0, 10));
        $formattedNotices[] = [
            'nTitle' => $notice->nTitle,
            'postDate' => $notice->postDate,
            'content' => $first10Words
        ];
    }

    return response()->json([
        'data' => $formattedNotices
    ], 200);
}

}