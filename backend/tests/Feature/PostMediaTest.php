<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PostMediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_publication_shows_its_photos_and_videos(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));
        $v1 = Video::create(['title' => 'Magal', 'youtube_id' => 'aqz-KE-bpKQ', 'published_at' => now()->subDay()]);
        $v2 = Video::create(['title' => 'Brouillon', 'youtube_id' => 'aqz-KE-bpKQ']);

        $post = $this->post('/api/admin/posts', [
            'type' => 'activite', 'title' => 'Journée du Daara', 'event_date' => now()->addDay()->toIso8601String(), 'published_at' => now()->subMinute()->toIso8601String(),
            'cover' => UploadedFile::fake()->image('c.jpg'),
            'photos' => [UploadedFile::fake()->image('a.jpg'), UploadedFile::fake()->image('b.jpg')],
            'video_ids' => [$v1->id, $v2->id],
        ], ['Accept' => 'application/json'])->assertCreated()->json();

        $this->assertCount(2, $post['photos']);
        $this->assertCount(2, $post['videos']);

        $this->app['auth']->forgetGuards();
        $public = $this->getJson('/api/public/posts/'.$post['slug'])->assertOk()->json();
        $this->assertNotNull($public['cover_url']);
        $this->assertCount(2, $public['photos']);
        $this->assertStringContainsString('/storage/posts/', $public['photos'][0]['url']);
        $this->assertSame(['Magal'], array_column($public['videos'], 'title'), 'seules les vidéos publiées sont visibles');

        // Retirer une photo et détacher toutes les vidéos
        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));
        $this->post('/api/admin/posts/'.$post['id'], [
            '_method' => 'PUT', 'remove_photo_ids' => [$post['photos'][0]['id']], 'video_ids_sent' => 1,
        ], ['Accept' => 'application/json'])->assertOk();
        $fresh = Post::find($post['id']);
        $this->assertCount(1, $fresh->photos);
        $this->assertCount(0, $fresh->videos);
        $this->assertSame(2, Video::count(), 'les vidéos restent dans la vidéothèque');
    }
}
