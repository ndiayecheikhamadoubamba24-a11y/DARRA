<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PostController extends Controller
{
    public function index(Request $request)
    {
        $q = Post::with('author:id,name')->latest('id');
        if ($request->filled('type')) {
            $q->where('type', $request->query('type'));
        }

        return $q->paginate(20);
    }

    public function show(Post $post)
    {
        return $post;
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['title']);
        $data['author_id'] = $request->user()->id;
        $post = Post::create($data);
        $this->storeCover($request, $post);
        AuditLog::record('creation', $post, ['titre' => $post->title]);

        return response()->json($post, 201);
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
        AuditLog::record('modification', $post, ['titre' => $post->title]);

        return $post;
    }

    public function destroy(Post $post)
    {
        if ($post->cover_path) {
            Storage::disk('public')->delete($post->cover_path);
        }
        AuditLog::record('suppression', $post, ['titre' => $post->title]);
        $post->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate([
            'type' => [$req, Rule::in(Post::TYPES)],
            'title' => [$req, 'string', 'max:200'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'body' => ['nullable', 'string', 'max:50000'],
            'event_date' => ['nullable', 'date'],
            'location' => ['nullable', 'string', 'max:200'],
            'published_at' => ['nullable', 'date'],
            'cover' => ['nullable', 'image', 'max:6144'],
        ]);
        unset($data['cover']);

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
