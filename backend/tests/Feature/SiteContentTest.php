<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\TeamMember;
use App\Models\User;
use App\Services\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SiteContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_fcfa_has_no_decimals(): void
    {
        Setting::put(['currency' => 'FCFA']);
        $this->assertSame("5\u{202F}000 FCFA", Money::format(5000));
        $this->assertSame("12\u{202F}500 FCFA", Money::format(12500.4));
        Setting::put(['currency' => '€']);
        $this->assertSame('12,50 €', Money::format(12.5));
    }

    public function test_bureau_is_managed_by_editor_and_shown_publicly(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));

        $this->post('/api/admin/team', [
            'name' => 'Serigne Fall', 'role_title' => 'Responsable principal',
            'photo' => UploadedFile::fake()->image('p.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated();
        $this->postJson('/api/admin/team', ['name' => 'Caché', 'role_title' => 'Trésorier', 'visible' => false])->assertCreated();

        $this->app['auth']->forgetGuards();
        $public = $this->getJson('/api/public/team')->assertOk()->json();
        $this->assertCount(1, $public);
        $this->assertSame('Responsable principal', $public[0]['role_title']);
        $this->assertNotNull($public[0]['photo_url']);
        $this->assertArrayNotHasKey('photo_path', $public[0]);
        Storage::disk('public')->assertExists(TeamMember::first()->photo_path);
    }

    public function test_admin_uploads_logo_and_banner_shown_in_public_settings(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->post('/api/admin/settings/images', [
            'logo' => UploadedFile::fake()->image('logo.png'),
            'hero_image' => UploadedFile::fake()->image('hero.jpg', 1600, 900),
        ], ['Accept' => 'application/json'])->assertOk();

        $this->app['auth']->forgetGuards();
        $s = $this->getJson('/api/public/settings')->assertOk()->json();
        $this->assertStringContainsString('/storage/site/', $s['logo_url']);
        $this->assertStringContainsString('/storage/site/', $s['hero_image_url']);
        $this->assertNull($s['about_image_url']);
        $this->assertArrayNotHasKey('monthly_fee', $s);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/settings/images', ['remove_logo' => true])->assertOk();
        $this->assertNull(Setting::get('logo_path'));
    }

    public function test_editor_cannot_change_site_images(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));
        $this->postJson('/api/admin/settings/images', [])->assertForbidden();
    }
}
