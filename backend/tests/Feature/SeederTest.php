<?php

namespace Tests\Feature;

use App\Models\Album;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_fresh_install_has_starting_images_and_tenerife_settings(): void
    {
        Storage::fake('public');
        $this->seed();
        $this->seed(); // relancer ne doit rien dupliquer

        $this->assertSame('Tenerife, Espagne', Setting::get('tagline'));
        $this->assertSame('FCFA', Setting::get('currency'));
        $this->assertSame('34', Setting::get('phone_country_code'));
        Storage::disk('public')->assertExists(Setting::get('hero_image_path'));
        Storage::disk('public')->assertExists(Setting::get('about_image_path'));
        $this->assertSame(1, Album::where('slug', 'touba-et-nos-guides')->count());
        $this->assertSame(9, Album::where('slug', 'touba-et-nos-guides')->first()->photos()->count());

        $home = $this->getJson('/api/public/home')->json();
        $this->assertCount(4, $home['activities']);
        $this->assertCount(3, array_filter(array_column($home['activities'], 'image_url')));
        $this->assertCount(9, $home['highlights']);

        $public = $this->getJson('/api/public/settings')->json();
        $this->assertStringContainsString('01-grande-mosquee-touba.jpg', $public['hero_image_url']);
    }

    public function test_home_shows_photos_directly_and_no_sample_video(): void
    {
        Storage::fake('public');
        $this->seed();

        $home = $this->getJson('/api/public/home')->assertOk()->json();
        $this->assertCount(9, $home['photos']);
        $this->assertSame('Grande Mosquée de Touba', $home['photos'][0]['caption']);
        $this->assertCount(0, $home['videos']);

        $all = $this->getJson('/api/public/photos')->assertOk()->json();
        $this->assertSame(9, $all['total']);
    }

    public function test_fresh_install_contains_no_fictional_data(): void
    {
        Storage::fake('public');
        $this->seed();

        foreach (['members', 'contributions', 'videos', 'team_members', 'contact_messages', 'membership_requests', 'reminders'] as $table) {
            $this->assertDatabaseCount($table, 0);
        }
        $this->assertDatabaseCount('users', 1);
        $home = $this->getJson('/api/public/home')->assertOk()->json();
        $this->assertSame([], $home['upcoming']);
    }

    public function test_starting_publications_have_images_and_stay_deleted(): void
    {
        Storage::fake('public');
        $this->seed();

        $posts = $this->getJson('/api/public/posts?type=actualite')->assertOk()->json('data');
        $this->assertCount(7, $posts);
        foreach (\App\Models\Post::all() as $post) {
            Storage::disk('public')->assertExists($post->cover_path);
        }

        \App\Models\Post::first()->delete();
        $this->seed();
        $this->assertDatabaseCount('posts', 6);
    }

    public function test_editor_manages_events(): void
    {
        \Laravel\Sanctum\Sanctum::actingAs(\App\Models\User::factory()->create(['role' => 'editeur']));
        $event = ['type' => 'activite', 'title' => 'Grand Magal', 'location' => 'Touba', 'published_at' => now()->subMinute()->toISOString()];

        $this->postJson('/api/admin/posts', $event)->assertJsonValidationErrors('event_date');
        $id = $this->postJson('/api/admin/posts', $event + ['event_date' => now()->addDays(5)->toISOString()])->assertCreated()->json('id');
        $this->getJson('/api/public/home')->assertJsonPath('upcoming.0.title', 'Grand Magal');
        $this->putJson("/api/admin/posts/$id", ['type' => 'activite', 'event_date' => now()->subDays(5)->toISOString()])->assertOk();
        $this->getJson('/api/public/home')->assertJsonCount(0, 'upcoming');
        $this->getJson('/api/public/posts?type=activite&when=past')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/admin/posts/$id")->assertNoContent();
        $this->assertDatabaseCount('posts', 0);
    }
}
