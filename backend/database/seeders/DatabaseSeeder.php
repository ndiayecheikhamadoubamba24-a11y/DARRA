<?php

namespace Database\Seeders;

use App\Models\Setting;
use App\Models\User;
use App\Support\SpanishTexts;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Données initiales : compte administrateur principal + paramètres par défaut.
     * Le mot de passe vient de ADMIN_PASSWORD ; s'il est absent, un mot de passe aléatoire est
     * généré et affiché une seule fois dans la console.
     */
    public function run(): void
    {
        // En production, sans ADMIN_EMAIL, aucun compte provisoire : utiliser « php artisan daara:admin ».
        $fallback = app()->isProduction() ? '' : 'admin@daaratoubatenerife.org';
        $email = strtolower(env('ADMIN_EMAIL') ?: $fallback);

        if ($email && ! User::where('email', $email)->exists()) {
            $password = env('ADMIN_PASSWORD') ?: Str::password(14, symbols: false);
            User::create([
                'name' => env('ADMIN_NAME', 'Administrateur'),
                'email' => $email,
                'password' => $password,
                'role' => User::ROLE_ADMIN,
            ]);
            if (! env('ADMIN_PASSWORD')) {
                $this->command?->warn("Compte administrateur créé : $email / $password (changez-le après la première connexion)");
            }
        }

        $defaults = [
            'site_name' => 'Daara Touba Tenerife',
            'tagline' => 'Tenerife, Espagne',
            'slogan' => 'Apprendre • Partager • Bâtir ensemble',
            'welcome_title' => 'Daara Touba Tenerife',
            'hero_quote' => 'Ensemble pour une communauté éduquée, unie et solidaire',
            'home_quote' => 'La connaissance est une lumière qui guide vers le bien.',
            'welcome_text' => "Une communauté unie autour de la foi, du savoir et de l'entraide, à Tenerife, en Espagne.",
            'about_history' => "Le Daara Touba Tenerife rassemble à Tenerife, aux Îles Canaries, en Espagne, les fidèles de la communauté mouride autour de l'enseignement de Cheikh Ahmadou Bamba : la foi, le travail et la solidarité.

Nous nous retrouvons pour la lecture du Coran et des khassaïdes, l'éducation des enfants et l'entraide entre les membres.",
            'about_values' => "Foi et spiritualité\nTravail et dignité\nSolidarité et entraide\nTransmission du savoir",
            'about_mission' => "Réunir la communauté, transmettre les enseignements, organiser les activités religieuses et culturelles, et soutenir chacun de ses membres.",
            'about_organization' => "Le Daara est animé par un bureau de responsables : un responsable principal, un trésorier chargé des cotisations et une équipe chargée de la communication.",
            'contact_phone' => '',
            'contact_email' => '',
            'contact_whatsapp' => '',
            'contact_address' => 'Tenerife, Îles Canaries, Espagne',
            'map_query' => 'Tenerife, Islas Canarias, España',
            'monthly_fee' => '0',
            'currency' => '€',
            'reminder_template' => "Assalamou alaykoum {prenom},\n\nPetit rappel du {daara} : votre cotisation de {periode} n'a pas encore été enregistrée.\n\nSi vous avez déjà payé, merci de ne pas tenir compte de ce message. Jërëjëf !",
            'reminder_auto' => '0',
            'reminder_day' => '10',
            'phone_country_code' => '34',
        ];

        foreach ($defaults as $key => $value) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value]);
        }
        cache()->forget('settings');

        $this->call(MediaSeeder::class);
        SpanishTexts::fill();
    }
}
