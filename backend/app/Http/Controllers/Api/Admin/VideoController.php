<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class VideoController extends Controller
{
    public function index()
    {
        return Video::latest('id')->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        if (! $request->hasFile('file') && empty($data['youtube_id'])) {
            throw ValidationException::withMessages(['youtube_url' => ['Indiquez un lien YouTube ou téléversez un fichier vidéo.']]);
        }
        $video = Video::create($data);
        $this->storeFile($request, $video);
        AuditLog::record('creation', $video, ['titre' => $video->title]);

        return response()->json($video, 201);
    }

    public function update(Request $request, Video $video)
    {
        $video->update($this->validated($request, partial: true));
        $this->storeFile($request, $video);

        return $video;
    }

    public function destroy(Video $video)
    {
        if ($video->file_path) {
            Storage::disk('public')->delete($video->file_path);
        }
        AuditLog::record('suppression', $video, ['titre' => $video->title]);
        $video->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $data = $request->validate(Video::spanishRules([
            'title' => [$partial ? 'sometimes' : 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'youtube_url' => ['nullable', 'string', 'max:255'],
            'published_at' => ['nullable', 'date'],
            'file' => ['nullable', 'file', 'mimetypes:video/mp4,video/webm,video/quicktime', 'max:204800'],
        ]));

        if (array_key_exists('youtube_url', $data)) {
            $id = Video::parseYoutubeId($data['youtube_url']);
            if ($data['youtube_url'] && ! $id) {
                throw ValidationException::withMessages(['youtube_url' => ['Ce lien YouTube n\'est pas reconnu.']]);
            }
            $data['youtube_id'] = $id;
        }
        unset($data['youtube_url'], $data['file']);

        return $data;
    }

    private function storeFile(Request $request, Video $video): void
    {
        if ($request->hasFile('file')) {
            if ($video->file_path) {
                Storage::disk('public')->delete($video->file_path);
            }
            $video->update(['file_path' => $request->file('file')->store('videos', 'public')]);
        }
    }
}
