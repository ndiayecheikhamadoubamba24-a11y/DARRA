<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Album;
use App\Models\AuditLog;
use App\Models\Photo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AlbumController extends Controller
{
    public function index()
    {
        return Album::with('cover')->withCount('photos')->orderByDesc('event_date')->orderByDesc('id')->get();
    }

    public function show(Album $album)
    {
        return $album->load('photos');
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['title']);
        $album = Album::create($data);
        AuditLog::record('creation', $album, ['titre' => $album->title]);

        return response()->json($album, 201);
    }

    public function update(Request $request, Album $album)
    {
        $data = $this->validated($request, partial: true);
        if (isset($data['title']) && $data['title'] !== $album->title) {
            $data['slug'] = $this->uniqueSlug($data['title'], $album->id);
        }
        $album->update($data);

        return $album;
    }

    public function destroy(Album $album)
    {
        foreach ($album->photos as $photo) {
            Storage::disk('public')->delete($photo->path);
        }
        AuditLog::record('suppression', $album, ['titre' => $album->title]);
        $album->delete();

        return response()->noContent();
    }

    public function upload(Request $request, Album $album)
    {
        $request->validate([
            'photos' => ['required', 'array', 'max:30'],
            'photos.*' => ['image', 'max:8192'],
        ]);

        $position = (int) $album->photos()->max('position');
        $created = [];
        foreach ($request->file('photos') as $file) {
            $created[] = $album->photos()->create([
                'path' => $file->store("albums/{$album->id}", 'public'),
                'position' => ++$position,
            ]);
        }

        return response()->json($created, 201);
    }

    public function updatePhoto(Request $request, Photo $photo)
    {
        $photo->update($request->validate(Photo::spanishRules([
            'caption' => ['nullable', 'string', 'max:255'],
            'position' => ['sometimes', 'integer', 'min:0'],
        ])));

        return $photo;
    }

    public function destroyPhoto(Photo $photo)
    {
        Storage::disk('public')->delete($photo->path);
        $photo->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        return $request->validate(Album::spanishRules([
            'title' => [$partial ? 'sometimes' : 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'event_date' => ['nullable', 'date'],
            'published_at' => ['nullable', 'date'],
        ]));
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'album';
        $slug = $base;
        $i = 2;
        while (Album::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
