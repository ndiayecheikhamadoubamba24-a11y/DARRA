<?php

namespace App\Console\Commands;

use App\Models\Reminder;
use App\Models\Setting;
use App\Services\MemberStatus;
use App\Services\Reminders;
use App\Services\WhatsApp;
use Illuminate\Console\Command;

/**
 * Rappels automatiques : lancée chaque jour par le planificateur, elle n'envoie que le jour
 * du mois choisi dans les paramètres, et une seule fois par membre et par période.
 */
class SendReminders extends Command
{
    protected $signature = 'daara:rappels
        {--period= : Période AAAA-MM (par défaut : le mois en cours)}
        {--force : Envoyer même si ce n\'est pas le jour prévu ou si l\'envoi automatique est désactivé}
        {--dry-run : Afficher la liste sans rien envoyer}';

    protected $description = 'Envoie les rappels WhatsApp de cotisation aux membres en retard';

    public function handle(): int
    {
        $period = $this->option('period') ?: MemberStatus::currentPeriod();
        $force = (bool) $this->option('force');

        if (! $force && Setting::get('reminder_auto') !== '1') {
            $this->info('Envoi automatique désactivé dans les paramètres.');

            return self::SUCCESS;
        }
        if (! $force && now()->day !== (int) Setting::get('reminder_day', 10)) {
            $this->info("Ce n'est pas le jour des rappels.");

            return self::SUCCESS;
        }
        if (! WhatsApp::apiConfigured() && ! $this->option('dry-run')) {
            $this->error("L'API WhatsApp n'est pas configurée (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID).");

            return self::FAILURE;
        }

        // Une seule relance automatique réussie par membre et par période.
        $already = Reminder::where('period', $period)->where('automatic', true)->where('status', 'envoye')->pluck('member_id')->all();
        $candidates = Reminders::candidates($period)
            ->filter(fn ($c) => $c['can_send'] && ! in_array($c['member']['id'], $already, true))->values();

        $this->info(sprintf('%d membre(s) à relancer pour %s.', $candidates->count(), WhatsApp::periodLabel($period)));

        if ($this->option('dry-run')) {
            $this->table(['Membre', 'Numéro'], $candidates->map(fn ($c) => [$c['member']['full_name'], '+'.$c['phone']])->all());

            return self::SUCCESS;
        }

        $sent = Reminders::sendViaApi($candidates, $period, null, automatic: true);
        $this->info(sprintf('Envoyés : %d · Échecs : %d', $sent->where('status', 'envoye')->count(), $sent->where('status', 'echec')->count()));

        return self::SUCCESS;
    }
}
