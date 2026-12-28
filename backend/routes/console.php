<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Rappels WhatsApp : vérification quotidienne à 10 h (heure des Îles Canaries).
// En production, ajouter au cron du serveur : * * * * * cd /chemin/backend && php artisan schedule:run
Schedule::command('daara:rappels')->dailyAt('10:00')->timezone('Atlantic/Canary')->withoutOverlapping();
