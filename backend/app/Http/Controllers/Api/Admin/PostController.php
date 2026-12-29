<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Post;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PostController extends Controller
{
    public function index(Request $request)
    {
        $q = Post::with('author:id,name');
        if ($request->query('type') === 'activite') {
            $q->orderByDesc('event_date');
        }
        $q->latest('id');
        if ($request->filled('type')) {
            $q->where('type', $request->query('type'));
        }

        return $q->paginate(20);
    }

    public function show(Post $post)
    {
        return $post->load('photos', 'videos');
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['title']);
        $data['author_id'] = $request->user()->id;
        $post = Post::create($data);
        $this->storeCover($request, $post);
        $this->syncMedia($request, $post);
        AuditLog::record('creation', $post, ['titre' => $post->title]);

        return response()->json($post->load('photos', 'videos'), 201);
    }

    public function update(Request $request, Post $post)
    {
        $data = $this->validated($request, partial: true);
        if (isset($data['title']) && $data['title'] !== $post->title) {
            $data['slug'] = $this->uniqueSlug($data['title'], $post->id);
        }
        if ($request->boolean('remove_cover') && $post->cover_path) {
            Storage::disk('public')->delete($post->cover_path);
            $data['cover_path'] = null;
        }
        $post->update($data);
        $this->storeCover($request, $post);
        $this->syncMedia($request, $post);
        AuditLog::record('modification', $post, ['titre' => $post->title]);

        return $post->load('photos', 'videos');
    }

    public function destroy(Post $post)
    {
        if ($post->cover_path) {
            Storage::disk('public')->delete($post->cover_path);
        }
        foreach ($post->photos as $photo) {
            Storage::disk('public')->delete($photo->path);
        }
        AuditLog::record('suppression', $post, ['titre' => $post->title]);
        $post->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate(Post::spanishRules([
            'type' => [$req, Rule::in(Post::TYPES)],
            'title' => [$req, 'string', 'max:200'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'body' => ['nullable', 'string', 'max:50000'],
            // Un événement sans date ne pourrait pas s'afficher dans l'agenda.
            'event_date' => ['nullable', 'required_if:type,activite', 'date'],
            'location' => ['nullable', 'string', 'max:200'],
            'published_at' => ['nullable', 'date'],
            'cover' => ['nullable', 'image', 'max:6144'],
            'photos' => ['sometimes', 'array', 'max:30'],
            'photos.*' => ['image', 'max:8192'],
            'remove_photo_ids' => ['sometimes', 'array'],
            'remove_photo_ids.*' => ['integer'],
            'video_ids' => ['sometimes', 'array'],
            'video_ids.*' => ['integer', 'exists:videos,id'],
        ]), ['event_date.required_if' => "Indiquez la date et l'heure de l'événement."]);
        unset($data['cover'], $data['photos'], $data['remove_photo_ids'], $data['video_ids']);

        return $data;
    }

    private function storeCover(Request $request, Post $post): void
    {
        if ($request->hasFile('cover')) {
            if ($post->cover_path) {
                Storage::disk('public')->delete($post->cover_path);
            }
            $post->update(['cover_path' => $request->file('cover')->store('posts', 'public')]);
        }
    }

    /** Ajoute les nouvelles photos, retire celles demandées et rattache les vidéos choisies. */
    private function syncMedia(Request $request, Post $post): void
    {
        foreach ($post->photos()->whereIn('id', (array) $request->input('remove_photo_ids', []))->get() as $photo) {
            Storage::disk('public')->delete($photo->path);
            $photo->delete();
        }
        $position = (int) $post->photos()->max('position');
        foreach ((array) $request->file('photos', []) as $file) {
            $post->photos()->create(['path' => $file->store('posts/'.$post->id, 'public'), 'position' => ++$position]);
        }
        // Le formulaire envoie toujours « video_ids_sent » : une liste vide détache toutes les vidéos.
        if ($request->has('video_ids') || $request->boolean('video_ids_sent')) {
            $ids = array_map('intval', (array) $request->input('video_ids', []));
            Video::where('post_id', $post->id)->whereNotIn('id', $ids ?: [0])->update(['post_id' => null]);
            Video::whereIn('id', $ids)->update(['post_id' => $post->id]);
        }
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'publication';
        $slug = $base;
        $i = 2;
        while (Post::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
