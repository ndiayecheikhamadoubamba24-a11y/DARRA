<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Contribution;
use App\Models\Member;
use App\Models\Post;
use App\Models\User;
use App\Models\Video;
use Illuminate\Database\Seeder;

/**
 * Données fictives pour la démonstration et les essais (php artisan db:seed --class=DemoSeeder).
 * À NE PAS lancer en production.
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(DatabaseSeeder::class);
        $admin = User::where('role', 'admin')->first();

        User::firstOrCreate(['email' => 'tresorier@demo.test'], ['name' => 'Trésorier (démo)', 'password' => 'demo12345', 'role' => 'tresorier']);
        User::firstOrCreate(['email' => 'editeur@demo.test'], ['name' => 'Éditeur (démo)', 'password' => 'demo12345', 'role' => 'editeur']);

        $names = [
            ['Moussa', 'Diop'], ['Fatou', 'Ndiaye'], ['Ibrahima', 'Fall'], ['Aminata', 'Sow'], ['Cheikh', 'Mbacké'],
            ['Awa', 'Gueye'], ['Mamadou', 'Sarr'], ['Khady', 'Faye'], ['Ousmane', 'Ba'], ['Mariama', 'Diallo'],
            ['Serigne', 'Thiam'], ['Ndeye', 'Seck'],
        ];
        $methods = Contribution::METHODS;

        foreach ($names as $i => [$first, $last]) {
            $member = Member::firstOrCreate(
                ['first_name' => $first, 'last_name' => $last],
                ['phone' => sprintf('+221 77 %03d %02d %02d', (100 + $i * 37) % 1000, (20 + $i * 3) % 100, (30 + $i) % 100), 'address' => 'Médina, Dakar',
                    'joined_at' => now()->subMonths(14 - $i % 5)->startOfMonth(), 'active' => $i !== 11]
            );
            if ($member->contributions()->exists()) {
                continue;
            }
            // Les derniers membres ont du retard sur les derniers mois.
            $lateMonths = $i % 4 === 3 ? 2 : 0;
            for ($m = 11; $m >= $lateMonths; $m--) {
                $date = now()->subMonths($m)->startOfMonth()->addDays(2 + $i % 6);
                if ($date->lt($member->joined_at) || $date->isFuture()) {
                    continue;
                }
                Contribution::create([
                    'member_id' => $member->id, 'amount' => 5000, 'paid_at' => $date, 'period' => $date->format('Y-m'),
                    'method' => $methods[($i + $m) % 3], 'recorded_by' => $admin->id,
                ]);
            }
        }

        if (! Post::exists()) {
            Post::create(['type' => 'actualite', 'title' => 'Lancement de notre nouveau site', 'slug' => 'lancement-du-site',
                'excerpt' => 'Le Daara Touba Tenerife dispose désormais de sa maison numérique.',
                'body' => "Retrouvez ici nos actualités, nos activités, nos photos et nos vidéos.\n\nBonne visite à toutes et à tous.",
                'published_at' => now()->subDays(2), 'author_id' => $admin->id]);
            Post::create(['type' => 'activite', 'title' => 'Récital du Coran et des Khassaïdes', 'slug' => 'recital-khassaides',
                'excerpt' => 'Rencontre mensuelle de la communauté.', 'body' => 'Tous les membres et sympathisants sont les bienvenus.',
                'event_date' => now()->addDays(10)->setTime(17, 0), 'location' => 'Médina, Dakar',
                'published_at' => now()->subDay(), 'author_id' => $admin->id]);
            Post::create(['type' => 'activite', 'title' => 'Journée de solidarité', 'slug' => 'journee-solidarite',
                'excerpt' => 'Collecte et distribution de repas.', 'body' => 'Merci à tous les bénévoles.',
                'event_date' => now()->subDays(20)->setTime(10, 0), 'location' => 'Parcelles Assainies, Dakar',
                'published_at' => now()->subDays(25), 'author_id' => $admin->id]);
        }
        if (! Album::exists()) {
            Album::create(['title' => 'Magal de Touba', 'slug' => 'magal-de-touba', 'description' => 'Célébration à Dakar.',
                'event_date' => now()->subMonths(2), 'published_at' => now()->subMonths(2)]);
        }
        if (! Video::exists()) {
            Video::create(['title' => 'Exemple de vidéo', 'description' => 'Remplacez-la par une vidéo du Daara.',
                'youtube_id' => 'aqz-KE-bpKQ', 'published_at' => now()->subDays(3)]);
        }
    }
}
