<?php

namespace Tests\Feature;

use App\Models\Post;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_le_plan_du_site_liste_les_pages_publiques_seulement(): void
    {
        config(['app.frontend_url' => 'https://daara.example']);
        $base = ['type' => 'actualite', 'body' => 'Texte'];
        Post::create($base + ['title' => 'Publiée', 'slug' => 'publiee', 'published_at' => now()->subDay()]);
        Post::create($base + ['title' => 'Brouillon', 'slug' => 'brouillon', 'published_at' => null]);
        Post::create($base + ['title' => 'Plus tard', 'slug' => 'plus-tard', 'published_at' => now()->addDay()]);

        $res = $this->get('/sitemap.xml')->assertOk();
        $this->assertStringContainsString('application/xml', $res->headers->get('Content-Type'));
        $this->assertNotFalse(simplexml_load_string($res->getContent()));
        $res->assertSee('https://daara.example/activites/publiee', false)
            ->assertSee('https://daara.example/adhesion', false)
            ->assertDontSee('brouillon')->assertDontSee('plus-tard')->assertDontSee('/admin');
    }

    public function test_robots_ferme_l_administration_et_indique_le_plan(): void
    {
        config(['app.frontend_url' => 'https://daara.example']);
        $this->get('/robots.txt')->assertOk()
            ->assertSee('Disallow: /admin')->assertSee('Sitemap: https://daara.example/sitemap.xml');
    }
}
