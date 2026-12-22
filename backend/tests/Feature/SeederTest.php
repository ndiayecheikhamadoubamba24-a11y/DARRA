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

    public function test_fresh_install_has_starting_images_and_dakar_settings(): void
    {
        Storage::fake('public');
        $this->seed();
        $this->seed(); // relancer ne doit rien dupliquer

        $this->assertSame('Dakar, Sénégal', Setting::get('tagline'));
        $this->assertSame('FCFA', Setting::get('currency'));
        $this->assertSame('221', Setting::get('phone_country_code'));
        Storage::disk('public')->assertExists(Setting::get('hero_image_path'));
        Storage::disk('public')->assertExists(Setting::get('about_image_path'));
        $this->assertSame(1, Album::where('slug', 'touba-et-nos-guides')->count());
        $this->assertSame(9, Album::where('slug', 'touba-et-nos-guides')->first()->photos()->count());

        $home = $this->getJson('/api/public/home')->json();
        $this->assertCount(5, $home['activities']);
        $this->assertCount(9, $home['highlights']);

        $public = $this->getJson('/api/public/settings')->json();
        $this->assertStringContainsString('01-grande-mosquee-touba.jpg', $public['hero_image_url']);
    }

    public function test_home_shows_photos_directly_and_no_sample_video(): void
    {
        Storage::fake('public');
        $this->seed();
        $this->seed(\Database\Seeders\DemoSeeder::class);

        $home = $this->getJson('/api/public/home')->assertOk()->json();
        $this->assertCount(9, $home['photos']);
        $this->assertSame('Grande Mosquée de Touba', $home['photos'][0]['caption']);
        $this->assertCount(0, $home['videos']);

        $all = $this->getJson('/api/public/photos')->assertOk()->json();
        $this->assertSame(9, $all['total']);
    }
}
