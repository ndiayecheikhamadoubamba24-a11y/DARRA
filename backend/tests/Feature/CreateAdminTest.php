<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CreateAdminTest extends TestCase
{
    use RefreshDatabase;

    private function saisir(string $email, string $password, string $again)
    {
        return $this->artisan('daara:admin')
            ->expectsQuestion('Nom complet', 'Awa Test')
            ->expectsQuestion('Adresse e-mail', $email)
            ->expectsQuestion('Mot de passe (8 caractères minimum, rien ne s\'affiche)', $password)
            ->expectsQuestion('Le même mot de passe, encore une fois', $again);
    }

    public function test_cree_un_administrateur_qui_peut_se_connecter(): void
    {
        $this->saisir('Awa@Example.org', 'motdepasse-test', 'motdepasse-test')->assertSuccessful();

        $this->assertSame(User::ROLE_ADMIN, User::where('email', 'awa@example.org')->value('role'));
        $this->postJson('/api/auth/login', ['email' => 'awa@example.org', 'password' => 'motdepasse-test'])->assertOk();
    }

    public function test_refuse_deux_mots_de_passe_differents(): void
    {
        $this->saisir('awa@example.org', 'motdepasse-test', 'autre-chose')->assertFailed();
        $this->assertSame(0, User::count());
    }

    public function test_en_production_aucun_compte_provisoire_sans_adresse(): void
    {
        $before = getenv('ADMIN_EMAIL');
        $this->app['env'] = 'production';
        $_ENV['ADMIN_EMAIL'] = $_SERVER['ADMIN_EMAIL'] = '';
        try {
            $this->seed(DatabaseSeeder::class);
            $this->assertSame(0, User::count());
        } finally {
            unset($_ENV['ADMIN_EMAIL'], $_SERVER['ADMIN_EMAIL']);
            if ($before !== false) {
                $_ENV['ADMIN_EMAIL'] = $_SERVER['ADMIN_EMAIL'] = $before;
            }
        }
    }
}
