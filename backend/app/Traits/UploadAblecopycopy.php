<?php

namespace App\Traits;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Facades\Image;

trait UploadAble
{
    public function uploadOne(UploadedFile $file, int $width, int $height, string $folder = 'images/', bool $originalExtension = false)
    {
        $generateName = date('Ymdhms') . Str::random(6);
        $extension = $originalExtension ? $file->getClientOriginalExtension() : 'webp';
        $generateNameWithExt = '/' . $generateName . '.' . $extension;

        if (!File::exists(public_path($folder))) {
            File::makeDirectory(public_path($folder), 0777, true);
        }

        // Check if the folder is for 'cv' files, then move without resizing
        if (Str::contains($folder, 'cv')) {
            $file->move(public_path($folder), $generateNameWithExt);
        } else {
            // Resize and save for other images
            Image::make($file)->resize($width, $height)->save(public_path($folder . $generateNameWithExt));
        }

        return $generateNameWithExt;
    }

    /**
     * @param null $path
     * @param string $disk
     */
    public function deleteOne($directory, $filename)
    {
        File::delete(public_path($directory . $filename));
    }
}
