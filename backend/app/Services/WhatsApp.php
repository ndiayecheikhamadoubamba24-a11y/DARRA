<?php

namespace App\Services;

use App\Models\Member;
use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Rappels de cotisation par WhatsApp.
 *
 * Deux modes :
 *  - « lien » : un lien https://wa.me/… avec le message déjà écrit ; le responsable l'envoie depuis son propre
 *    WhatsApp. Gratuit, aucune configuration.
 *  - « api »  : envoi automatique par l'API WhatsApp Cloud de Meta, avec un modèle de message approuvé.
 */
class WhatsApp
{
    public const DEFAULT_TEMPLATE = "Assalamou alaykoum {prenom},\n\nPetit rappel du {daara} : votre cotisation de {periode} ({montant}) n'a pas encore été enregistrée.\n\nSi vous avez déjà payé, merci de ne pas tenir compte de ce message. Jërëjëf !";

    public static function apiConfigured(): bool
    {
        return filled(config('services.whatsapp.token')) && filled(config('services.whatsapp.phone_number_id'));
    }

    /**
     * Numéro au format international sans « + » (ex. 34612345678), ou null s'il est inutilisable.
     * Un numéro sans indicatif reçoit l'indicatif par défaut (34 = Espagne).
     */
    public static function normalizePhone(?string $phone): ?string
    {
        if (! $phone) {
            return null;
        }
        $raw = trim($phone);
        $digits = preg_replace('/\D+/', '', $raw);

        if (str_starts_with($raw, '+')) {
            // déjà international
        } elseif (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        } else {
            $cc = preg_replace('/\D+/', '', (string) Setting::get('phone_country_code', '34')) ?: '34';
            if (! str_starts_with($digits, $cc) || strlen($digits) <= 9) {
                $digits = $cc.ltrim($digits, '0');
            }
        }

        return strlen($digits) >= 8 && strlen($digits) <= 15 ? $digits : null;
    }

    public static function periodLabel(string $period): string
    {
        return ucfirst(Carbon::createFromFormat('Y-m-d', $period.'-01')->locale('fr')->translatedFormat('F Y'));
    }

    public static function amountLabel(float $amount): string
    {
        $currency = Setting::get('currency', '€');

        return rtrim(rtrim(number_format($amount, 2, ',', ' '), '0'), ',').' '.$currency;
    }

    /** Montant restant dû pour la période (cotisation mensuelle - déjà versé). */
    public static function amountDue(float $paidForPeriod): float
    {
        return max(0, MemberStatus::monthlyFee() - $paidForPeriod);
    }

    public static function render(Member $member, string $period, float $paidForPeriod = 0): string
    {
        $template = Setting::get('reminder_template') ?: self::DEFAULT_TEMPLATE;
        $due = self::amountDue($paidForPeriod);

        return strtr($template, [
            '{prenom}' => $member->first_name,
            '{nom}' => $member->last_name,
            '{periode}' => self::periodLabel($period),
            '{montant}' => $due > 0 ? self::amountLabel($due) : 'montant habituel',
            '{daara}' => Setting::get('site_name', 'Daara Touba Tenerife'),
        ]);
    }

    public static function link(string $phone, string $message): string
    {
        return 'https://wa.me/'.$phone.'?text='.rawurlencode($message);
    }

    /**
     * Envoi par l'API WhatsApp Cloud.
     *
     * @return array{ok: bool, id: ?string, error: ?string}
     */
    public static function sendTemplate(string $phone, Member $member, string $period, float $paidForPeriod = 0): array
    {
        if (! self::apiConfigured()) {
            return ['ok' => false, 'id' => null, 'error' => "L'API WhatsApp n'est pas configurée."];
        }

        $c = config('services.whatsapp');
        $due = self::amountDue($paidForPeriod);

        try {
            $res = Http::withToken($c['token'])->acceptJson()->timeout(20)
                ->post("https://graph.facebook.com/{$c['api_version']}/{$c['phone_number_id']}/messages", [
                    'messaging_product' => 'whatsapp',
                    'to' => $phone,
                    'type' => 'template',
                    'template' => [
                        'name' => $c['template'],
                        'language' => ['code' => $c['language']],
                        'components' => [[
                            'type' => 'body',
                            'parameters' => [
                                ['type' => 'text', 'text' => $member->first_name],
                                ['type' => 'text', 'text' => self::periodLabel($period)],
                                ['type' => 'text', 'text' => $due > 0 ? self::amountLabel($due) : self::amountLabel(MemberStatus::monthlyFee())],
                            ],
                        ]],
                    ],
                ]);
        } catch (Throwable $e) {
            return ['ok' => false, 'id' => null, 'error' => 'Connexion impossible à WhatsApp : '.$e->getMessage()];
        }

        if ($res->successful() && $res->json('messages.0.id')) {
            return ['ok' => true, 'id' => $res->json('messages.0.id'), 'error' => null];
        }

        return ['ok' => false, 'id' => null, 'error' => $res->json('error.message') ?? "Erreur WhatsApp (HTTP {$res->status()})"];
    }
}
